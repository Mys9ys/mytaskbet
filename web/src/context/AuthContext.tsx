import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as Auth from '../services/auth';
import type {User} from '../services/auth';

type AuthCtx = {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  acceptToken: (token: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [user, setUser] = useState<User | null>(Auth.getStoredUser());
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!Auth.hasToken()) {
      setUser(null);
      return;
    }
    try {
      setUser(await Auth.refreshMe());
    } catch {
      Auth.logout();
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await refreshUser();
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser]);

  const login = useCallback(async (loginId: string, password: string) => {
    setUser(await Auth.login(loginId, password));
  }, []);

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      await Auth.register({username, email, password});
      setUser(await Auth.login(username, password));
    },
    [],
  );

  const acceptToken = useCallback(async (token: string) => {
    setUser(await Auth.loginWithToken(token));
  }, []);

  const logout = useCallback(() => {
    Auth.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({user, loading, login, register, acceptToken, logout, refreshUser}),
    [user, loading, login, register, acceptToken, logout, refreshUser],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
