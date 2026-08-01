import { temelNormallestir } from "./normalize.ts";
import { SHORTS_DESENLERI, TANITIM_DESENLERI, TEKRAR_DESENLERI, SORU_COZUMU_DESENLERI } from "../config.ts";
import type { VideoTipi } from "../types.ts";

/**
 * Video başlığını türüne göre sınıflandırır. Sıralı kurallar (ilk eşleşen
 * kazanır), tümü config.ts'deki dizilerde tanımlı:
 *   1. shorts        2. tanitim        3. tekrar        4. soru-cozumu
 * Hiçbiri eşleşmezse varsayılan: konu-anlatimi.
 */
export function classifyVideoTitle(baslik: string): VideoTipi {
  const ham = temelNormallestir(baslik);

  if (SHORTS_DESENLERI.some((d) => d.test(ham))) return "shorts";
  if (TANITIM_DESENLERI.some((d) => d.test(ham))) return "tanitim";
  if (TEKRAR_DESENLERI.some((d) => d.test(ham))) return "tekrar";
  if (SORU_COZUMU_DESENLERI.some((d) => d.test(ham))) return "soru-cozumu";

  return "konu-anlatimi";
}
