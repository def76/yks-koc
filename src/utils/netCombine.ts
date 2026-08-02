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

export const TRACK_TO_PUAN_TURU: Record<TrackKey, "SAY" | "EA" | "SOZ" | "DIL"> = {
  sayisal: "SAY",
  ea: "EA",
  sozel: "SOZ",
  dil: "DIL",
};
