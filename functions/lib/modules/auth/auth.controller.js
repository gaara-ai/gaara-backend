"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onUserCreateHandler = void 0;
const functions = __importStar(require("firebase-functions"));
const auth_service_1 = require("./auth.service");
const auth_repository_1 = require("./auth.repository");
const logger_1 = require("../../shared/logger/logger");
const service = new auth_service_1.AuthService(new auth_repository_1.AuthRepository());
/**
 * Firebase Auth trigger: runs when a new user signs up.
 * Creates their Firestore profile and sets default role.
 */
exports.onUserCreateHandler = functions.auth.user().onCreate(async (user) => {
    logger_1.logger.info("New user signup", { uid: user.uid, email: user.email });
    await service.onUserCreated({
        uid: user.uid,
        email: user.email ?? "",
        displayName: user.displayName,
    });
});
//# sourceMappingURL=auth.controller.js.map