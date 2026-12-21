'use client';
// The quiz pages used to have their own login. They now use the platform's single login:
// the user is read from the shared lp_token cookie that /sign-in sets.
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { clearToken, getToken } from '@/lib/client-auth';
import { decodeToken } from '@/lib/token';
import type { User } from './api';

type Ctx = { user: User | null; ready: boolean; logout: () => void };
const AuthContext = createContext<Ctx>({ user: null, ready: false, logout: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getToken();
    const t = decodeToken(token);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable in the browser
    setUser(token && t ? { id: t.userId, role: t.role as User['role'], name: t.name, token } : null);
    setReady(true);
  }, []);

  const logout = () => {
    clearToken();
    window.location.href = '/sign-in';
  };

  return <AuthContext.Provider value={{ user, ready, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
