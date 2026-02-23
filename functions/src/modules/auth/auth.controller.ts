import * as functions from "firebase-functions";
import { AuthService } from "./auth.service";
import { AuthRepository } from "./auth.repository";
import { logger } from "../../shared/logger/logger";

const service = new AuthService(new AuthRepository());

/**
 * Firebase Auth trigger: runs when a new user signs up.
 * Creates their Firestore profile and sets default role.
 */
export const onUserCreateHandler = functions.auth.user().onCreate(async (user) => {
  logger.info("New user signup", { uid: user.uid, email: user.email });

  await service.onUserCreated({
    uid: user.uid,
    email: user.email ?? "",
    displayName: user.displayName,
  });
});
