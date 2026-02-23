export interface AdminUserView {
  uid: string;
  email: string;
  displayName?: string;
  role: string;
  createdAt: FirebaseFirestore.Timestamp;
  emailVerified: boolean;
  disabled: boolean;
  journalCount?: number;
}

export interface SetRolePayload {
  uid: string;
  role: "user" | "admin" | "moderator";
}

export interface BanUserPayload {
  uid: string;
  reason: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsersLast7Days: number;
  totalJournals: number;
  totalHabitLogs: number;
}

export interface PaginatedUsers {
  users: AdminUserView[];
  nextPageToken?: string;
}