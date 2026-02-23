"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ENV = void 0;
const params_1 = require("firebase-functions/params");
const LLM_API_KEY = (0, params_1.defineString)("LLM_API_KEY");
const LLM_API_URL = (0, params_1.defineString)("LLM_API_URL", {
    default: "https://api.openai.com/v1/chat/completions",
});
const SENTIMENT_API_KEY = (0, params_1.defineString)("SENTIMENT_API_KEY");
const SENTIMENT_API_URL = (0, params_1.defineString)("SENTIMENT_API_URL", {
    default: "https://api.openai.com/v1/chat/completions",
});
const RATE_LIMIT_MAX_REQUESTS = (0, params_1.defineInt)("RATE_LIMIT_MAX_REQUESTS", {
    default: 60,
});
const RATE_LIMIT_WINDOW_SECONDS = (0, params_1.defineInt)("RATE_LIMIT_WINDOW_SECONDS", {
    default: 60,
});
exports.ENV = {
    get LLM_API_KEY() {
        return LLM_API_KEY.value();
    },
    get LLM_API_URL() {
        return LLM_API_URL.value();
    },
    get SENTIMENT_API_KEY() {
        return SENTIMENT_API_KEY.value();
    },
    get SENTIMENT_API_URL() {
        return SENTIMENT_API_URL.value();
    },
    get RATE_LIMIT_MAX_REQUESTS() {
        return RATE_LIMIT_MAX_REQUESTS.value();
    },
    get RATE_LIMIT_WINDOW_SECONDS() {
        return RATE_LIMIT_WINDOW_SECONDS.value();
    },
    NODE_ENV: process.env.NODE_ENV ?? "development",
};
//# sourceMappingURL=env.js.map