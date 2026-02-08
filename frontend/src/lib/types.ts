export interface User {
  id: string;
  email: string;
  name: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  userId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKey {
  id: string;
  projectId: string;
  keyHash: string;
  keyPrefix: string;
  label: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface ApiKeyCreateResponse {
  id: string;
  key: string;
  keyPrefix: string;
  label: string | null;
  createdAt: string;
}

export type MatchSource = 'ip' | 'user_id' | 'ip_user' | 'global';

export interface Rule {
  id: string;
  projectId: string;
  name: string;
  routePattern: string;
  httpMethod: string;
  matchSource: MatchSource;
  maxTokens: number;
  refillRate: number;
  refillIntervalMs: number;
  priority: number;
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  timestamp: string;
  path: string;
}
