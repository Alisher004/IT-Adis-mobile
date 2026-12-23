import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import type { User, UserRole } from '../types';

/**
 * ДЕМО аутентификация: ат жана роль менен кирүү.
 * Продакшнда бул жерди сервердин логин/токен агымы менен алмаштырыңыз.
 * Роль клиентте эмес, серверде текшерилиши керек.
 */

interface AuthValue {
  user: User | null;
  signIn: (name: string, role: UserRole) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      signIn: (name, role) => {
        const trimmed = name.trim();
        setUser({ id: trimmed.toLowerCase().replace(/\s+/g, '_'), name: trimmed, role });
      },
      signOut: () => setUser(null),
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth AuthProvider ичинде гана колдонулат');
  return ctx;
}

/** Кирген колдонуучуну талап кылат. Навигацияда кирбеген экрандар үчүн колдонулбайт. */
export function useRequiredUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Колдонуучу кирген эмес');
  return user;
}

export function canManageTests(role: UserRole): boolean {
  return role === 'teacher' || role === 'admin';
}
