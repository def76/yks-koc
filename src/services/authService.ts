import { supabase } from "@/supabase/client";

export const authService = {
  signUp(email: string, password: string) {
    return supabase.auth.signUp({ email, password });
  },
  signIn(email: string, password: string) {
    return supabase.auth.signInWithPassword({ email, password });
  },
  signOut() {
    return supabase.auth.signOut();
  },
  sendPasswordReset(email: string) {
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/sifre-sifirla`,
    });
  },
  updatePassword(password: string) {
    return supabase.auth.updateUser({ password });
  },
  signInWithGoogle() {
    return supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
  },
};
