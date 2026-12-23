import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { Role } from '../homework/types';
import { supabase, supabaseConfigured } from '../lib/supabase';

type Profile = { id: string; full_name: string; role: Role; is_admin: boolean };

type AuthValue = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<boolean>;
  signUpParent: (name: string, email: string, password: string) => Promise<'ok' | 'confirm' | 'error'>;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<boolean>;
  changeName: (name: string) => Promise<boolean>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) {
      setProfile(null);
      return;
    }
    let active = true;
    supabase
      .from('profiles')
      .select('id, full_name, role, is_admin')
      .eq('id', userId)
      .single()
      .then(({ data }) => active && setProfile((data as Profile | null) ?? null));
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      profile,
      loading,
      configured: supabaseConfigured,
      signIn: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        return !error;
      },
      // Роль серверде гана аныкталат: metadata'дан жалаң 'parent' кабыл алынат (handle_new_user).
      signUpParent: async (name, email, password) => {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name, role: 'parent' } },
        });
        if (error) return 'error';
        return data.session ? 'ok' : 'confirm';
      },
      signOut: async () => {
        await supabase.auth.signOut();
      },
      changeName: async (name) => {
        const { data, error } = await supabase.rpc('update_my_name', { p_name: name });
        if (error) return false;
        setProfile((current) => (current ? { ...current, full_name: data as string } : current));
        return true;
      },
      changePassword: async (password) => {
        const { error } = await supabase.auth.updateUser({ password });
        return !error;
      },
    }),
    [session, profile, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth: AuthProvider жок');
  return context;
}
