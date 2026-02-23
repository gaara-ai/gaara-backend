"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AI_CONFIG = void 0;
// Centralized AI configuration — timeouts, retries, model names
exports.AI_CONFIG = {
    llm: {
        model: "gpt-4o-mini",
        timeoutMs: 15000,
        maxRetries: 3,
        retryDelayMs: 500,
        maxTokens: 1024,
        temperature: 0.7,
        cacheSize: 100, // LRU cache entries for identical prompts
        cacheTtlMs: 5 * 60 * 1000, // 5 minutes
    },
    sentiment: {
        model: "gpt-4o-mini",
        timeoutMs: 8000,
        maxRetries: 2,
        retryDelayMs: 300,
        maxTokens: 256,
        temperature: 0,
        cacheSize: 200,
        cacheTtlMs: 10 * 60 * 1000,
    },
};
//# sourceMappingURL=ai_config.js.map