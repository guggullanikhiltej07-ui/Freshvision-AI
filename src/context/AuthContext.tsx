import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import type { UserProfile } from '../../shared/types.ts';
import {
  loginUser,
  logoutUser,
  registerUser,
  setAuthToken,
  startDemoSession,
} from '../services/api.ts';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isBusy: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (name: string, email: string, password: string) => Promise<UserProfile>;
  enterDemo: () => Promise<UserProfile>;
  logout: () => Promise<void>;
  setUser: (user: UserProfile) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const login = useCallback(async (email: string, password: string) => {
    setIsBusy(true);
    try {
      const res = await loginUser(email, password);
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setIsBusy(false);
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setIsBusy(true);
    try {
      const res = await registerUser(name, email, password);
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setIsBusy(false);
    }
  }, []);

  const enterDemo = useCallback(async () => {
    setIsBusy(true);
    try {
      const res = await startDemoSession();
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setIsBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsBusy(true);
    try {
      await logoutUser();
    } finally {
      setAuthToken(null);
      setUser(null);
      setIsBusy(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isBusy,
        login,
        register,
        enterDemo,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
