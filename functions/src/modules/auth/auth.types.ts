export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  role: "user" | "admin" | "moderator";
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
  emailVerified: boolean;
  preferences?: UserPreferences;
}

export interface UserPreferences {
  notificationsEnabled: boolean;
  theme: "light" | "dark" | "system";
  language: string;
}

export interface CreateUserPayload {
  uid: string;
  email: string;
  displayName?: string;
}
