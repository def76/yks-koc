import { toplamDakika, tamamlananDakika, bekleyenDakika, isoTarihFarki } from "@/utils/programIstatistikleri";
import { isoTarihEkle } from "@/utils/programPersistence";
import type { StudyDayRow, StudyProgramRow, StudyTaskRow } from "@/supabase/types";

/**
 * FAZ 5.1 — Dashboard/Hedeflerim'e özel SAF istatistik ve mesaj fonksiyonları.
 *
 * Bu dosya da (programIstatistikleri.ts gibi) YENİ PLAN ÜRETMEZ, yeni bir DB sorgusu
 * yapmaz — sadece zaten elde olan `dbProgram` (days/tasks/program) üzerinde saf hesap
 * yapar. React bağımlılığı yok.
 */

export type GunZamanDilimi = "sabah" | "ogle" | "aksam";

/** Saat (0-23) → gün dilimi. Sabah 05-11, öğle 12-17, akşam 18-04. */
export function gunZamanDilimiBelirle(saat: number): GunZamanDilimi {
  if (saat >= 5 && saat <= 11) return "sabah";
  if (saat >= 12 && saat <= 17) return "ogle";
  return "aksam";
}

const KARSILAMA_MESAJI: Record<GunZamanDilimi, string> = {
  sabah: "Günaydın",
  ogle: "İyi Günler",
  aksam: "İyi Akşamlar",
};

/** FAZ 8.0 — Dashboard hero'sundaki saat bazlı selamlama. `gunZamanDilimiBelirle`'ın
 * (yukarıda, zaten var) aynı dilimlerini kullanır — yeni bir zaman dilimi kuralı YOK. */
export function gunSelamlamasi(saat: number): string {
  return KARSILAMA_MESAJI[gunZamanDilimiBelirle(saat)];
}

/** Haftalık ilerleme yüzdesine (0-100) göre bant mesajı — 4 sabit bant, random YOK. */
const YUZDE_BANT_MESAJLARI: { max: number; mesajlar: Record<GunZamanDilimi, string> }[] = [
  {
    max: 20,
    mesajlar: {
      sabah: "Güne erken başlıyorsun — bugün başlayarak büyük fark oluşturabilirsin.",
      ogle: "Henüz başlangıçtasın, öğleden sonrayı değerlendirmek için iyi bir fırsat.",
      aksam: "Bugün başlayarak büyük fark oluşturabilirsin — yarın erken başla.",
    },
  },
  {
    max: 50,
    mesajlar: {
      sabah: "Güzel gidiyorsun, bu tempoyla sabah çalışması fark yaratır.",
      ogle: "Güzel gidiyorsun — öğleden sonra biraz daha ilerlet.",
      aksam: "Güzel gidiyorsun, akşam kısa bir tekrarla günü tamamla.",
    },
  },
  {
    max: 80,
    mesajlar: {
      sabah: "Programını bozmadan güne başla, iyi ilerliyorsun.",
      ogle: "Programını bozmadan devam et, haftanın yarısını geride bıraktın.",
      aksam: "Programını bozmadan devam et — akşam görevlerini tamamlamayı unutma.",
    },
  },
  {
    max: 100,
    mesajlar: {
      sabah: "Haftayı harika tamamlıyorsun, bugün de aynı tempoda devam et.",
      ogle: "Haftayı harika tamamlıyorsun, son detayları öğleden sonra bitir.",
      aksam: "Haftayı harika tamamlıyorsun — bugünü de kapatıp dinlenmeyi hak ettin.",
    },
  },
];

/**
 * Tamamen deterministic (AI yok, random yok) günün motivasyon mesajı. Aynı
 * (saat, haftaYuzdesi) girdisiyle her zaman aynı mesajı döner — sayfa yenilense de
 * değişmez, sadece saat dilimi veya haftalık ilerleme değiştiğinde değişir.
 */
export function gunlukMotivasyonMesaji(saat: number, haftaYuzdesi: number): string {
  const dilim = gunZamanDilimiBelirle(saat);
  const bant = YUZDE_BANT_MESAJLARI.find((b) => haftaYuzdesi <= b.max) ?? YUZDE_BANT_MESAJLARI[YUZDE_BANT_MESAJLARI.length - 1];
  return bant.mesajlar[dilim];
}

export interface ProgramSureBilgisi {
  toplamDakika: number;
  tamamlananDakika: number;
  kalanDakika: number;
  baslangicTarihi: string;
  tahminiBitisTarihi: string | null;
  sinavaKalanGun: number;
}

/** Hedeflerim'deki "Program Durumu" kartı için süre/tarih özeti. Dakika hesapları
 * `programIstatistikleri.ts`'teki mevcut fonksiyonlardan (tekrar yazılmadı). */
export function programSureBilgisi(program: StudyProgramRow, days: StudyDayRow[], tasks: StudyTaskRow[], bugun: Date): ProgramSureBilgisi {
  const toplam = toplamDakika(tasks);
  const tamam = tamamlananDakika(tasks);
  const kalan = bekleyenDakika(tasks);
  const sonGun = days.reduce<string | null>((en, d) => (en === null || d.tarih > en ? d.tarih : en), null);
  const bugunIso = isoTarihEkle(bugun, 0);
  const sinavaKalanGun = Math.max(0, isoTarihFarki(bugunIso, program.exam_date));
  return {
    toplamDakika: toplam,
    tamamlananDakika: tamam,
    kalanDakika: kalan,
    baslangicTarihi: program.created_at,
    tahminiBitisTarihi: sonGun,
    sinavaKalanGun,
  };
}
