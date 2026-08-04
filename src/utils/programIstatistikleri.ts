import { bugununIndexiniBul } from "@/utils/programReplanner";
import { gunAdiVeHaftaSonu, haftaTamamlanmaYuzdesiHesapla, isoTarihEkle } from "@/utils/programPersistence";
import type { StudyDayRow, StudyTaskRow } from "@/supabase/types";

/**
 * FAZ 5.0 — Dashboard/Hedeflerim için SAF istatistik fonksiyonları.
 *
 * Bu dosya YENİ PLAN ÜRETMEZ — sadece zaten DB'den çekilmiş (`dbProgram.days`/`.tasks`,
 * bkz. useKocProgramiState.ts) veriyi okuyup görüntüleme için özetler. Hiçbir Supabase
 * çağrısı, hiçbir React kullanımı yok — girdi olarak verilen `days`/`tasks` dizileri
 * üzerinde çalışan saf fonksiyonlar.
 */

/** Bugüne karşılık gelen `study_days` satırı — yoksa `null` (program bu tarihi kapsamıyor). */
export function bugununGunu(days: StudyDayRow[], bugun: Date): StudyDayRow | null {
  const idx = bugununIndexiniBul(days, bugun);
  return idx >= 0 ? days[idx] : null;
}

/** Bugünün görevleri, `sira`ya göre sıralı. Bugün bu programın kapsamında değilse boş dizi. */
export function bugununGorevleri(days: StudyDayRow[], tasks: StudyTaskRow[], bugun: Date): StudyTaskRow[] {
  const gun = bugununGunu(days, bugun);
  if (!gun) return [];
  return tasks.filter((t) => t.day_id === gun.id).sort((a, b) => a.sira - b.sira);
}

export function toplamDakika(tasks: StudyTaskRow[]): number {
  return tasks.reduce((sum, t) => sum + t.dakika, 0);
}

export function tamamlananDakika(tasks: StudyTaskRow[]): number {
  return tasks.filter((t) => t.durum === "tamamlandi").reduce((sum, t) => sum + t.dakika, 0);
}

/** "Bekleyen" = henüz kapanmamış (`bekliyor`/`devam_ediyor`) — `atlanildi` (vazgeçilmiş, zaten
 * yeniden dağıtılmış) bekleyen SAYILMAZ, `tamamlandi` da değil. */
export function bekleyenDakika(tasks: StudyTaskRow[]): number {
  return tasks.filter((t) => t.durum === "bekliyor" || t.durum === "devam_ediyor").reduce((sum, t) => sum + t.dakika, 0);
}

export function toplamGorevSayisi(tasks: StudyTaskRow[]): number {
  return tasks.length;
}

export function tamamlananGorevSayisi(tasks: StudyTaskRow[]): number {
  return tasks.filter((t) => t.durum === "tamamlandi").length;
}

export function bekleyenGorevSayisi(tasks: StudyTaskRow[]): number {
  return tasks.filter((t) => t.durum === "bekliyor" || t.durum === "devam_ediyor").length;
}

export interface IlerlemeOzeti {
  /** 0-100, dakika bazlı — bkz. programPersistence.haftaTamamlanmaYuzdesiHesapla. */
  yuzde: number;
  tamamlananDakika: number;
  kalanDakika: number;
  toplamDakika: number;
}

/** Verilen görev kümesinin (hafta geneli ya da tek gün — fonksiyon kapsam-bağımsız)
 * dakika bazlı ilerleme özeti. Yeni bir yüzde formülü YAZMAZ, mevcut
 * `haftaTamamlanmaYuzdesiHesapla`'yı (FAZ 4.3) kullanır. */
export function haftalikIlerleme(tasks: StudyTaskRow[]): IlerlemeOzeti {
  const toplam = toplamDakika(tasks);
  const tamam = tamamlananDakika(tasks);
  return {
    yuzde: haftaTamamlanmaYuzdesiHesapla(tasks),
    tamamlananDakika: tamam,
    kalanDakika: Math.max(0, toplam - tamam),
    toplamDakika: toplam,
  };
}

export interface GunOzeti {
  gorevSayisi: number;
  tamamlananGorevSayisi: number;
  bekleyenGorevSayisi: number;
  toplamDakika: number;
  tamamlananDakika: number;
  kalanDakika: number;
  tamamlanmaYuzdesi: number;
  ilkBesGorev: StudyTaskRow[];
}

/** "Bugünkü Program" kartı için — `bugununGorevleri()`'nin çıktısını özetler. */
export function gununOzeti(gununGorevleri: StudyTaskRow[]): GunOzeti {
  return {
    gorevSayisi: gununGorevleri.length,
    tamamlananGorevSayisi: tamamlananGorevSayisi(gununGorevleri),
    bekleyenGorevSayisi: bekleyenGorevSayisi(gununGorevleri),
    toplamDakika: toplamDakika(gununGorevleri),
    tamamlananDakika: tamamlananDakika(gununGorevleri),
    kalanDakika: bekleyenDakika(gununGorevleri),
    tamamlanmaYuzdesi: haftaTamamlanmaYuzdesiHesapla(gununGorevleri),
    ilkBesGorev: gununGorevleri.slice(0, 5),
  };
}

