import type { TrackKey } from "@/types/track";

/**
 * TYT'nin 4 dersini ve AYT'nin girilen ham ders netlerini, `calculatePlacementScore`'un
 * beklediği tek net haritasında birleştirir. Net girişi artık her track'te
 * (ea/sözel dahil) puan formülünün beklediği ham ders anahtarlarıyla yapıldığı
 * için (bkz. constants/tracks.ts AYT_ENTRY_SUBJECTS) burada başka bir dönüşüm
 * gerekmez.
 */
export function combineTrackNetler(
  _trackKey: TrackKey,
  tytNetler: Record<string, number>,
  aytNetler: Record<string, number>
): Record<string, number> {
  return { ...tytNetler, ...aytNetler };
}

/**
 * Ham ders netlerinden (edebiyat, tarih1, cografya1, ...), çalışma planının
 * konu bazlı önceliklendirmesinde kullanılan ESKİ birleşik test anahtarlarına
 * (edebiyat_sosyal1, sosyal2 — `TRACKS[track].subjects`) toplam net üretir.
 * Puan hesaplama bunu KULLANMAZ (bkz. combineTrackNetler) — bu sadece konu
 * takibi/öncelik listesi hâlâ birleşik test bazında çalıştığı için var; sınav
 * kağıdı fiziksel olarak öyle bölündüğünden bu gruplama korunuyor.
 */
export function deriveLegacyAytNet(trackKey: TrackKey, entryNetler: Record<string, number>): Record<string, number> {
  const n = (v: number | undefined) => v ?? 0;
  if (trackKey === "ea") {
    return {
      mat_ayt: n(entryNetler.mat_ayt),
      edebiyat_sosyal1: n(entryNetler.edebiyat) + n(entryNetler.tarih1) + n(entryNetler.cografya1),
    };
  }
  if (trackKey === "sozel") {
    return {
      edebiyat_sosyal1: n(entryNetler.edebiyat) + n(entryNetler.tarih1) + n(entryNetler.cografya1),
      sosyal2: n(entryNetler.tarih2) + n(entryNetler.cografya2) + n(entryNetler.felsefe) + n(entryNetler.din),
    };
  }
  return { ...entryNetler };
}

export const TRACK_TO_PUAN_TURU: Record<TrackKey, "SAY" | "EA" | "SOZ" | "DIL"> = {
  sayisal: "SAY",
  ea: "EA",
  sozel: "SOZ",
  dil: "DIL",
};
