'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { clearToken, readSession, SESSION_EVENT, setToken, type SessionUser } from '@/lib/session';

interface SessionContextValue {
  /** `undefined` mientras se lee localStorage (antes de hidratar); `null` sin sesión. */
  user: SessionUser | null | undefined;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    const sync = () => setUser(readSession());
    sync();
    // `storage` llega cuando otra pestaña cambia el token (HU-03 CA6: cerrar sesión en todas).
    window.addEventListener('storage', sync);
    window.addEventListener(SESSION_EVENT, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(SESSION_EVENT, sync);
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const { accessToken } = await apiFetch<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    });
    setToken(accessToken);
  }, []);

  const logout = useCallback(() => clearToken(), []);

  return <SessionContext.Provider value={{ user, login, logout }}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession debe usarse dentro de SessionProvider');
  return context;
}
