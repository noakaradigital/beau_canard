export type ManagedAuthUser = {
  id: string;
  email: string | null;
  created_at: string;
  last_sign_in_at: string | null;
};

export type AuthUserManagementData = {
  authorized: boolean;
  currentUserId: string | null;
  users: ManagedAuthUser[];
  total: number;
  error: string | null;
};
