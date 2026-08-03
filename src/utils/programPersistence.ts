import type { HaftalikGun } from "@/utils/weeklyProgram";
import type { StudyDayRow, StudyDurumDb, StudyProgramRow, StudyTaskRow } from "@/supabase/types";

/**
 * FAZ 4.1 — Program Hafızası: saf mapper katmanı.
 *
 * `weeklyProgram.ts`'in ÇIKTISINI (`HaftalikGun[]`) `study_days`/`study_tasks`
 * insert payload'larına çevirir. `weeklyProgram.ts`'e HİÇ dokunmuyor, sadece
 * onun zaten export ettiği `HaftalikGun`/`HaftalikGorev` tiplerini okuyor.
 *
 * İki aşamalı olmasının nedeni (tek fonksiyon değil): `study_tasks.day_id`,
 * ilgili `study_days` satırı VERİTABANINA yazılıp gerçek `id`'sini (uuid,
 * `gen_random_uuid()` ile DB tarafında üretiliyor) aldıktan SONRA bilinebilir.
 * Bu yüzden gün payload'ları önce üretilir, servis katmanı bunları insert
 * edip dönen satırları alır, görev payload'ları O satırlarla (gerçek id'lerle)
 * ikinci adımda üretilir. Bu ayrım aynı zamanda fonksiyonları SAF tutar —
 * id üretimi için `crypto.randomUUID()` gibi rastgele/yan etkili bir
 * çağrıya hiç ihtiyaç duyulmaz.
 *
 * NOT (bilinen, kasıtlı sınırlama): `HaftalikGorev` şu an sadece `label` ve
 * `dakika` taşıyor — hangi (section, subjectKey, topic) üçlüsüne ait olduğu
 * yapısal olarak yok (bkz. weeklyProgram.ts, FAZ 2'de `tur` kaldırıldı).
 * Bu yüzden `study_tasks.section/subject_key/topic` şimdilik `null` yazılır.
 * `label` metnini parse ederek bu bilgiyi geri çıkarmak KIRILGAN bir
 * yaklaşım olacağından bilerek yapılmadı — yapısal konu bilgisi gerekiyorsa
 * bu, `weeklyProgram.ts`'in kendisine (ayrı, açık bir FAZ'da) eklenmeli.
 */

export interface StudyDayInsertPayload {
  program_id: string;
  tarih: string;
  gun_turu: HaftalikGun["tur"];
  butce_dakika: number;
  durum: StudyDurumDb;
}

export interface StudyTaskInsertPayload {
  day_id: string;
  sira: number;
  label: string;
  dakika: number;
  section: null;
  subject_key: null;
  topic: null;
  durum: StudyDurumDb;
}

const BASLANGIC_DURUMU: StudyDurumDb = "bekliyor";

/**
 * `baslangicTarihi`'nden `gunSayisi` gün sonrasının ISO tarihini ("YYYY-MM-DD") döner.
 * Saf: aynı girdi -> aynı çıktı. BİLEREK `toISOString()` KULLANMIYOR — o UTC'ye çevirir
 * ve UTC+3 gibi dilimlerde gece yarısına yakın tarihlerde bir gün KAYMASINA yol açar
 * (ör. yerel "2026-08-03 00:00" -> UTC'de "2026-08-02 21:00" -> yanlışlıkla "2026-08-02").
 * Bunun yerine tamamen YEREL tarih bileşenleriyle (getFullYear/getMonth/getDate) çalışır.
 */
function isoTarihEkle(baslangicTarihi: Date, gunSayisi: number): string {
  const sonuc = new Date(baslangicTarihi.getFullYear(), baslangicTarihi.getMonth(), baslangicTarihi.getDate() + gunSayisi);
  const yil = sonuc.getFullYear();
  const ay = String(sonuc.getMonth() + 1).padStart(2, "0");
  const gun = String(sonuc.getDate()).padStart(2, "0");
  return `${yil}-${ay}-${gun}`;
}

/**
 * `buildWeeklyProgram`/`buildMonthlyProgram`'ın ürettiği `HaftalikGun[]`'ü
 * `study_days` insert payload dizisine çevirir. Diziler arasındaki SIRA
 * korunur (`gunler[i]` ↔ dönen dizinin `i`. elemanı) — ikinci aşamadaki
 * `gorevPayloadlariUret`'in gün eşlemesi bu sıraya dayanır.
 */
export function gunPayloadlariUret(programId: string, gunler: HaftalikGun[], baslangicTarihi: Date): StudyDayInsertPayload[] {
  return gunler.map((gun, i) => ({
    program_id: programId,
    tarih: isoTarihEkle(baslangicTarihi, i),
    gun_turu: gun.tur,
    butce_dakika: gun.butceDakika,
    durum: BASLANGIC_DURUMU,
  }));
}

