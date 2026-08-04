import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useHedefler } from "@/features/hedefler/useHedefler";
import { useDenemeAnalizi } from "@/features/deneme-analiz/useDenemeAnalizi";
import { useKocProgramiState } from "@/features/koc-programi/useKocProgramiState";
import { pickMotivationMessage } from "@/utils/motivationEngine";
import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";
import {
  bugununGorevleri,
  bugununGunu,
  bekleyenGorevSayisi,
  gununOzeti,
  haftalikIlerleme,
  haftaGunTuruOzeti,
  tamamlananGorevSayisi,
  toplamGorevSayisi,
  yaklasanDenemeGunleri,
} from "@/utils/programIstatistikleri";
import { gunlukMotivasyonMesaji, gunSelamlamasi, programSureBilgisi } from "@/utils/dashboardIstatistikleri";
import { calismaSerisiHesapla, gunlukBildirimMesaji, programUyarilariUret } from "@/utils/programBildirimleri";
import { programAdiUret } from "@/utils/programGecmisiYardimci";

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

/** FAZ 8.0 — "Program Durumu" (E) kartı için — hepsi `dbProgram` üzerinden zaten
 * hesaplanmış `haftaOzeti`/`haftaGorevSayilari`/`programAdiUret`'in bir araya toplanması,
 * yeni bir hesap YOK. */
export interface ProgramDurumuOzeti {
  programAdi: string;
  olusturulmaTarihi: string;
  gunlukCalismaSaati: number;
  haftalikDenemeSayisi: number;
  toplamGorev: number;
  tamamlananGorev: number;
  bekleyenGorev: number;
  toplamCalismaDakika: number;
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
    dbProgram,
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

  // FAZ 5.0 — Koç Programı'nda üretilip DB'ye kaydedilmiş (study_programs/study_days/
  // study_tasks) haftalık programın Dashboard'daki özeti. `dbProgram` zaten
  // useKocProgramiState (yukarıda) tarafından bir kez çekiliyor — burada AYRI bir DB
  // sorgusu YOK, sadece zaten elde olan `days`/`tasks` üzerinde saf hesap yapılıyor.
  const bugun = new Date();
  const bugunTarihi = bugun.toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
  const gununGorevleriListesi = dbProgram ? bugununGorevleri(dbProgram.days, dbProgram.tasks, bugun) : [];
  const gunOzetiSonucu = gununOzeti(gununGorevleriListesi);
  const bugununGunSatiri = dbProgram ? bugununGunu(dbProgram.days, bugun) : null;
  const haftaOzeti = dbProgram ? haftalikIlerleme(dbProgram.tasks) : null;
  const haftaGorevSayilari = dbProgram
    ? {
        toplam: toplamGorevSayisi(dbProgram.tasks),
        tamamlanan: tamamlananGorevSayisi(dbProgram.tasks),
        bekleyen: bekleyenGorevSayisi(dbProgram.tasks),
      }
    : null;
  const yaklasanDenemeler = dbProgram ? yaklasanDenemeGunleri(dbProgram.days, bugun) : [];

  // FAZ 5.1 — programa bağlı, tamamen deterministic günün motivasyon mesajı (saat +
  // haftalık ilerleme yüzdesine göre, AI/random yok). Program yoksa 0% bandı kullanılır.
  const programMotivasyonMesaji = gunlukMotivasyonMesaji(bugun.getHours(), haftaOzeti?.yuzde ?? 0);

  // FAZ 6.0 — bildirim/uyarı/seri katmanı. Hepsi `dbProgram` üzerinden, ek Supabase
  // sorgusu yok. `calismaSerisi` sadece `dbProgram.days` (study_days) kullanır.
  const gunlukBildirim = gunlukBildirimMesaji(dbProgram !== null, bugununGunSatiri, gunOzetiSonucu, haftaOzeti?.yuzde ?? 0);
  const calismaSerisi = dbProgram ? calismaSerisiHesapla(dbProgram.days, bugun) : null;
  const sinavaKalanGun = dbProgram ? programSureBilgisi(dbProgram.program, dbProgram.days, dbProgram.tasks, bugun).sinavaKalanGun : null;
  const programUyarilari = dbProgram && sinavaKalanGun !== null ? programUyarilariUret(gunOzetiSonucu, haftaOzeti?.yuzde ?? 0, dbProgram.days, bugun, sinavaKalanGun) : [];

  // FAZ 8.0 — Dashboard'u ana kontrol paneline dönüştüren hero/özet alanları. Hepsi
  // `dbProgram` üzerinden, ek Supabase sorgusu YOK (bkz. utils/programGecmisiYardimci.ts,
  // utils/programIstatistikleri.ts, utils/dashboardIstatistikleri.ts — hepsi zaten var olan
  // saf fonksiyonlar).
  const karsilama = gunSelamlamasi(bugun.getHours());
  const programAdi = dbProgram ? programAdiUret(dbProgram.program.track, dbProgram.program.name) : null;
  const gunlukCalismaHedefiSaat = dbProgram?.program.daily_hours ?? profile?.daily_hours ?? null;
  const haftaGunTuruOzetiSonucu = dbProgram ? haftaGunTuruOzeti(dbProgram.days) : null;
  const programDurumu: ProgramDurumuOzeti | null =
    dbProgram && haftaOzeti && haftaGorevSayilari
      ? {
          programAdi: programAdiUret(dbProgram.program.track, dbProgram.program.name),
          olusturulmaTarihi: dbProgram.program.created_at,
          gunlukCalismaSaati: dbProgram.program.daily_hours,
          haftalikDenemeSayisi: haftaGunTuruOzetiSonucu?.denemeGunSayisi ?? 0,
          toplamGorev: haftaGorevSayilari.toplam,
          tamamlananGorev: haftaGorevSayilari.tamamlanan,
          bekleyenGorev: haftaGorevSayilari.bekleyen,
          toplamCalismaDakika: haftaOzeti.toplamDakika,
        }
      : null;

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
    programVarMi: dbProgram !== null,
    bugunTarihi,
    gunOzeti: gunOzetiSonucu,
    bugununDurumu: bugununGunSatiri?.durum ?? null,
    haftaOzeti,
    haftaGorevSayilari,
    yaklasanDenemeler,
    programMotivasyonMesaji,
    gunlukBildirim,
    calismaSerisi,
    programUyarilari,
    karsilama,
    programAdi,
    sinavaKalanGun,
    gunlukCalismaHedefiSaat,
    haftaGunTuruOzeti: haftaGunTuruOzetiSonucu,
    programDurumu,
  };
}
