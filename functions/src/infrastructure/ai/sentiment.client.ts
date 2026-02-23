import { LRUCache } from "lru-cache";
import pRetry from "p-retry";
import { ENV } from "../../config/env";
import { AI_CONFIG } from "../../config/ai_config";
import { logger } from "../../shared/logger/logger";
import { AppError } from "../../shared/utils";

export interface SentimentResult {
  label: "positive" | "negative" | "neutral" | "mixed";
  score: number; // 0-1
  emotions: string[];
  cached: boolean;
}

const sentimentCache = new LRUCache<string, SentimentResult>({
  max: AI_CONFIG.sentiment.cacheSize,
  ttl: AI_CONFIG.sentiment.cacheTtlMs,
});

const SYSTEM_PROMPT = `You are a sentiment analysis engine. Analyze text and respond ONLY with valid JSON:
{"label":"positive|negative|neutral|mixed","score":0.0,"emotions":["emotion1"]}
No explanation. JSON only.`;

async function callSentimentAPI(text: string): Promise<SentimentResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_CONFIG.sentiment.timeoutMs);

  try {
    const response = await fetch(ENV.SENTIMENT_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.SENTIMENT_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_CONFIG.sentiment.model,
        max_tokens: AI_CONFIG.sentiment.maxTokens,
        temperature: AI_CONFIG.sentiment.temperature,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: text.slice(0, 2000) },
        ],
      }),
    });

    if (!response.ok) {
      throw new AppError(502, `Sentiment API error: ${response.status}`, "SENTIMENT_API_ERROR");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (await response.json()) as any;
    const raw = data.choices?.[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as SentimentResult;
    return { ...parsed, cached: false };
  } finally {
    clearTimeout(timeout);
  }
}

export class SentimentClient {
  async analyze(text: string): Promise<SentimentResult> {
    const key = text.slice(0, 200); // cache key from first 200 chars
    const cached = sentimentCache.get(key);
    if (cached) return { ...cached, cached: true };

    const result = await pRetry(() => callSentimentAPI(text), {
      retries: AI_CONFIG.sentiment.maxRetries,
      minTimeout: AI_CONFIG.sentiment.retryDelayMs,
      onFailedAttempt: (err) => {
        logger.warn("Sentiment attempt failed", { attempt: err.attemptNumber, error: err.message });
      },
    });

    sentimentCache.set(key, result);
    return result;
  }
}

export const sentimentClient = new SentimentClient();
