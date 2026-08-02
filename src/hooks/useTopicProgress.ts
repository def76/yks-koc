import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { topicProgressService } from "@/services/topicProgressService";
import type { ExamSectionDb, TopicStatusDb } from "@/supabase/types";

const NEXT_STATUS: Record<TopicStatusDb, TopicStatusDb> = {
  baslanmadi: "devam_ediyor",
  devam_ediyor: "tamamlandi",
  tamamlandi: "baslanmadi",
};

function statusKey(examSection: ExamSectionDb, subjectKey: string, topic: string) {
  return `${examSection}:${subjectKey}:${topic}`;
}

/**
 * Konu durumunu (başlanmadı/devam ediyor/tamamlandı) hem Konu Dağılımı
 * sayfası hem Koç Programı'nın plan pill'leri için TEK kaynaktan sağlar —
 * ikisi de aynı (examSection, subjectKey, topic) anahtarını okur/yazar.
 * Giriş yapılmamışsa sadece bellek-içi state (guest'te diğer her şey gibi
 * sayfa yenilenince sıfırlanır).
 */
export function useTopicProgress() {
  const { user } = useAuth();
  const [statuses, setStatuses] = useState<Record<string, TopicStatusDb>>({});

  useEffect(() => {
    let cancelled = false;
    if (!user) {
      setStatuses({});
      return;
    }
    topicProgressService
      .list(user.id)
      .then((rows) => {
        if (cancelled) return;
        const next: Record<string, TopicStatusDb> = {};
        for (const row of rows) next[statusKey(row.exam_section, row.subject_key, row.topic)] = row.status;
        setStatuses(next);
      })
      .catch((err) => console.error("Konu durumları yüklenemedi:", err));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function getStatus(examSection: ExamSectionDb, subjectKey: string, topic: string): TopicStatusDb {
    return statuses[statusKey(examSection, subjectKey, topic)] ?? "baslanmadi";
  }

  function cycleStatus(examSection: ExamSectionDb, subjectKey: string, topic: string) {
    const k = statusKey(examSection, subjectKey, topic);
    const next = NEXT_STATUS[getStatus(examSection, subjectKey, topic)];
    setStatuses((prev) => {
      const copy = { ...prev };
      if (next === "baslanmadi") delete copy[k];
      else copy[k] = next;
      return copy;
    });
    if (user) topicProgressService.setStatus(user.id, examSection, subjectKey, topic, next).catch(() => {});
  }

  function subjectProgress(examSection: ExamSectionDb, subjectKey: string, topics: string[]) {
    const done = topics.filter((t) => getStatus(examSection, subjectKey, t) === "tamamlandi").length;
    const total = topics.length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  return { getStatus, cycleStatus, subjectProgress };
}
