import { supabase } from "@/supabase/client";
import type { ExamSectionDb, TopicProgressRow, TopicStatusDb } from "@/supabase/types";

export const topicProgressService = {
  async list(userId: string): Promise<TopicProgressRow[]> {
    const { data, error } = await supabase.from("topic_progress").select("*").eq("user_id", userId);
    if (error) throw error;
    return data ?? [];
  },

  async setStatus(userId: string, examSection: ExamSectionDb, subjectKey: string, topic: string, status: TopicStatusDb) {
    if (status === "baslanmadi") {
      const { error } = await supabase
        .from("topic_progress")
        .delete()
        .eq("user_id", userId)
        .eq("exam_section", examSection)
        .eq("subject_key", subjectKey)
        .eq("topic", topic);
      if (error) throw error;
      return;
    }
    const { error } = await supabase
      .from("topic_progress")
      .upsert(
        { user_id: userId, exam_section: examSection, subject_key: subjectKey, topic, status },
        { onConflict: "user_id,exam_section,subject_key,topic" }
      );
    if (error) throw error;
  },
};
