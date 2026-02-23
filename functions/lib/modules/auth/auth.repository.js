"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRepository = exports.AuthRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const constants_1 = require("../../shared/constants");
const firebase_1 = __importDefault(require("../../config/firebase"));
class AuthRepository {
    get col() {
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.USERS);
    }
    async createUser(payload) {
        const now = firebase_1.default.firestore.Timestamp.now();
        const profile = {
            uid: payload.uid,
            email: payload.email,
            displayName: payload.displayName,
            role: "user",
            createdAt: now,
            updatedAt: now,
            emailVerified: false,
        };
        await this.col.doc(payload.uid).set(profile);
        return profile;
    }
    async getUserById(uid) {
        const doc = await this.col.doc(uid).get();
        return doc.exists ? doc.data() : null;
    }
    async updateUser(uid, updates) {
        await this.col.doc(uid).update({
            ...updates,
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    async setUserRole(uid, role) {
        await this.col.doc(uid).update({ role, updatedAt: firebase_1.default.firestore.Timestamp.now() });
    }
}
exports.AuthRepository = AuthRepository;
exports.authRepository = new AuthRepository();
//# sourceMappingURL=auth.repository.js.map