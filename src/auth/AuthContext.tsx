import { createContext, useCallback, useContext, useMemo, useState, type PropsWithChildren } from 'react';
import type { User } from '@/types';

/*
 * Упрощённый вход: пользователь выбирается из списка локальных профилей.
 * Это не настоящая аутентификация. Перед выпуском подключите сервер с токенами
 * и проверяйте права на бэкенде (см. комментарий в db/repository.ts).
 */

interface AuthValue {
  user: User | null;
  signIn: (user: User) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const signIn = useCallback((next: User) => setUser(next), []);
  const signOut = useCallback(() => setUser(null), []);
  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth нужен внутри AuthProvider');
  return value;
}

/** Используется только внутри группы (app), которая защищена Stack.Protected. */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Пользователь не вошёл в систему');
  return user;
}
