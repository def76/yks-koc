import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useHedefler } from "@/features/hedefler/useHedefler";
import { useDenemeAnalizi } from "@/features/deneme-analiz/useDenemeAnalizi";
import { useKocProgramiState } from "@/features/koc-programi/useKocProgramiState";
import { pickMotivationMessage } from "@/utils/motivationEngine";
import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";

const VARSAYILAN_SINAV_TARIHI = "2027-06-19";

export interface DashboardGorev {
  key: string;
  label: string;
  soru: number;
  done: boolean;
}

export interface HedefNetDurumu {
  label: string;
  hedef: number;
  suAn: number;
  kalan: number;
}

export interface YksSimulasyonu {
  tytNet: number;
  aytNet: number;
  trackLabel: string;
  siralama: number;
}

function isimden(profileAdi: string | null | undefined, metaAdi: string | null | undefined, email: string | null | undefined): string {
  if (profileAdi) return profileAdi;
  if (metaAdi) return metaAdi;
  if (email) return email.split("@")[0];
  return "Öğrenci";
}

function formatSure(dakika: number): string {
  const saat = Math.floor(dakika / 60);
  const kalanDk = Math.round(dakika % 60);
  if (saat <= 0) return `${kalanDk} Dakika`;
  return `${saat} Saat ${kalanDk} Dakika`;
}

function ortalama(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function useDashboard() {
  const { user } = useAuth();
  const { profile } = useProfileSettings();
  const { loaded, dailyProgress, streak, todaySessions, addSession } = useHedefler();
  const { gosterimler } = useDenemeAnalizi();
  const {
    priority,
    allFilled,
    tytNet,
    aytNet,
    tytTarget,
    aytTarget,
    aytSubjects,
    netAktarimiAktif,
    track,
    approxRanking,
    approxYerlestirmeRanking,
  } = useKocProgramiState();

  const isim = isimden(profile?.display_name, (user?.user_metadata?.full_name as string | undefined) ?? null, user?.email ?? null);

  const hedefPct = Math.max(0, Math.min(100, Math.round((dailyProgress.soru.pct + dailyProgress.sureDk.pct) / 2)));
  const sureLabel = formatSure(dailyProgress.sureDk.gerceklesen);

  const tytDenemeOrtalama = ortalama(gosterimler.filter((g) => g.examSection === "TYT").map((g) => g.netToplam));
  const aytDenemeOrtalama = ortalama(gosterimler.filter((g) => g.examSection === "AYT").map((g) => g.netToplam));
  const ortalamaNet = tytDenemeOrtalama + aytDenemeOrtalama;

  const tytHedef = netAktarimiAktif
    ? TYT_SUBJECTS.reduce((sum, s) => sum + (Number(tytTarget[s.key]) || 0), 0)
    : (profile?.tyt_hedef_net ?? 0);
  const aytHedef = netAktarimiAktif
    ? aytSubjects.reduce((sum, s) => sum + (Number(aytTarget[s.key]) || 0), 0)
    : (profile?.ayt_hedef_net ?? 0);
  const tytSuAn = netAktarimiAktif ? tytNet : (profile?.tyt_simdi_net ?? 0);
  const aytSuAn = netAktarimiAktif ? aytNet : (profile?.ayt_simdi_net ?? 0);

  const hedefNetler: HedefNetDurumu[] = [];
  if (tytHedef > 0) {
    hedefNetler.push({ label: "TYT", hedef: tytHedef, suAn: tytSuAn, kalan: Math.max(0, tytHedef - tytSuAn) });
  }
  if (aytHedef > 0) {
    hedefNetler.push({ label: "AYT", hedef: aytHedef, suAn: aytSuAn, kalan: Math.max(0, aytHedef - aytSuAn) });
  }

  // Şu anki (Koç Programı'nda gerçekten girilmiş) TYT/AYT netleriyle sınava girilse çıkacak tahmini sıralama.
  const simulasyon: YksSimulasyonu | null =
    tytNet > 0 || aytNet > 0
      ? { tytNet, aytNet, trackLabel: TRACKS[track].label, siralama: approxYerlestirmeRanking ?? approxRanking }
      : null;

  const doneKeys = new Set(todaySessions.map((s) => s.subject_key));
  const oncelikliDers = priority[0];

  const gorevler: DashboardGorev[] = [
    { key: "paragraf", label: "Paragraf", soru: 30, done: doneKeys.has("paragraf") },
    { key: "problem", label: "Problemler", soru: 20, done: doneKeys.has("problem") },
    ...(oncelikliDers ? [{ key: oncelikliDers.key, label: oncelikliDers.label, soru: 0, done: doneKeys.has(oncelikliDers.key) }] : []),
    { key: "deneme", label: "Deneme", soru: 0, done: doneKeys.has("deneme") },
  ];

  function completeTask(gorev: DashboardGorev) {
    addSession(gorev.key, 0, gorev.soru);
  }

  const sinavTarihi = profile?.exam_date ?? VARSAYILAN_SINAV_TARIHI;
  const gunKaldi = Math.max(0, Math.floor((new Date(sinavTarihi).getTime() - Date.now()) / 86400000));
  const motivasyonMesaji = pickMotivationMessage({ hedefPct, streak, gunKaldi });

  return {
    loaded,
    isim,
    hedefPct,
    soru: dailyProgress.soru,
    sureLabel,
    streak,
    ortalamaNet,
    hedefNetler,
    simulasyon,
    gorevler,
    motivasyonMesaji,
    netlerGirilmemis: !oncelikliDers && !allFilled,
    completeTask,
  };
}
