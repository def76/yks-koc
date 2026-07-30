import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useTopicProgress } from "@/hooks/useTopicProgress";
import { netEntriesService, latestNetsBySubject } from "@/services/netEntriesService";
import { TRACKS, TYT_SUBJECTS, AYT_ENTRY_SUBJECTS, MONTHS_TO_DAYS, DENEME_SAYISI_HAFTALIK } from "@/constants/tracks";
import { calculatePlacementScore, calculateRanking, calculateOBP, DAGILIM } from "@/services/puanHesaplama";
import { combineTrackNetler, deriveLegacyAytNet, TRACK_TO_PUAN_TURU } from "@/utils/netCombine";
import type { TrackKey, MonthsLeft, NetMap } from "@/types/track";

function buildRealNetler(trackKey: TrackKey, tytVals: NetMap, aytVals: NetMap) {
  const n = (v: string | undefined) => (v === "" || v == null ? 0 : Number(v));
  const tytNetler = {
    turkce: n(tytVals.turkce),
    sosyal1: n(tytVals.sosyal1),
    matematik: n(tytVals.matematik),
    fen: n(tytVals.fen),
  };
  const aytNetler: Record<string, number> = {};
  for (const [key, val] of Object.entries(aytVals)) aytNetler[key] = n(val);
  return combineTrackNetler(trackKey, tytNetler, aytNetler);
}

