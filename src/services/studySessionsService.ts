import { supabase } from "@/supabase/client";
import type { StudySessionRow } from "@/supabase/types";

export interface StudySessionInput {
  subjectKey: string;
  durationMinutes: number | null;
  questionCount: number | null;
  sessionDate?: string;
}

export const studySessionsService = {
  async add(userId: string, input: StudySessionInput) {
    const { error } = await supabase.from("study_sessions").insert({
      user_id: userId,
      subject_key: input.subjectKey,
      duration_minutes: input.durationMinutes,
      question_count: input.questionCount,
      session_date: input.sessionDate ?? new Date().toISOString().slice(0, 10),
    });
    if (error) throw error;
  },

  async listRange(userId: string, sinceDateIso: string): Promise<StudySessionRow[]> {
    const { data, error } = await supabase
      .from("study_sessions")
      .select("*")
      .eq("user_id", userId)
      .gte("session_date", sinceDateIso)
      .order("session_date", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
};
