import { supabase } from "@/lib/supabase";

export const authService = {
  signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  },
  signUp(email: string, password: string, metadata?: Record<string, unknown>) {
    return supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    });
  },
  signOut() {
    return supabase.auth.signOut();
  },
  requestPasswordReset(email: string, redirectTo?: string) {
    return supabase.auth.resetPasswordForEmail(email, { redirectTo });
  },
  updatePassword(password: string) {
    return supabase.auth.updateUser({ password });
  },
};