export function useKocProgramiState() {
  const { user } = useAuth();
  const { profile, updateSetting, isLoggedIn } = useProfileSettings();
  const { getStatus, cycleStatus, subjectProgress } = useTopicProgress();
  const location = useLocation();

  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);
  const [localTrack, setLocalTrack] = useState<TrackKey>("sayisal");
  const [tyt, setTyt] = useState<NetMap>({ turkce: "", sosyal1: "", matematik: "", fen: "" });
  const [ayt, setAyt] = useState<NetMap>({});
  const [tytTarget, setTytTarget] = useState<NetMap>({});
  const [aytTarget, setAytTarget] = useState<NetMap>({});
  const [localDailyHours, setLocalDailyHours] = useState(4);
  const [localMonthsLeft, setLocalMonthsLeft] = useState<MonthsLeft>("6-9");
  const [localDiplomaNotuStr, setLocalDiplomaNotuStr] = useState("");
  const [localDahaOnceYerlesti, setLocalDahaOnceYerlesti] = useState(false);
  const [localNetAktarimiAktif, setLocalNetAktarimiAktif] = useState(true);
  const [programGenerated, setProgramGenerated] = useState(false);
  const [netsLoaded, setNetsLoaded] = useState(false);

  const track = isLoggedIn ? ((profile?.track as TrackKey) ?? "sayisal") : localTrack;
  const dailyHours = isLoggedIn ? (profile?.daily_hours ?? 4) : localDailyHours;
  const monthsLeft = isLoggedIn ? ((profile?.months_left as MonthsLeft) ?? "6-9") : localMonthsLeft;
  const diplomaNotuStr = isLoggedIn ? (profile?.diploma_notu != null ? String(profile.diploma_notu) : "") : localDiplomaNotuStr;
  const dahaOnceYerlesti = isLoggedIn ? (profile?.daha_once_yerlesti ?? false) : localDahaOnceYerlesti;
  const netAktarimiAktif = isLoggedIn ? (profile?.net_aktarimi_aktif ?? true) : localNetAktarimiAktif;
  const isim = profile?.display_name || (user?.user_metadata?.full_name as string | undefined) || user?.email?.split("@")[0] || "Öğrenci";

  function setTrack(next: TrackKey) {
    setAyt({});
    setAytTarget({});
    if (isLoggedIn) updateSetting({ track: next });
    else setLocalTrack(next);
  }
  function setDailyHours(next: number) {
    if (isLoggedIn) updateSetting({ daily_hours: next });
    else setLocalDailyHours(next);
  }
  function setMonthsLeft(next: MonthsLeft) {
    setProgramGenerated(false);
    if (isLoggedIn) updateSetting({ months_left: next });
    else setLocalMonthsLeft(next);
  }
  function setDiplomaNotuStr(next: string) {
    if (isLoggedIn) updateSetting({ diploma_notu: next === "" ? null : Number(next) });
    else setLocalDiplomaNotuStr(next);
  }
  function setDahaOnceYerlesti(next: boolean) {
    if (isLoggedIn) updateSetting({ daha_once_yerlesti: next });
    else setLocalDahaOnceYerlesti(next);
  }
  function setNetAktarimiAktif(next: boolean) {
    if (isLoggedIn) updateSetting({ net_aktarimi_aktif: next });
    else setLocalNetAktarimiAktif(next);
  }

  // Net Hesaplama'dan "Koç Programı'na Aktar" ile gelindiyse netleri doldur.
  useEffect(() => {
    const state = location.state as { importedTyt?: NetMap; importedAyt?: NetMap } | null;
    if (state?.importedTyt) setTyt((p) => ({ ...p, ...state.importedTyt }));
    if (state?.importedAyt) setAyt((p) => ({ ...p, ...state.importedAyt }));
    if (state?.importedTyt || state?.importedAyt) {
      setStep(1);
      setMaxReached(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Giriş yapılmışsa kayıtlı netleri yükle (konu durumları useTopicProgress'ten gelir).
  useEffect(() => {
    if (!user) {
      setNetsLoaded(true);
      return;
    }
    let cancelled = false;
    setNetsLoaded(false);
    netEntriesService
      .list(user.id)
      .then((netRows) => {
        if (cancelled) return;
        const latest = latestNetsBySubject(netRows);
        const nextTyt: NetMap = {};
        const nextAyt: NetMap = {};
        const nextTytTarget: NetMap = {};
        const nextAytTarget: NetMap = {};
        for (const [key, row] of latest) {
          const [section, subjectKey, isTarget] = key.split(":");
          const target: NetMap = section === "TYT" ? (isTarget === "true" ? nextTytTarget : nextTyt) : isTarget === "true" ? nextAytTarget : nextAyt;
          target[subjectKey] = String(row.net);
        }
        setTyt((p) => ({ ...p, ...nextTyt }));
        setAyt((p) => ({ ...p, ...nextAyt }));
        setTytTarget((p) => ({ ...p, ...nextTytTarget }));
        setAytTarget((p) => ({ ...p, ...nextAytTarget }));
      })
      .finally(() => {
        if (!cancelled) setNetsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Netler değiştikçe (debounce'lu) Supabase'e satır satır kaydet.
  useEffect(() => {
    if (!user || !netsLoaded) return;
    const id = setTimeout(() => {
      const jobs: Promise<unknown>[] = [];
      TYT_SUBJECTS.forEach((s) => {
        if (tyt[s.key] !== undefined && tyt[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "TYT", subjectKey: s.key, net: Number(tyt[s.key]) }));
        }
        if (tytTarget[s.key] !== undefined && tytTarget[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "TYT", subjectKey: s.key, net: Number(tytTarget[s.key]), isTarget: true }));
        }
      });
      AYT_ENTRY_SUBJECTS[track].forEach((s) => {
        if (ayt[s.key] !== undefined && ayt[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "AYT", subjectKey: s.key, net: Number(ayt[s.key]) }));
        }
        if (aytTarget[s.key] !== undefined && aytTarget[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "AYT", subjectKey: s.key, net: Number(aytTarget[s.key]), isTarget: true }));
        }
      });
      Promise.all(jobs).catch(() => {});
    }, 800);
    return () => clearTimeout(id);
  }, [user, netsLoaded, tyt, ayt, tytTarget, aytTarget, track]);

  // Net girişi: ea/sözel'de bile puan formülünün beklediği ham ders bazında (bkz. AYT_ENTRY_SUBJECTS).
  const aytSubjects = AYT_ENTRY_SUBJECTS[track];
  // Çalışma planı/öncelik listesi: sınav kağıdının fiziksel bölünmesine göre birleşik testler bazında.
  const planSubjects = TRACKS[track].subjects;

  const entryList = useMemo(() => {
    const t = TYT_SUBJECTS.map((s) => ({
      ...s,
      section: "TYT" as const,
      net: tyt[s.key] === "" || tyt[s.key] == null ? null : Number(tyt[s.key]),
      target: tytTarget[s.key] === "" || tytTarget[s.key] == null ? null : Number(tytTarget[s.key]),
    }));
    const a = aytSubjects.map((s) => ({
      ...s,
      section: "AYT" as const,
      net: ayt[s.key] === "" || ayt[s.key] == null ? null : Number(ayt[s.key]),
      target: aytTarget[s.key] === "" || aytTarget[s.key] == null ? null : Number(aytTarget[s.key]),
    }));
    return [...t, ...a];
  }, [tyt, ayt, tytTarget, aytTarget, aytSubjects]);

  const numericAyt = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(ayt)) out[k] = v === "" || v == null ? 0 : Number(v);
    return out;
  }, [ayt]);
  const numericAytTarget = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(aytTarget)) out[k] = v === "" || v == null ? 0 : Number(v);
    return out;
  }, [aytTarget]);
  const combinedAytNet = useMemo(() => deriveLegacyAytNet(track, numericAyt), [track, numericAyt]);
  const combinedAytTarget = useMemo(() => deriveLegacyAytNet(track, numericAytTarget), [track, numericAytTarget]);

  const planList = useMemo(() => {
    const t = TYT_SUBJECTS.map((s) => ({
      ...s,
      section: "TYT" as const,
      net: tyt[s.key] === "" || tyt[s.key] == null ? null : Number(tyt[s.key]),
      target: tytTarget[s.key] === "" || tytTarget[s.key] == null ? null : Number(tytTarget[s.key]),
    }));
    const a = planSubjects.map((s) => ({
      ...s,
      section: "AYT" as const,
      net: combinedAytNet[s.key] ?? null,
      target: combinedAytTarget[s.key] ?? null,
    }));
    return [...t, ...a];
  }, [tyt, tytTarget, planSubjects, combinedAytNet, combinedAytTarget]);

  const tytNet = TYT_SUBJECTS.reduce((sum, s) => sum + (Number(tyt[s.key]) || 0), 0);
  const tytTotal = TYT_SUBJECTS.reduce((sum, s) => sum + s.total, 0);
  const aytNet = aytSubjects.reduce((sum, s) => sum + (Number(ayt[s.key]) || 0), 0);
  const aytTotal = aytSubjects.reduce((sum, s) => sum + s.total, 0);

  // Hedef net artık her zaman zorunlu (bkz. NetlerStep — "girmek istiyorum" tiki kaldırıldı).
  const hasTargets = entryList.every((s) => s.target !== null);

  const puanTuru = TRACK_TO_PUAN_TURU[track];
  const diplomaNotu = diplomaNotuStr === "" ? null : Math.min(100, Math.max(0, Number(diplomaNotuStr) || 0));

  const hamPuan = calculatePlacementScore(buildRealNetler(track, tyt, ayt), puanTuru);
  const approxRanking = calculateRanking(hamPuan, puanTuru, "sinav");
  const havuz = DAGILIM[puanTuru].sinavPuani[DAGILIM[puanTuru].sinavPuani.length - 1].aday;
  const obpKatkisi = diplomaNotu != null ? calculateOBP(diplomaNotu, dahaOnceYerlesti) : 0;
  const yerlestirmePuani = hamPuan + obpKatkisi;
  const approxYerlestirmeRanking = diplomaNotu != null ? calculateRanking(yerlestirmePuani, puanTuru, "yerlestirme") : null;

  let approxTargetRanking = 1;
  let approxTargetYerlestirmeRanking: number | null = null;
  if (hasTargets) {
    const targetPuan = calculatePlacementScore(buildRealNetler(track, tytTarget, aytTarget), puanTuru);
    approxTargetRanking = calculateRanking(targetPuan, puanTuru, "sinav");
    if (diplomaNotu != null) {
      approxTargetYerlestirmeRanking = calculateRanking(targetPuan + obpKatkisi, puanTuru, "yerlestirme");
    }
  }

  const allFilled = entryList.every((s) => s.net !== null && s.target !== null);

  const subjectsWithGap = planList
    .filter((s) => s.net !== null && s.total > 0)
    .map((s) => {
      const gap = hasTargets ? Math.max(0.1, (s.target as number) - (s.net as number)) : Math.max(1, s.total * (1 - (s.net as number) / s.total));
      return { ...s, ratio: (s.net as number) / s.total, gap };
    })
    .sort((a, b) => b.gap - a.gap);

  const priority = subjectsWithGap.slice(0, Math.min(3, subjectsWithGap.length));
  const strong = subjectsWithGap.slice(Math.min(3, subjectsWithGap.length)).sort((a, b) => a.ratio - b.ratio);

  const totalGap = subjectsWithGap.reduce((sum, s) => sum + s.gap, 0) || 1;
  const totalDays = MONTHS_TO_DAYS[monthsLeft];
  const weeklyDenemeSayisi = DENEME_SAYISI_HAFTALIK[monthsLeft];
  const priorityKeys = new Set(priority.map((s) => s.key));

  const plan = subjectsWithGap
    .map((s) => {
      const weight = s.gap / totalGap;
      const daysAllocated = Math.max(2, Math.round(totalDays * weight));
      const notDone = s.topics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) !== "tamamlandi");
      const remainingCount = Math.min(notDone.length, Math.max(1, Math.round(s.topics.length * Math.min(1, s.gap / s.total))));
      const remainingTopics = notDone.slice(0, remainingCount);
      return { ...s, daysAllocated, remainingTopics };
    })
    .sort((a, b) => b.daysAllocated - a.daysAllocated);

  function goNext() {
    const n = Math.min(4, step + 1);
    setStep(n);
    setMaxReached((m) => Math.max(m, n));
  }

  function resetNetler() {
    setTyt({ turkce: "", sosyal1: "", matematik: "", fen: "" });
    setAyt({});
    setTytTarget({});
    setAytTarget({});
    if (user) netEntriesService.deleteAll(user.id).catch((err) => console.error("Netler silinemedi:", err));
  }

  return {
    step,
    setStep,
    maxReached,
    track,
    setTrack,
    tyt,
    setTyt,
    ayt,
    setAyt,
    tytTarget,
    setTytTarget,
    aytTarget,
    setAytTarget,
    dailyHours,
    setDailyHours,
    monthsLeft,
    setMonthsLeft,
    diplomaNotuStr,
    setDiplomaNotuStr,
    dahaOnceYerlesti,
    setDahaOnceYerlesti,
    netAktarimiAktif,
    setNetAktarimiAktif,
    programGenerated,
    setProgramGenerated,
    getStatus,
    cycleStatus,
    subjectProgress,
    aytSubjects,
    tytNet,
    tytTotal,
    aytNet,
    aytTotal,
    hasTargets,
    hamPuan,
    obpKatkisi,
    yerlestirmePuani,
    approxRanking,
    approxYerlestirmeRanking,
    approxTargetRanking,
    approxTargetYerlestirmeRanking,
    havuz,
    allFilled,
    priority,
    strong,
    priorityKeys,
    plan,
    weeklyDenemeSayisi,
    goNext,
    resetNetler,
    isim,
  };
}
