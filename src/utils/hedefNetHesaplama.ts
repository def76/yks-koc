import { TYT_NET_KATSAYI, TYT_SABIT, PUAN_TURU_FORMUL } from "@/services/puanHesaplama/netPuanFormulleri";
import type { PuanTuru } from "@/services/puanHesaplama/types";

export interface HedefNetGirdi {
  key: string;
  section: "TYT" | "AYT";
  mevcutNet: number;
  total: number;
}

/** Bir dersin 1 netlik artışının bu puan türündeki GERÇEK (yaklaşık değil) puan katkısı. */
function gercekMarjinalKatki(section: "TYT" | "AYT", key: string, puanTuru: PuanTuru): number {
  const { tytAgirlik, aytKatsayilar } = PUAN_TURU_FORMUL[puanTuru];
  if (section === "TYT") return tytAgirlik * (TYT_NET_KATSAYI[key] ?? 0);
  return aytKatsayilar[key] ?? 0;
}

function round25(n: number): number {
  return Math.round(n * 4) / 4;
}

/**
 * Hedef bir yerleştirme/sınav puanına ulaşmak için gereken netleri, kullanıcının
 * MEVCUT net dağılımını (oranlarını) koruyarak geriye doğru hesaplar: tüm
 * netler aynı `k` katsayısıyla ölçeklenir (calculatePlacementScore netler
 * üzerinde lineer olduğu için bu tek bir çarpanla tam olarak çözülebilir).
 * Bir ders soru-sayısı tavanına dayanırsa orada sabitlenir ve kalan puan
 * farkı, tavana dayanmamış derslere yeniden dağıtılır (basit "water filling").
 */
export function computeHedefNetler(
  subjects: HedefNetGirdi[],
  puanTuru: PuanTuru,
  hedefHamPuan: number
): { hedefNetler: Record<string, number>; netArtisToplami: number } {
  const { tytAgirlik, sabit } = PUAN_TURU_FORMUL[puanTuru];
  const puanAt0 = tytAgirlik * TYT_SABIT + sabit;

  const katsayilar = new Map(subjects.map((s) => [s.key, gercekMarjinalKatki(s.section, s.key, puanTuru)]));
  let hedefKalan = hedefHamPuan - puanAt0;

  const hedefNetler: Record<string, number> = {};
  let serbest = subjects.filter((s) => s.mevcutNet > 0 && (katsayilar.get(s.key) ?? 0) > 0);

  for (let iter = 0; iter <= subjects.length; iter++) {
    if (serbest.length === 0) break;
    const serbestToplamKatki = serbest.reduce((t, s) => t + s.mevcutNet * (katsayilar.get(s.key) ?? 0), 0);
    if (serbestToplamKatki <= 0) break;

    const k = Math.max(0, hedefKalan / serbestToplamKatki);
    const asanlar = serbest.filter((s) => s.mevcutNet * k > s.total);

    if (asanlar.length === 0) {
      for (const s of serbest) hedefNetler[s.key] = round25(s.mevcutNet * k);
      break;
    }

    for (const s of asanlar) {
      hedefNetler[s.key] = s.total;
      hedefKalan -= s.total * (katsayilar.get(s.key) ?? 0);
    }
    const asanKeys = new Set(asanlar.map((s) => s.key));
    serbest = serbest.filter((s) => !asanKeys.has(s.key));
  }

  for (const s of subjects) {
    if (hedefNetler[s.key] === undefined) hedefNetler[s.key] = round25(s.mevcutNet);
  }

  const netArtisToplami = subjects.reduce((t, s) => t + Math.max(0, hedefNetler[s.key] - s.mevcutNet), 0);
  return { hedefNetler, netArtisToplami };
}
