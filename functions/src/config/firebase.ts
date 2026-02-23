import * as admin from "firebase-admin";

// Initialize Firebase Admin SDK once (singleton pattern)
// For multi-region: set FUNCTION_REGION env var and deploy with --region flag
if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const auth = admin.auth();
export const storage = admin.storage();

export default admin;
