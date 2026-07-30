import { supabase } from "@/supabase/client";
import type { GoalKindDb, GoalMetricDb, GoalRow } from "@/supabase/types";

export const goalsService = {
  async list(userId: string, kind: GoalKindDb): Promise<GoalRow[]> {
    const { data, error } = await supabase.from("goals").select("*").eq("user_id", userId).eq("kind", kind);
    if (error) throw error;
    return data ?? [];
  },

  async upsert(userId: string, kind: GoalKindDb, metric: GoalMetricDb, periodStart: string, targetValue: number) {
    const { error } = await supabase
      .from("goals")
      .upsert(
        { user_id: userId, kind, metric, period_start: periodStart, target_value: targetValue },
        { onConflict: "user_id,kind,metric,period_start" }
      );
    if (error) throw error;
  },
};
