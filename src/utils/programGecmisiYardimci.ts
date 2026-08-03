import { gunAdiVeHaftaSonu } from "@/utils/programPersistence";
import { toplamDakika, tamamlananDakika, toplamGorevSayisi, tamamlananGorevSayisi, haftalikIlerleme } from "@/utils/programIstatistikleri";
import { TRACKS } from "@/constants/tracks";
import type { StudyDayRow, StudyProgramDurumDb, StudyTaskRow, TrackKeyDb } from "@/supabase/types";
import type { ProgramAgaci } from "@/services/studyProgramService";

/**
 * FAZ 6.2.1 — SAF yardımcı fonksiyonlar (Program Geçmişi detay modalı + PDF/yazdır için).
 * Hiçbir Supabase çağrısı yok, hiçbir yeni hesap ALGORİTMASI yok — sadece zaten elde olan
 * `days`/`tasks`'ı (bkz. useProgramGecmisi) görüntülemek için grupluyor/etiketliyor.
 */

/** FAZ 7.1 — `study_programs.name` doluysa AYNEN gösterilir; boşsa (kullanıcı program
 * oluştururken isim vermediyse ya da eski/migration-öncesi kayıt) track'e göre otomatik
 * bir isim üretilir (bkz. FAZ 6.2.1 madde 5). */
export function programAdiUret(track: TrackKeyDb, name: string | null): string {
  const temiz = name?.trim() ?? "";
  if (temiz) return temiz;
  return `${TRACKS[track].label} Programı`;
}

export interface ProgramGunGrubu {
  dayId: string;
  gun: string;
  haftaSonu: boolean;
  tarih: string;
  gorevler: StudyTaskRow[];
  toplamDakika: number;
}

/** `days`/`tasks`'ı tarihe göre sıralı, gün başına gruplanmış hale getirir — detay modalı
 * ve PDF/yazdır aynı bu tek yapıyı okur. */
export function programGunGruplariUret(days: StudyDayRow[], tasks: StudyTaskRow[]): ProgramGunGrubu[] {
  const gunlerTarihSirali = [...days].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  return gunlerTarihSirali.map((d) => {
    const { gun, haftaSonu } = gunAdiVeHaftaSonu(d.tarih);
    const gununGorevleri = tasks.filter((t) => t.day_id === d.id).sort((a, b) => a.sira - b.sira);
    return { dayId: d.id, gun, haftaSonu, tarih: d.tarih, gorevler: gununGorevleri, toplamDakika: toplamDakika(gununGorevleri) };
  });
}

export type ProgramGecmisiFiltre = "hepsi" | StudyProgramDurumDb;
export type ProgramGecmisiSiralama = "en-yeni" | "en-eski" | "az" | "za";

/**
 * FAZ 7.3 — Program Geçmişi'nde arama/filtre/sıralama TAMAMEN bellekte yapılır (`getAllPrograms`
 * zaten TÜM programları tek seferde çekiyor, bkz. useProgramGecmisi.ts) — yeni bir Supabase
 * sorgusu YOK. Arama, `programAdiUret`in gösterdiği AYNI adı (gerçek isim ya da otomatik
 * üretilen) karşılaştırır ki kullanıcı ekranda gördüğü metne göre arayabilsin.
 */
export function programlariFiltreleVeSirala(
  programlar: ProgramAgaci[],
  arama: string,
  filtre: ProgramGecmisiFiltre,
  siralama: ProgramGecmisiSiralama
): ProgramAgaci[] {
  const aramaTemiz = arama.trim().toLocaleLowerCase("tr-TR");

  const filtrelenmis = programlar.filter((a) => {
    if (filtre !== "hepsi" && a.program.durum !== filtre) return false;
    if (!aramaTemiz) return true;
    const ad = programAdiUret(a.program.track, a.program.name).toLocaleLowerCase("tr-TR");
    return ad.includes(aramaTemiz);
  });

  const siralanmis = [...filtrelenmis];
  siralanmis.sort((a, b) => {
    switch (siralama) {
      case "en-eski":
        return a.program.created_at.localeCompare(b.program.created_at);
      case "az":
        return programAdiUret(a.program.track, a.program.name).localeCompare(
          programAdiUret(b.program.track, b.program.name),
          "tr-TR"
        );
      case "za":
        return programAdiUret(b.program.track, b.program.name).localeCompare(
          programAdiUret(a.program.track, a.program.name),
          "tr-TR"
        );
      case "en-yeni":
      default:
        return b.program.created_at.localeCompare(a.program.created_at);
    }
  });

  return siralanmis;
}

export interface ProgramKarsilastirmaVerisi {
  programAdi: string;
  toplamGorev: number;
  tamamlananGorev: number;
  toplamDakika: number;
  tamamlananDakika: number;
  basariYuzdesi: number;
  programSuresiGun: number;
  gunlukCalismaSaati: number;
  haftalikDeneme: number;
}

/**
 * FAZ 7.4 — "Karşılaştır" kartları için: bir `ProgramAgaci`'nın 8 metriğini toplar. Hepsi
 * `programIstatistikleri.ts`'in (FAZ 5.0) zaten var olan saf fonksiyonlarının çağrılması —
 * yeni bir hesap algoritması YOK, yeni bir Supabase sorgusu YOK (bkz. useProgramGecmisi.ts,
 * `agac.days`/`agac.tasks` zaten bellekte).
 */
export function programKarsilastirmaVerisiUret(agac: ProgramAgaci): ProgramKarsilastirmaVerisi {
  const { program, days, tasks } = agac;
  return {
    programAdi: programAdiUret(program.track, program.name),
    toplamGorev: toplamGorevSayisi(tasks),
    tamamlananGorev: tamamlananGorevSayisi(tasks),
    toplamDakika: toplamDakika(tasks),
    tamamlananDakika: tamamlananDakika(tasks),
    basariYuzdesi: haftalikIlerleme(tasks).yuzde,
    programSuresiGun: days.length,
    gunlukCalismaSaati: program.daily_hours,
    haftalikDeneme: days.filter((d) => d.gun_turu === "deneme").length,
  };
}