export interface DersIlerlemesi {
  subjectKey: string;
  tamamlananDakika: number;
  toplamDakika: number;
  yuzde: number;
}

/**
 * Ders bazlı (subject_key) ilerleme kırılımı. NOT: `study_tasks.subject_key` bugün
 * itibarıyla HER ZAMAN `null` (bkz. programPersistence.ts'teki bilinen sınırlama —
 * `HaftalikGorev` henüz yapısal konu bilgisi taşımıyor). Bu fonksiyon `subject_key`'i
 * OLAN görevleri gruplar; bugün için bu her zaman BOŞ DİZİ döner — UI bunu "veri henüz
 * yok" olarak göstermeli (uydurma bir kırılım göstermek yerine). weeklyProgram.ts ileride
 * yapısal konu bilgisi taşımaya başlarsa bu fonksiyon HİÇBİR değişiklik gerektirmeden
 * otomatik doğru sonuç üretecek.
 */
export function dersBazliIlerleme(tasks: StudyTaskRow[]): DersIlerlemesi[] {
  const gruplar = new Map<string, StudyTaskRow[]>();
  for (const t of tasks) {
    if (!t.subject_key) continue;
    const liste = gruplar.get(t.subject_key) ?? [];
    liste.push(t);
    gruplar.set(t.subject_key, liste);
  }
  return [...gruplar.entries()].map(([subjectKey, gorevler]) => ({
    subjectKey,
    tamamlananDakika: tamamlananDakika(gorevler),
    toplamDakika: toplamDakika(gorevler),
    yuzde: haftaTamamlanmaYuzdesiHesapla(gorevler),
  }));
}

export interface YaklasanDeneme {
  dayId: string;
  tarih: string;
  gunAdi: string;
  /** Bugünden bu deneme gününe kalan gün sayısı (bugünse 0). */
  gunKaldi: number;
}

/** Bugün dahil, bu haftanın (dbProgram.days) kalan "deneme" günleri — yoksa boş dizi
 * (çağıran taraf kartı bu durumda hiç göstermemeli). Geçmiş deneme günleri (bugünden
 * önceki tarih) hariç tutulur. */
export function yaklasanDenemeGunleri(days: StudyDayRow[], bugun: Date): YaklasanDeneme[] {
  const bugunIso = isoTarihEkle(bugun, 0);
  return days
    .filter((d) => d.gun_turu === "deneme" && d.tarih >= bugunIso)
    .map((d) => ({
      dayId: d.id,
      tarih: d.tarih,
      gunAdi: gunAdiVeHaftaSonu(d.tarih).gun,
      gunKaldi: isoTarihFarki(bugunIso, d.tarih),
    }));
}

export interface HaftaGunTuruOzeti {
  calismaGunSayisi: number;
  denemeGunSayisi: number;
  tekrarGunSayisi: number;
  /** `study_days.gun_turu` şu an "dinlenme" değerini TAŞIMIYOR (bkz. StudyDayTuruDb) —
   * bu alan bilerek hep 0 döner, UI sadece >0 olduğunda gösterir. İleride tür eklenirse
   * bu fonksiyon hiçbir değişiklik gerektirmeden otomatik doğru sonuç üretecek. */
  dinlenmeGunSayisi: number;
  /** Günlerin `butce_dakika` toplamı — o haftanın HEDEFLENEN kapasitesi (gerçek/tamamlanan
   * değil, bkz. `haftalikIlerleme` zaten `study_tasks.dakika` üzerinden gerçek toplamı veriyor). */
  planlananDakika: number;
}

/** FAZ 8.0 — "Bu Hafta Özeti" kartı için `study_days`'i tür bazında sayar. Yeni bir
 * algoritma DEĞİL — sadece mevcut `gun_turu`/`butce_dakika` alanlarının grup/toplamı. */
export function haftaGunTuruOzeti(days: StudyDayRow[]): HaftaGunTuruOzeti {
  return {
    calismaGunSayisi: days.filter((d) => d.gun_turu === "calisma").length,
    denemeGunSayisi: days.filter((d) => d.gun_turu === "deneme").length,
    tekrarGunSayisi: days.filter((d) => d.gun_turu === "tekrar").length,
    dinlenmeGunSayisi: 0,
    planlananDakika: days.reduce((sum, d) => sum + d.butce_dakika, 0),
  };
}

/** İki ISO tarih (YYYY-MM-DD) arasındaki gün farkı, salt tarih parçalarından — UTC
 * saat kaymasından etkilenmez (bkz. isoTarihEkle'deki aynı prensip). */
export function isoTarihFarki(baslangicIso: string, bitisIso: string): number {
  const [by, bm, bd] = baslangicIso.split("-").map(Number);
  const [ey, em, ed] = bitisIso.split("-").map(Number);
  const baslangic = Date.UTC(by, bm - 1, bd);
  const bitis = Date.UTC(ey, em - 1, ed);
  return Math.round((bitis - baslangic) / 86400000);
}
