'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { broadcastSession, onSessionMessage, type SessionUser } from '@/lib/session';

interface SessionContextValue {
  /** `undefined` mientras se consulta la API; `null` sin sesión. */
  user: SessionUser | null | undefined;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Vuelve a preguntar a la API quién es el usuario de la cookie. */
  refresh: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

async function fetchCurrentUser(): Promise<SessionUser | null> {
  try {
    return await apiFetch<SessionUser>('/auth/me', { redirectOn401: false });
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  const refresh = useCallback(async () => setUser(await fetchCurrentUser()), []);

  useEffect(() => {
    let active = true;
    fetchCurrentUser().then((current) => active && setUser(current));
    // Otra pestaña inició o cerró sesión.
    const unsubscribe = onSessionMessage((message) => {
      if (message.type === 'logout') setUser(null);
      else fetchCurrentUser().then(setUser);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const session = await apiFetch<{ user: SessionUser }>('/auth/login', {
      method: 'POST',
      body: { username, password },
      redirectOn401: false,
    });
    setUser(session.user);
    broadcastSession({ type: 'login' });
  }, []);

  // La cookie es httpOnly: solo la API puede borrarla.
  const logout = useCallback(async () => {
    await apiFetch<void>('/auth/logout', { method: 'POST', redirectOn401: false }).catch(() => undefined);
    setUser(null);
    broadcastSession({ type: 'logout' });
  }, []);

  return <SessionContext.Provider value={{ user, login, logout, refresh }}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession debe usarse dentro de SessionProvider');
  return context;
}
