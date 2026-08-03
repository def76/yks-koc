import { gunAdiVeHaftaSonu, isoTarihEkle } from "@/utils/programPersistence";
import type { ManuelGorevTuru } from "@/utils/programEditor";

/**
 * FAZ 6.3 — "Kendi Programımı Oluştur" modu: sıfırdan haftalık taslak kurma. Tamamen saf,
 * React/Supabase bağımlılığı yok. `weeklyProgram.ts`/`programReplanner.ts`'e HİÇ dokunmuyor —
 * bu bir ÜRETİM algoritması değil, kullanıcının elle girdiği görevleri bir haftaya
 * yerleştiren basit bir veri yapısı. Konu veritabanına bağlı olmak ZORUNLU DEĞİL (bkz. FAZ 6.3
 * kural 2) — `label` her zaman serbest metin olarak girilir, ama kullanıcı isterse bir
 * ders+konu seçip `section`/`subjectKey`/`topic`'i de doldurabilir (FAZ 6.1'deki "Görev ekle"
 * formundaki ders/konu seçiciyle AYNI mantık — ProgramStep.tsx'teki `konuSecildi`'ye bkz.).
 */

export interface ManuelTaslakGorev {
  label: string;
  dakika: number;
  tur: ManuelGorevTuru;
  section?: "TYT" | "AYT" | null;
  subjectKey?: string | null;
  topic?: string | null;
}

export interface ManuelTaslakGun {
  gunAdi: string;
  haftaSonu: boolean;
  gorevler: ManuelTaslakGorev[];
}

/** Bugünden başlayan boş bir haftalık taslak (7 gün, hiç görevsiz) — "Boş haftayla başlasın" (kural 6). */
export function bosHaftaOlustur(baslangicTarihi: Date): ManuelTaslakGun[] {
  return Array.from({ length: 7 }, (_, i) => {
    const { gun, haftaSonu } = gunAdiVeHaftaSonu(isoTarihEkle(baslangicTarihi, i));
    return { gunAdi: gun, haftaSonu, gorevler: [] };
  });
}

export function taslakGununToplamDakikasi(gun: ManuelTaslakGun): number {
  return gun.gorevler.reduce((sum, g) => sum + g.dakika, 0);
}

export function manuelProgramToplamDakikasi(gunler: ManuelTaslakGun[]): number {
  return gunler.reduce((sum, g) => sum + taslakGununToplamDakikasi(g), 0);
}

/** Hiçbir güne hiç görev eklenmemişse true — "Program Kaydet" öncesi bilgilendirme için. */
export function manuelProgramBosMu(gunler: ManuelTaslakGun[]): boolean {
  return gunler.every((g) => g.gorevler.length === 0);
}
