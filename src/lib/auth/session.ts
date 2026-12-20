export type UserRole = "GUEST" | "HOST" | "ADMIN";

export type SessionUser = {
  id: string;
  email: string;
  roles: UserRole[];
};

export type AuthSession = {
  user: SessionUser;
  accessToken: string;
  expiresAt: string;
  refreshTokenExpiresAt: string;
};

export type ApiAuthResponse = {
  id: string;
  email: string;
  roles: UserRole[];
  token: string;
  refreshToken: string;
  expiresAt: string;
  refreshTokenExpiresAt: string;
};
