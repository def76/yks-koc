import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { goalsService } from "@/services/goalsService";
import { studySessionsService } from "@/services/studySessionsService";
import type { GoalMetricDb, StudySessionRow } from "@/supabase/types";

const DEFAULT_DAILY: Record<GoalMetricDb, number> = { sure_dakika: 180, soru_sayisi: 50 };
const DEFAULT_WEEKLY: Record<GoalMetricDb, number> = { sure_dakika: 1260, soru_sayisi: 350 };

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Pazartesi başlangıçlı hafta. */
function weekStartIso() {
  const d = new Date();
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d.toISOString().slice(0, 10);
}

interface MetricProgress {
  hedef: number;
  gerceklesen: number;
  pct: number;
}

/**
 * Günlük/haftalık hedefler + çalışma oturumu kaydını yönetir. Giriş
 * yapılmamışsa sadece bellek-içi state (haftalık toplamlar bu durumda
 * pratikte sadece "bugünü" yansıtır, çünkü guest'te önceki günlerin
 * oturumları hiçbir zaman kalıcı olmadı).
 */
export function useHedefler() {
  const { user } = useAuth();
  const [dailyTargets, setDailyTargets] = useState<Record<GoalMetricDb, number>>(DEFAULT_DAILY);
  const [weeklyTargets, setWeeklyTargets] = useState<Record<GoalMetricDb, number>>(DEFAULT_WEEKLY);
  const [sessions, setSessions] = useState<StudySessionRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) {
      setDailyTargets(DEFAULT_DAILY);
      setWeeklyTargets(DEFAULT_WEEKLY);
      setSessions([]);
      setLoaded(true);
      return;
    }
    let cancelled = false;
    setLoaded(false);
    const since = new Date();
    since.setDate(since.getDate() - 60);
    const sinceIso = since.toISOString().slice(0, 10);

    Promise.all([goalsService.list(user.id, "daily"), goalsService.list(user.id, "weekly"), studySessionsService.listRange(user.id, sinceIso)])
      .then(([dailyRows, weeklyRows, sessionRows]) => {
        if (cancelled) return;
        const today = todayIso();
        const weekStart = weekStartIso();
        setDailyTargets((prev) => {
          const next = { ...prev };
          dailyRows.filter((r) => r.period_start === today).forEach((r) => (next[r.metric] = r.target_value));
          return next;
        });
        setWeeklyTargets((prev) => {
          const next = { ...prev };
          weeklyRows.filter((r) => r.period_start === weekStart).forEach((r) => (next[r.metric] = r.target_value));
          return next;
        });
        setSessions(sessionRows);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  function addSession(subjectKey: string, durationMinutes: number, questionCount: number) {
    const row: StudySessionRow = {
      id: -Date.now(),
      user_id: user?.id ?? "guest",
      subject_key: subjectKey,
      duration_minutes: durationMinutes,
      question_count: questionCount,
      session_date: todayIso(),
      created_at: new Date().toISOString(),
    };
    setSessions((prev) => [...prev, row]);
    if (user) studySessionsService.add(user.id, { subjectKey, durationMinutes, questionCount }).catch(() => {});
  }

  function setGoal(kind: "daily" | "weekly", metric: GoalMetricDb, value: number) {
    if (kind === "daily") setDailyTargets((prev) => ({ ...prev, [metric]: value }));
    else setWeeklyTargets((prev) => ({ ...prev, [metric]: value }));
    if (user) {
      const periodStart = kind === "daily" ? todayIso() : weekStartIso();
      goalsService.upsert(user.id, kind, metric, periodStart, value).catch(() => {});
    }
  }

  const todaySessions = sessions.filter((s) => s.session_date === todayIso());
  const weekSessions = sessions.filter((s) => s.session_date >= weekStartIso());

  function progressFor(metric: GoalMetricDb, target: number, list: StudySessionRow[]): MetricProgress {
    const gerceklesen = list.reduce((sum, s) => sum + (metric === "sure_dakika" ? s.duration_minutes ?? 0 : s.question_count ?? 0), 0);
    return { hedef: target, gerceklesen, pct: target ? Math.round((gerceklesen / target) * 100) : 0 };
  }

  const dailyProgress = {
    sureDk: progressFor("sure_dakika", dailyTargets.sure_dakika, todaySessions),
    soru: progressFor("soru_sayisi", dailyTargets.soru_sayisi, todaySessions),
  };
  const weeklyProgress = {
    sureDk: progressFor("sure_dakika", weeklyTargets.sure_dakika, weekSessions),
    soru: progressFor("soru_sayisi", weeklyTargets.soru_sayisi, weekSessions),
  };

  const daysWithSession = new Set(sessions.map((s) => s.session_date));
  let streak = 0;
  const cursor = new Date();
  if (!daysWithSession.has(todayIso())) cursor.setDate(cursor.getDate() - 1);
  while (daysWithSession.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    loaded,
    dailyTargets,
    weeklyTargets,
    dailyProgress,
    weeklyProgress,
    streak,
    sessions,
    todaySessions,
    addSession,
    setGoal,
    isLoggedIn: Boolean(user),
  };
}
