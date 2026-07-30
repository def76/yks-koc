// ÖSYM'nin resmi 2026-YKS "Sınav Puanlarının Yığınsal Dağılımı" ve
// "Yerleştirme Puanlarının Yığınsal Dağılımı" tablolarından (kullanıcının
// paylaştığı belge görüntüleri) birebir aktarılmış veri. Her JSON tek
// sefer, modül yüklenirken import edilir (aşağıdaki DAGILIM sabiti).
import tyt from "./dagilim/tyt.json";
import say from "./dagilim/say.json";
import ea from "./dagilim/ea.json";
import soz from "./dagilim/soz.json";
import dil from "./dagilim/dil.json";
import type { DagilimNoktasi, PuanDagilimVerisi, PuanTuruTam } from "./types";

export const DAGILIM: Record<PuanTuruTam, PuanDagilimVerisi> = { TYT: tyt, SAY: say, EA: ea, SOZ: soz, DIL: dil };

/**
 * Bir hedef puanı çevreleyen iki noktayı binary search ile bulup (O(log n))
 * aralarında linear interpolation uygular — asla en yakın satır alınmaz.
 * dagilim, puana göre AZALAN sırada olmalı (ilk eleman en yüksek puan).
 */
export function binarySearchInterpolatedAday(hedefPuan: number, dagilim: DagilimNoktasi[]): number {
  const n = dagilim.length;
  if (hedefPuan >= dagilim[0].puan) return dagilim[0].aday;
  if (hedefPuan <= dagilim[n - 1].puan) return dagilim[n - 1].aday;

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (dagilim[mid].puan >= hedefPuan) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const ust = dagilim[lo];
  const alt = dagilim[hi];
  const oran = ust.puan === alt.puan ? 0 : (ust.puan - hedefPuan) / (ust.puan - alt.puan);
  return ust.aday + oran * (alt.aday - ust.aday);
}
