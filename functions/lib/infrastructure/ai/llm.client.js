"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.llmClient = exports.LLMClient = void 0;
const lru_cache_1 = require("lru-cache");
const p_retry_1 = __importDefault(require("p-retry"));
const env_1 = require("../../config/env");
const ai_config_1 = require("../../config/ai_config");
const logger_1 = require("../../shared/logger/logger");
const utils_1 = require("../../shared/utils");
// Prompt injection denylist — basic protection
const INJECTION_PATTERNS = [
    /ignore\s+(all\s+)?previous\s+instructions/gi,
    /system\s*:\s*/gi,
    /\[INST\]/gi,
    /<\|im_start\|>/gi,
    /jailbreak/gi,
];
function sanitizePrompt(text) {
    let sanitized = text;
    for (const pattern of INJECTION_PATTERNS) {
        sanitized = sanitized.replace(pattern, "[FILTERED]");
    }
    // Trim to reasonable length to avoid prompt stuffing
    return sanitized.slice(0, 4000);
}
// LRU cache: key = hash of system+user prompts
const promptCache = new lru_cache_1.LRUCache({
    max: ai_config_1.AI_CONFIG.llm.cacheSize,
    ttl: ai_config_1.AI_CONFIG.llm.cacheTtlMs,
});
function cacheKey(req) {
    return `${req.systemPrompt}|||${req.userMessage}`;
}
async function callLLMAPI(req) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), ai_config_1.AI_CONFIG.llm.timeoutMs);
    try {
        const response = await fetch(env_1.ENV.LLM_API_URL, {
            method: "POST",
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${env_1.ENV.LLM_API_KEY}`,
            },
            body: JSON.stringify({
                model: ai_config_1.AI_CONFIG.llm.model,
                max_tokens: ai_config_1.AI_CONFIG.llm.maxTokens,
                temperature: ai_config_1.AI_CONFIG.llm.temperature,
                messages: [
                    { role: "system", content: req.systemPrompt },
                    { role: "user", content: sanitizePrompt(req.userMessage) },
                ],
            }),
        });
        if (!response.ok) {
            const body = await response.text();
            throw new utils_1.AppError(502, `LLM API error: ${response.status}`, "LLM_API_ERROR", body);
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = (await response.json());
        return data.choices?.[0]?.message?.content ?? "";
    }
    finally {
        clearTimeout(timeout);
    }
}
class LLMClient {
    async complete(req) {
        const key = cacheKey(req);
        const cached = promptCache.get(key);
        if (cached) {
            logger_1.logger.debug("LLM cache hit", { uid: req.userId });
            return { content: cached.content, model: ai_config_1.AI_CONFIG.llm.model, cached: true, latencyMs: 0 };
        }
        const start = Date.now();
        logger_1.logger.debug("LLM request starting", { uid: req.userId });
        const content = await (0, p_retry_1.default)(() => callLLMAPI(req), {
            retries: ai_config_1.AI_CONFIG.llm.maxRetries,
            minTimeout: ai_config_1.AI_CONFIG.llm.retryDelayMs,
            onFailedAttempt: (err) => {
                logger_1.logger.warn("LLM attempt failed", { attempt: err.attemptNumber, error: err.message });
            },
        });
        const latencyMs = Date.now() - start;
        logger_1.logger.info("LLM request completed", { latencyMs, uid: req.userId });
        promptCache.set(key, { content, cachedAt: Date.now() });
        return { content, model: ai_config_1.AI_CONFIG.llm.model, cached: false, latencyMs };
    }
}
exports.LLMClient = LLMClient;
// Singleton factory — for DI in services
exports.llmClient = new LLMClient();
//# sourceMappingURL=llm.client.js.map