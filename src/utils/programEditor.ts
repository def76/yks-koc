import type { StudyDurumDb, StudyTaskRow } from "@/supabase/types";

/**
 * FAZ 6.1 — Programı Manuel Düzenleme: saf hesaplama katmanı. React/Supabase
 * bağımlılığı yok. `weeklyProgram.ts`/`programReplanner.ts`'e HİÇ dokunmuyor — bunlar
 * programı ÜRETİYOR, bu dosya sadece zaten var olan (kaydedilmiş) `study_tasks`
 * satırlarını manuel düzenlerken gereken sıra/bütçe hesaplarını yapıyor.
 */

export const MANUEL_GOREV_TURLERI = ["calisma", "deneme", "tekrar"] as const;
export type ManuelGorevTuru = (typeof MANUEL_GOREV_TURLERI)[number];

/** Tamamlanan bir görev başka güne taşınamaz (bkz. FAZ 6.1 kural 1). */
export function gorevTasinabilirMi(durum: StudyDurumDb): boolean {
  return durum !== "tamamlandi";
}

/** Bir güne yeni görev eklenirken/bir görev o güne taşınırken alacağı `sira` değeri. */
export function sonrakiSiraDegeri(gununGorevleri: StudyTaskRow[]): number {
  if (gununGorevleri.length === 0) return 0;
  return Math.max(...gununGorevleri.map((t) => t.sira)) + 1;
}

export interface SiraGuncelleme {
  id: string;
  sira: number;
}

/**
 * Bir günün (taşıma/silme sonrası) görev listesini `sira`ya göre 0'dan başlayarak
 * BOŞLUKSUZ yeniden numaralandırır. Sadece GERÇEKTEN değişen satırları döner —
 * gereksiz DB yazması olmasın diye. Saf: aynı girdi → aynı çıktı.
 */
export function siraNumaralariniYenidenHesapla(gununGorevleri: StudyTaskRow[]): SiraGuncelleme[] {
  const sirali = [...gununGorevleri].sort((a, b) => a.sira - b.sira);
  const guncellemeler: SiraGuncelleme[] = [];
  sirali.forEach((t, i) => {
    if (t.sira !== i) guncellemeler.push({ id: t.id, sira: i });
  });
  return guncellemeler;
}

/** Manuel görev ekleme formunun basit doğrulaması — boş başlık veya 0/negatif süre reddedilir. */
export function manuelGorevGecerliMi(input: { label: string; dakika: number }): boolean {
  return input.label.trim().length > 0 && input.dakika > 0;
}

/** Gün bütçesi aşım toleransı — %25 (FAZ 6.1 kural 5). */
export const GUN_BUTCE_ASIM_TOLERANSI = 0.25;

export const GUN_BUTCE_UYARI_MESAJI = "⚠️ Bugün hedef sürenin üzerinde.";

/**
 * Bir günün toplam (canlı hesaplanan) görev süresi, o günün bütçesini (`study_days.butce_dakika`
 * — weeklyProgram.ts'in belirlediği hedef kapasite, manuel düzenlemeler bu alanı DEĞİŞTİRMEZ,
 * bkz. studyProgramService.ts'teki not) %25'ten fazla aşıyorsa uyarı metni döner, aksi halde `null`.
 */
export function gunButceUyarisi(toplamDakika: number, butceDakika: number): string | null {
  if (butceDakika <= 0) return null;
  return toplamDakika > butceDakika * (1 + GUN_BUTCE_ASIM_TOLERANSI) ? GUN_BUTCE_UYARI_MESAJI : null;
}

export const GOREV_TURU_ETIKETI: Record<ManuelGorevTuru, string> = {
  calisma: "Çalışma",
  deneme: "Deneme",
  tekrar: "Tekrar",
};

/** Bir string değerin manuel görev türü seçeneklerinden biri olup olmadığını doğrular. */
export function manuelGorevTuruGecerliMi(tur: string): tur is ManuelGorevTuru {
  return (MANUEL_GOREV_TURLERI as readonly string[]).includes(tur);
}
