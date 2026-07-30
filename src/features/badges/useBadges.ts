import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useHedefler } from "@/features/hedefler/useHedefler";
import { netEntriesService } from "@/services/netEntriesService";
import { badgesService } from "@/services/badgesService";
import { BADGE_CHECKS } from "@/constants/badgeChecks";
import type { BadgeRow } from "@/supabase/types";

export function useBadges() {
  const { user } = useAuth();
  const { profile, updateSetting } = useProfileSettings();
  const { loaded: hedeflerLoaded, sessions, streak, weeklyProgress } = useHedefler();

  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [earnedCodes, setEarnedCodes] = useState<Set<string>>(new Set());
  const [hasNet, setHasNet] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!user) {
      setBadges([]);
      setEarnedCodes(new Set());
      setHasNet(false);
      setLoaded(true);
      return;
    }
    let cancelled = false;
    setLoaded(false);
    Promise.all([badgesService.listAll(), badgesService.listEarned(user.id), netEntriesService.list(user.id)])
      .then(([allBadges, earnedRows, netRows]) => {
        if (cancelled) return;
        setBadges(allBadges);
        const idToCode = new Map(allBadges.map((b) => [b.id, b.code]));
        setEarnedCodes(new Set(earnedRows.map((r) => idToCode.get(r.badge_id)).filter((c): c is string => Boolean(c))));
        setHasNet(netRows.length > 0);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Var olan istatistiklere göre yeni kazanılan rozetleri değerlendirip kaydeder.
  useEffect(() => {
    if (!user || !loaded || !hedeflerLoaded || badges.length === 0) return;
    const stats = {
      hasNet,
      soruToplam: sessions.reduce((sum, s) => sum + (s.question_count ?? 0), 0),
      sureToplam: sessions.reduce((sum, s) => sum + (s.duration_minutes ?? 0), 0),
      streak,
      denemeYapildi: sessions.some((s) => s.subject_key === "deneme"),
      haftalikTamamlandi: weeklyProgress.soru.pct >= 100 || weeklyProgress.sureDk.pct >= 100,
    };
    for (const badge of badges) {
      if (earnedCodes.has(badge.code)) continue;
      const check = BADGE_CHECKS[badge.code];
      if (!check || !check(stats)) continue;
      badgesService
        .award(user.id, badge.id)
        .then(() => setEarnedCodes((prev) => new Set(prev).add(badge.code)))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, hedeflerLoaded, badges, sessions, streak, weeklyProgress, hasNet]);

  const earnedBadges = badges.filter((b) => earnedCodes.has(b.code));
  const selectedBadge = badges.find((b) => b.code === profile?.selected_badge_code) ?? null;

  function selectBadge(code: string | null) {
    updateSetting({ selected_badge_code: code });
  }

  return { loaded, badges, earnedBadges, earnedCodes, selectedBadge, selectBadge };
}
