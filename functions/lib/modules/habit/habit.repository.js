"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.habitRepository = exports.HabitRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const constants_1 = require("../../shared/constants");
const firebase_1 = __importDefault(require("../../config/firebase"));
const uuid_1 = require("uuid");
class HabitRepository {
    habitsCol(userId) {
        return firestore_client_1.db.collection(constants_1.COLLECTIONS.HABITS).doc(userId).collection("items");
    }
    logsCol(userId, habitId) {
        return firestore_client_1.db
            .collection(constants_1.COLLECTIONS.HABITS)
            .doc(userId)
            .collection("items")
            .doc(habitId)
            .collection("logs");
    }
    async createHabit(userId, payload) {
        const id = (0, uuid_1.v4)();
        const now = firebase_1.default.firestore.Timestamp.now();
        const habit = {
            id,
            userId,
            ...payload,
            isActive: true,
            createdAt: now,
            updatedAt: now,
        };
        await this.habitsCol(userId).doc(id).set(habit);
        return habit;
    }
    async getHabitById(userId, habitId) {
        const doc = await this.habitsCol(userId).doc(habitId).get();
        return doc.exists ? doc.data() : null;
    }
    async listHabits(userId, activeOnly = true) {
        let query = this.habitsCol(userId).orderBy("createdAt", "desc");
        if (activeOnly)
            query = query.where("isActive", "==", true);
        const snap = await query.get();
        return snap.docs.map((d) => d.data());
    }
    async updateHabit(userId, habitId, updates) {
        await this.habitsCol(userId).doc(habitId).update({
            ...updates,
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    async deleteHabit(userId, habitId) {
        await this.habitsCol(userId).doc(habitId).update({
            isActive: false,
            updatedAt: firebase_1.default.firestore.Timestamp.now(),
        });
    }
    async logCompletion(userId, habitId, note) {
        const id = (0, uuid_1.v4)();
        const now = firebase_1.default.firestore.Timestamp.now();
        const log = { id, habitId, userId, completedAt: now, note };
        await this.logsCol(userId, habitId).doc(id).set(log);
        return log;
    }
    /**
     * Fetch logs within a date range — used for streak and stats calculation.
     * Avoids N+1 by fetching all logs in one query.
     */
    async getLogsInRange(userId, habitId, from, to) {
        const snap = await this.logsCol(userId, habitId)
            .where("completedAt", ">=", from)
            .where("completedAt", "<=", to)
            .orderBy("completedAt", "desc")
            .get();
        return snap.docs.map((d) => d.data());
    }
    async getTotalLogCount(userId, habitId) {
        const snap = await this.logsCol(userId, habitId).count().get();
        return snap.data().count;
    }
}
exports.HabitRepository = HabitRepository;
exports.habitRepository = new HabitRepository();
//# sourceMappingURL=habit.repository.js.map