'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { api, setTokens, clearTokens, setOnAuthFailure } from './api-client';
import type { User, AuthTokens } from './types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    router.push('/login');
  }, [router]);

  useEffect(() => {
    setOnAuthFailure(logout);
    setIsLoading(false);
  }, [logout]);

  const handleAuthResponse = useCallback(async (tokens: AuthTokens) => {
    setTokens(tokens.accessToken, tokens.refreshToken);
    const userData = await api.get<User>('/v1/users/me');
    setUser(userData);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const tokens = await api.post<AuthTokens>('/auth/login', {
        email,
        password,
      });
      await handleAuthResponse(tokens);
    },
    [handleAuthResponse],
  );

  const register = useCallback(
    async (email: string, password: string, name?: string) => {
      const tokens = await api.post<AuthTokens>('/auth/register', {
        email,
        password,
        name,
      });
      await handleAuthResponse(tokens);
    },
    [handleAuthResponse],
  );

  const refreshUser = useCallback(async () => {
    try {
      const userData = await api.get<User>('/v1/users/me');
      setUser(userData);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
