import { buildWeeklyProgram, type HaftalikGorev, type HaftalikGunTuru } from "@/utils/weeklyProgram";
import { isoTarihEkle } from "@/utils/programPersistence";
import type { StudyDayRow, StudyTaskRow } from "@/supabase/types";

/**
 * FAZ 4.4 — Akıllı Yeniden Planlama: TAMAMEN SAF hesaplama katmanı.
 *
 * Bu dosya İKİNCİ bir planlama algoritması DEĞİL — `weeklyProgram.ts`'teki TEK plan
 * üreticisini (`buildWeeklyProgram`) FARKLI bir `dailyHours` ile yeniden çağırıp,
 * sonucundan sadece "gelecekteki uygun günler"i seçer. `weeklyProgram.ts`'e hiç
 * dokunulmuyor, yeni bir görev seçme/konu sıralama/rotasyon/bütçe sistemi YOK.
 *
 * DB'ye dokunmaz, Supabase import etmez, React kullanmaz — sadece `StudyDayRow`/
 * `StudyTaskRow` TİPLERİNİ (yapısal, runtime bağımlılığı olmayan) okur.
 */

/** `days` (tarihe göre artan sıralı, `study_programs`/`createProgram`'ın kurduğu
 * pozisyonel sıra) içinde `bugun`e karşılık gelen index — bulunamazsa -1. */
export function bugununIndexiniBul(days: StudyDayRow[], bugun: Date): number {
  const bugunIso = isoTarihEkle(bugun, 0);
  return days.findIndex((d) => d.tarih === bugunIso);
}

/**
 * "Gelecekteki uygun günler": `bugunIndex`'ten SONRA gelen (bugünün kendisi hariç),
 * hâlâ `durum === 'bekliyor'` olan VE içinde tek bir `tamamlandi` görev bile
 * OLMAYAN günler. Kullanıcı bir gelecek günün görevini önden işaretlemişse
 * (checkbox her günde aktif) o gün bu listeye GİRMEZ — tamamı korunur.
 */
export function gelecekUygunGunleriBelirle(days: StudyDayRow[], tasks: StudyTaskRow[], bugunIndex: number): StudyDayRow[] {
  if (bugunIndex < 0) return [];

  const gorevlerByDay = new Map<string, StudyTaskRow[]>();
  for (const t of tasks) {
    const liste = gorevlerByDay.get(t.day_id) ?? [];
    liste.push(t);
    gorevlerByDay.set(t.day_id, liste);
  }

  return days.filter((d, i) => {
    if (i <= bugunIndex) return false;
    if (d.durum !== "bekliyor") return false;
    const gunGorevleri = gorevlerByDay.get(d.id) ?? [];
    return gunGorevleri.every((g) => g.durum !== "tamamlandi");
  });
}

/**
 * Bugünün kaybolan bütçesini haftanın KALAN "calisma" günlerine ORANTILI yayan yeni
 * `dailyHours` değeri. Yarına kopyalama YOK — `buildWeekDays` günlük bütçeyi tek bir
 * `dailyHours` sayısından türettiği için (bkz. weeklyProgram.ts `butceFor`), aynı
 * toplam haftalık bütçeyi bugün HARİÇ daha az güne bölmek, weeklyProgram.ts'e hiç
 * dokunmadan "orantılı yeniden dağıtım" etkisini verir.
 *
 * Bugün zaten "calisma" türünde değilse (deneme/tekrar günü kaçırılmışsa) ya da
 * dağıtılacak calisma günü kalmamışsa, DEĞİŞİKLİK YAPILMAZ (mevcut dailyHours aynen döner).
 */
export function yeniDailyHoursHesapla(days: StudyDayRow[], bugunIndex: number, mevcutDailyHours: number): number {
  if (bugunIndex < 0) return mevcutDailyHours;

  const bugunDahilKalanlar = days.filter((d, i) => i >= bugunIndex && d.durum === "bekliyor");
  const bugunHaricKalanlar = days.filter((d, i) => i > bugunIndex && d.durum === "bekliyor");

  const eskiCalismaGunSayisi = bugunDahilKalanlar.filter((d) => d.gun_turu === "calisma").length;
  const yeniCalismaGunSayisi = bugunHaricKalanlar.filter((d) => d.gun_turu === "calisma").length;

  if (yeniCalismaGunSayisi === 0 || eskiCalismaGunSayisi === yeniCalismaGunSayisi) return mevcutDailyHours;

  return (eskiCalismaGunSayisi * mevcutDailyHours) / yeniCalismaGunSayisi;
}

/** Bir günün yeniden yazılacak (DB'ye gönderilecek) hâli — `studyProgramService.replaceDayTasks`'a doğrudan verilir. */
export interface GunYenidenYazPlani {
  dayId: string;
  gunTuru: HaftalikGunTuru;
  butceDakika: number;
  gorevler: HaftalikGorev[];
}

/**
 * Ana orkestrasyon (yine SAF — DB'ye yazmaz, sadece NE yazılacağını hesaplar):
 * 1) bugünü bul, 2) gelecekteki uygun günleri belirle, 3) yeni dailyHours'u hesapla,
 * 4) `buildWeeklyProgram`'ı (DEĞİŞMEMİŞ, TEK plan üreticisi) bu yeni dailyHours'la
 *    yeniden çalıştır, 5) sonucundan SADECE uygun günlerin karşılığını seç.
 *
 * `days`/`freshWeek` arasındaki eşleme POZİSYONELDİR (index'e göre) — tıpkı
 * `createProgram`'ın `gunPayloadlariUret` ile kurduğu sırayla aynı varsayım
 * (bkz. programPersistence.ts). Uygun gün bulunamazsa (ör. bugün bu programın
 * tarih aralığında değil, ya da yeniden planlanacak bir şey yok) boş dizi döner.
 */
export function yenidenPlanlamaHesapla(
  plan: Parameters<typeof buildWeeklyProgram>[0],
  weeklyDenemeSayisi: number,
  mevcutDailyHours: number,
  okulaGidiyor: boolean,
  yanlisGorevleri: HaftalikGorev[],
  days: StudyDayRow[],
  tasks: StudyTaskRow[],
  bugun: Date
): GunYenidenYazPlani[] {
  const bugunIndex = bugununIndexiniBul(days, bugun);
  if (bugunIndex < 0) return [];

  const uygunGunler = gelecekUygunGunleriBelirle(days, tasks, bugunIndex);
  if (uygunGunler.length === 0) return [];

  const yeniDailyHours = yeniDailyHoursHesapla(days, bugunIndex, mevcutDailyHours);
  const freshWeek = buildWeeklyProgram(plan, weeklyDenemeSayisi, yeniDailyHours, okulaGidiyor, yanlisGorevleri);

  const uygunGunIdSeti = new Set(uygunGunler.map((d) => d.id));
  const sonuc: GunYenidenYazPlani[] = [];
  days.forEach((d, i) => {
    if (!uygunGunIdSeti.has(d.id)) return;
    const yeniGun = freshWeek[i];
    if (!yeniGun) return;
    sonuc.push({ dayId: d.id, gunTuru: yeniGun.tur, butceDakika: yeniGun.butceDakika, gorevler: yeniGun.gorevler });
  });
  return sonuc;
}
