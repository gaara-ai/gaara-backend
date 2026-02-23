import { LRUCache } from "lru-cache";
import pRetry from "p-retry";
import { ENV } from "../../config/env";
import { AI_CONFIG } from "../../config/ai_config";
import { logger } from "../../shared/logger/logger";
import { AppError } from "../../shared/utils";

export interface LLMRequest {
  systemPrompt: string;
  userMessage: string;
  userId?: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  cached: boolean;
  latencyMs: number;
}

// Prompt injection denylist — basic protection
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/gi,
  /system\s*:\s*/gi,
  /\[INST\]/gi,
  /<\|im_start\|>/gi,
  /jailbreak/gi,
];

function sanitizePrompt(text: string): string {
  let sanitized = text;
  for (const pattern of INJECTION_PATTERNS) {
    sanitized = sanitized.replace(pattern, "[FILTERED]");
  }
  // Trim to reasonable length to avoid prompt stuffing
  return sanitized.slice(0, 4000);
}

// LRU cache: key = hash of system+user prompts
const promptCache = new LRUCache<string, { content: string; cachedAt: number }>({
  max: AI_CONFIG.llm.cacheSize,
  ttl: AI_CONFIG.llm.cacheTtlMs,
});

function cacheKey(req: LLMRequest): string {
  return `${req.systemPrompt}|||${req.userMessage}`;
}

async function callLLMAPI(req: LLMRequest): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_CONFIG.llm.timeoutMs);

  try {
    const response = await fetch(ENV.LLM_API_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ENV.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: AI_CONFIG.llm.model,
        max_tokens: AI_CONFIG.llm.maxTokens,
        temperature: AI_CONFIG.llm.temperature,
        messages: [
          { role: "system", content: req.systemPrompt },
          { role: "user", content: sanitizePrompt(req.userMessage) },
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new AppError(502, `LLM API error: ${response.status}`, "LLM_API_ERROR", body);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = (await response.json()) as any;
    return data.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(timeout);
  }
}

export class LLMClient {
  async complete(req: LLMRequest): Promise<LLMResponse> {
    const key = cacheKey(req);
    const cached = promptCache.get(key);
    if (cached) {
      logger.debug("LLM cache hit", { uid: req.userId });
      return { content: cached.content, model: AI_CONFIG.llm.model, cached: true, latencyMs: 0 };
    }

    const start = Date.now();
    logger.debug("LLM request starting", { uid: req.userId });

    const content = await pRetry(() => callLLMAPI(req), {
      retries: AI_CONFIG.llm.maxRetries,
      minTimeout: AI_CONFIG.llm.retryDelayMs,
      onFailedAttempt: (err) => {
        logger.warn("LLM attempt failed", { attempt: err.attemptNumber, error: err.message });
      },
    });

    const latencyMs = Date.now() - start;
    logger.info("LLM request completed", { latencyMs, uid: req.userId });

    promptCache.set(key, { content, cachedAt: Date.now() });

    return { content, model: AI_CONFIG.llm.model, cached: false, latencyMs };
  }
}

// Singleton factory — for DI in services
export const llmClient = new LLMClient();
