import { gunAdiVeHaftaSonu } from "@/utils/programPersistence";
import { toplamDakika } from "@/utils/programIstatistikleri";
import { TRACKS } from "@/constants/tracks";
import type { StudyDayRow, StudyTaskRow, TrackKeyDb } from "@/supabase/types";

/**
 * FAZ 6.2.1 — SAF yardımcı fonksiyonlar (Program Geçmişi detay modalı + PDF/yazdır için).
 * Hiçbir Supabase çağrısı yok, hiçbir yeni hesap ALGORİTMASI yok — sadece zaten elde olan
 * `days`/`tasks`'ı (bkz. useProgramGecmisi) görüntülemek için grupluyor/etiketliyor.
 */

/** `study_programs.kaynak_girdi` şu an bir isim alanı taşımıyor — ileride eklenirse
 * (`kaynakGirdi.programAdi` gibi) bu fonksiyon önce onu kullanır, yoksa track'e göre
 * otomatik bir isim üretir (bkz. FAZ 6.2.1 madde 5). */
export function programAdiUret(track: TrackKeyDb, kaynakGirdi: Record<string, unknown> | null): string {
  const ozelIsim = kaynakGirdi && typeof kaynakGirdi.programAdi === "string" ? kaynakGirdi.programAdi.trim() : "";
  if (ozelIsim) return ozelIsim;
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
