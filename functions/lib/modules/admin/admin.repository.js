"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRepository = exports.AdminRepository = void 0;
const firestore_client_1 = require("../../infrastructure/firestore/firestore.client");
const firebase_1 = require("../../config/firebase");
const constants_1 = require("../../shared/constants");
class AdminRepository {
    /**
     * List users via Firebase Auth (paginated by pageToken).
     * Avoids reading all Firestore users at once — uses Auth SDK pagination.
     */
    async listUsers(limit = 100, pageToken) {
        const result = await firebase_1.auth.listUsers(limit, pageToken);
        const users = result.users.map((u) => ({
            uid: u.uid,
            email: u.email ?? "",
            displayName: u.displayName,
            role: u.customClaims?.["role"] ?? "user",
            createdAt: {
                toDate: () => new Date(u.metadata.creationTime),
            },
            emailVerified: u.emailVerified,
            disabled: u.disabled,
        }));
        return { users, nextPageToken: result.pageToken };
    }
    async getUserProfile(uid) {
        const doc = await firestore_client_1.db.collection(constants_1.COLLECTIONS.USERS).doc(uid).get();
        return doc.exists ? doc.data() : null;
    }
    async disableUser(uid) {
        await firebase_1.auth.updateUser(uid, { disabled: true });
    }
    async enableUser(uid) {
        await firebase_1.auth.updateUser(uid, { disabled: false });
    }
    async setUserRole(uid, role) {
        await firebase_1.auth.setCustomUserClaims(uid, { role });
        await firestore_client_1.db.collection(constants_1.COLLECTIONS.USERS).doc(uid).update({ role });
    }
    async deleteUser(uid) {
        await firebase_1.auth.deleteUser(uid);
        // Soft-delete Firestore profile
        await firestore_client_1.db.collection(constants_1.COLLECTIONS.USERS).doc(uid).update({ deleted: true, deletedAt: new Date() });
    }
    /**
     * Count documents in a collection — uses Firestore aggregation (avoids full scan).
     */
    async countCollection(collectionPath) {
        const snap = await firestore_client_1.db.collection(collectionPath).count().get();
        return snap.data().count;
    }
}
exports.AdminRepository = AdminRepository;
exports.adminRepository = new AdminRepository();
//# sourceMappingURL=admin.repository.js.map