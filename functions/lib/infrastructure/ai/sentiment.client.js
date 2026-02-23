"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sentimentClient = exports.SentimentClient = void 0;
const lru_cache_1 = require("lru-cache");
const p_retry_1 = __importDefault(require("p-retry"));
const env_1 = require("../../config/env");
const ai_config_1 = require("../../config/ai_config");
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
const sentimentCache = new lru_cache_1.LRUCache({
    max: ai_config_1.AI_CONFIG.sentiment.cacheSize,
    ttl: ai_config_1.AI_CONFIG.sentiment.cacheTtlMs,
});
const SYSTEM_PROMPT = `You are a sentiment analysis engine. Analyze text and respond ONLY with valid JSON:
{"label":"positive|negative|neutral|mixed","score":0.0,"emotions":["emotion1"]}
No explanation. JSON only.`;
async function callSentimentAPI(text) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ai_config_1.AI_CONFIG.sentiment.timeoutMs);
    try {
        const response = await fetch(env_1.ENV.SENTIMENT_API_URL, {
            method: "POST",
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${env_1.ENV.SENTIMENT_API_KEY}`,
            },
            body: JSON.stringify({
                model: ai_config_1.AI_CONFIG.sentiment.model,
                max_tokens: ai_config_1.AI_CONFIG.sentiment.maxTokens,
                temperature: ai_config_1.AI_CONFIG.sentiment.temperature,
                messages: [
                    { role: "system", content: SYSTEM_PROMPT },
                    { role: "user", content: text.slice(0, 2000) },
                ],
            }),
        });
        if (!response.ok) {
            throw new utils_1.AppError(502, `Sentiment API error: ${response.status}`, "SENTIMENT_API_ERROR");
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = (await response.json());
        const raw = data.choices?.[0]?.message?.content ?? "{}";
        const parsed = JSON.parse(raw);
        return { ...parsed, cached: false };
    }
    finally {
        clearTimeout(timeout);
    }
}
class SentimentClient {
    async analyze(text) {
        const key = text.slice(0, 200); // cache key from first 200 chars
        const cached = sentimentCache.get(key);
        if (cached)
            return { ...cached, cached: true };
        const result = await (0, p_retry_1.default)(() => callSentimentAPI(text), {
            retries: ai_config_1.AI_CONFIG.sentiment.maxRetries,
            minTimeout: ai_config_1.AI_CONFIG.sentiment.retryDelayMs,
            onFailedAttempt: (err) => {
                logger_1.logger.warn("Sentiment attempt failed", { attempt: err.attemptNumber, error: err.message });
            },
        });
        sentimentCache.set(key, result);
        return result;
    }
}
exports.SentimentClient = SentimentClient;
exports.sentimentClient = new SentimentClient();
//# sourceMappingURL=sentiment.client.js.map