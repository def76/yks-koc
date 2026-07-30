import { supabase } from "@/supabase/client";
import type { ProfileRow } from "@/supabase/types";

export const profileService = {
  async get(userId: string): Promise<ProfileRow | null> {
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    if (error) throw error;
    return data;
  },
  async update(userId: string, patch: Partial<ProfileRow>) {
    const { error } = await supabase
      .from("profiles")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", userId);
    if (error) throw error;
  },
};