/**
 * `gunPayloadlariUret` ile aynı `gunler` dizisini ve KARŞILIK GELEN
 * (veritabanına yazılıp gerçek `id`'leriyle dönen, aynı sırada) `study_days`
 * satırlarını alıp `study_tasks` insert payload dizisini üretir.
 *
 * `gunler.length !== gunSatirlari.length` ise sıra eşlemesi güvenilmez
 * demektir — sessizce yanlış eşleştirme yapmak yerine hata fırlatılır.
 */
export function gorevPayloadlariUret(
  gunler: HaftalikGun[],
  gunSatirlari: Pick<StudyDayRow, "id">[]
): StudyTaskInsertPayload[] {
  if (gunler.length !== gunSatirlari.length) {
    throw new Error(
      `programPersistence.gorevPayloadlariUret: gunler (${gunler.length}) ve gunSatirlari (${gunSatirlari.length}) uzunlukları eşleşmiyor.`
    );
  }

  const gorevler: StudyTaskInsertPayload[] = [];
  gunler.forEach((gun, gunIndex) => {
    const dayId = gunSatirlari[gunIndex].id;
    gun.gorevler.forEach((gorev, sira) => {
      gorevler.push({
        day_id: dayId,
        sira,
        label: gorev.label,
        dakika: gorev.dakika,
        section: null,
        subject_key: null,
        topic: null,
        durum: BASLANGIC_DURUMU,
      });
    });
  });
  return gorevler;
}

/** `study_programs` insert payload'ını üretir — saf, DB'ye dokunmaz. */
export interface StudyProgramInsertInput {
  userId: string;
  track: StudyProgramRow["track"];
  dailyHours: number;
  examDate: string;
  kaynakGirdi: Record<string, unknown> | null;
}

export function programPayloadUret(girdi: StudyProgramInsertInput) {
  return {
    user_id: girdi.userId,
    track: girdi.track,
    daily_hours: girdi.dailyHours,
    exam_date: girdi.examDate,
    durum: "aktif" as const,
    kaynak_girdi: girdi.kaynakGirdi,
  };
}

/** JS `Date.getDay()` (0=Pazar...6=Cumartesi) sırasıyla Türkçe gün adları. */
const GUN_ADLARI_TR: readonly string[] = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

/** "YYYY-MM-DD" bir ISO tarihi, saat dilimi kaymasına açık olmayan (yerel bileşenlerle
 * kurulan) bir `Date`'e çevirir — `new Date("YYYY-MM-DD")` bunu UTC yorumlar, burada
 * BİLEREK kullanılmıyor (bkz. isoTarihEkle'deki aynı gerekçe). */
function gunAdiVeHaftaSonu(tarihIso: string): { gun: string; haftaSonu: boolean } {
  const [yil, ay, gun] = tarihIso.split("-").map(Number);
  const gunIndex = new Date(yil, ay - 1, gun).getDay();
  return { gun: GUN_ADLARI_TR[gunIndex], haftaSonu: gunIndex === 0 || gunIndex === 6 };
}

/**
 * FAZ 4.2 — TERS yön: `study_days`/`study_tasks`'tan (getActiveProgram'ın döndürdüğü
 * gibi) `HaftalikGun[]` üretir — ProgramStep.tsx'in var olan render kodunu (haftalık
 * görünüm), veri kaynağı canlı hesaplama (`buildWeeklyProgram`) yerine DB'den yüklenmiş
 * bir program olsa bile DEĞİŞTİRMEDEN yeniden kullanabilmek için. Saf: aynı `days`/`tasks`
 * için her zaman aynı sonucu üretir.
 */
export function studyGunleriHaftalikGunlereCevir(days: StudyDayRow[], tasks: StudyTaskRow[]): HaftalikGun[] {
  const gorevlerByDay = new Map<string, StudyTaskRow[]>();
  for (const t of tasks) {
    const liste = gorevlerByDay.get(t.day_id) ?? [];
    liste.push(t);
    gorevlerByDay.set(t.day_id, liste);
  }

  return days.map((d): HaftalikGun => {
    const { gun, haftaSonu } = gunAdiVeHaftaSonu(d.tarih);
    const gorevSatirlari = [...(gorevlerByDay.get(d.id) ?? [])].sort((a, b) => a.sira - b.sira);
    const gorevler = gorevSatirlari.map((g) => ({ label: g.label, dakika: g.dakika }));
    const toplamDakika = gorevler.reduce((sum, g) => sum + g.dakika, 0);
    return {
      gun,
      tur: d.gun_turu,
      haftaSonu,
      gorevler,
      toplamDakika,
      butceDakika: d.butce_dakika,
      asimVarMi: toplamDakika > d.butce_dakika,
    };
  });
}
