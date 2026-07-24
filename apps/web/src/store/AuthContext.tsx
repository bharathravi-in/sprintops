import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Role } from '@sprintops/shared';
import { apiClient, tokenStore } from '../services/apiClient.js';

interface CurrentUser {
  userId: string;
  tenantId: string;
  role: Role;
  email: string;
}

interface AuthState {
  user: CurrentUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: {
    companyName: string;
    fullName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Hydrate the session on load if a token is present.
  useEffect(() => {
    if (!tokenStore.access) {
      setLoading(false);
      return;
    }
    apiClient
      .get('/auth/me')
      .then((r) => setUser(r.data))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user,
      loading,
      async login(email, password) {
        const { data } = await apiClient.post('/auth/login', { email, password });
        tokenStore.set(data.tokens.accessToken, data.tokens.refreshToken);
        setUser({
          userId: data.user.id,
          tenantId: data.user.tenant_id,
          role: data.user.role,
          email: data.user.email,
        });
      },
      async register(input) {
        const { data } = await apiClient.post('/auth/register', input);
        tokenStore.set(data.tokens.accessToken, data.tokens.refreshToken);
        setUser({
          userId: data.user.id,
          tenantId: data.user.tenant_id,
          role: data.user.role,
          email: data.user.email,
        });
      },
      logout() {
        tokenStore.clear();
        setUser(null);
      },
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
