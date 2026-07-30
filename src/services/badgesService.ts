import { supabase } from "@/supabase/client";
import type { BadgeRow, UserBadgeRow } from "@/supabase/types";

export const badgesService = {
  async listAll(): Promise<BadgeRow[]> {
    const { data, error } = await supabase.from("badges").select("*").order("id", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  async listEarned(userId: string): Promise<UserBadgeRow[]> {
    const { data, error } = await supabase.from("user_badges").select("*").eq("user_id", userId);
    if (error) throw error;
    return data ?? [];
  },

  async award(userId: string, badgeId: number) {
    const { error } = await supabase.from("user_badges").upsert({ user_id: userId, badge_id: badgeId }, { onConflict: "user_id,badge_id" });
    if (error) throw error;
  },
};
