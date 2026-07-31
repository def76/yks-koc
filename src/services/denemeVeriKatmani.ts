import { denemeSonuclariService } from "@/services/denemeSonuclariService";
import type { DenemeSonucRow } from "@/supabase/types";

/**
 * Deneme verisine erişimin TEK ortak katmanı — hem Deneme Analizcim (bkz.
 * useDenemeAnalizi.ts) hem de ileride Koç Programı bu üç fonksiyon
 * dışında doğrudan denemeSonuclariService.list() çağırmamalı. Yazma
 * işlemleri (add/remove/setKonuYanlislari) bu katmanın kapsamı dışında —
 * burası sadece okuma tarafını tekilleştirir.
 */
export async function getDenemeGecmisi(userId: string): Promise<DenemeSonucRow[]> {
  return denemeSonuclariService.list(userId);
}

/** Geçmiş zaten entered_on'a göre azalan sıralı geldiği için ilk N kayıt en yeni N denemedir. */
export async function getSonNDeneme(userId: string, n: number): Promise<DenemeSonucRow[]> {
  const rows = await getDenemeGecmisi(userId);
  return rows.slice(0, Math.max(0, n));
}

/** Son N denemedeki konu_yanlislari'nı ders+konu bazında toplayıp frekans tablosu üretir. */
export async function getKonuYanlisFrekansi(userId: string, sonNDeneme: number): Promise<Record<string, Record<string, number>>> {
  const rows = await getSonNDeneme(userId, sonNDeneme);
  const frekans: Record<string, Record<string, number>> = {};
  for (const r of rows) {
    if (!r.konu_yanlislari) continue;
    for (const [ders, konular] of Object.entries(r.konu_yanlislari)) {
      const dersFrekansi = frekans[ders] ?? (frekans[ders] = {});
      for (const [konu, sayi] of Object.entries(konular)) {
        dersFrekansi[konu] = (dersFrekansi[konu] ?? 0) + sayi;
      }
    }
  }
  return frekans;
}
