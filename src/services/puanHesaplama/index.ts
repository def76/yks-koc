import { TYT_NET_KATSAYI, TYT_SABIT, PUAN_TURU_FORMUL, PUAN_TURU_DERSLER } from "./netPuanFormulleri";
import { DAGILIM, binarySearchInterpolatedAday } from "./dagilimTablosu";
import type { PuanSonucu, PuanTuruTam } from "./types";

export type { PuanSonucu, PuanTuru, PuanTuruTam, DagilimNoktasi } from "./types";
export { PUAN_TURU_DERSLER, PUAN_TURU_FORMUL } from "./netPuanFormulleri";
export { DAGILIM } from "./dagilimTablosu";

/** doğru − yanlış/4. Not: sonuç kasıtlı olarak 0'a sabitlenmez — gerçekte
 * yanlış sayısı doğru sayısını telafi edemeyecek kadar fazlaysa net negatif
 * olabilir, ve puan formülü bunu doğru şekilde işler (düşük performansı
 * olduğu gibi yansıtır). 0'a sabitlemek adayı olduğundan iyi göstermek
 * olurdu. */
export function calculateNetScore(dogru: number, yanlis: number): number {
  // Production denetimi — `dogru`/`yanlis` fiziksel soru sayıları, negatif ya da
  // NaN/Infinity olamaz (bozuk form girdisi/manipülasyon ihtimaline karşı savunma).
  // Formülün kendisi (doğru − yanlış/4) DEĞİŞMEDİ — sadece girdi güvenli hale getiriliyor.
  const guvenliDogru = Number.isFinite(dogru) ? Math.max(0, dogru) : 0;
  const guvenliYanlis = Number.isFinite(yanlis) ? Math.max(0, yanlis) : 0;
  return guvenliDogru - guvenliYanlis / 4;
}

/** OBP = diploma notu × 5, katkısı OBP × 0.12 (daha önce yerleşmişse yarısı). Kullanıcının
 * kendi gerçek ÖSYM sonucundan doğrulanmış formül. */
export function calculateOBP(diplomaNotu: number, dahaOnceYerlesti: boolean): number {
  const obp = diplomaNotu * 5;
  const katki = obp * 0.12;
  return dahaOnceYerlesti ? katki / 2 : katki;
}

function tytSinavPuani(netler: Record<string, number>): number {
  let toplam = TYT_SABIT;
  for (const [ders, katsayi] of Object.entries(TYT_NET_KATSAYI)) {
    toplam += (netler[ders] ?? 0) * katsayi;
  }
  return toplam;
}

/**
 * Netlerden ham puanı (sınav puanı, OBP'siz) hesaplar. ÖSYM'nin resmi
 * formülü hiçbir yerde yayınlanmadığı için bu formül, yerles.net'in gerçek
 * hesap makinesi sistematik olarak denenerek (ders başına net→puan
 * duyarlılığı ölçülerek) TÜRETİLMİŞTİR — bkz. netPuanFormulleri.ts'teki not.
 *
 * TYT: doğrudan `sabit + Σ(net×katsayı)` — kullanıcının gerçek sonucuyla
 * (245.10) 0.06 puan farkla doğrulandı.
 *
 * SAY/EA/SÖZ: `tytAgirlik × TYT_sınav_puanı + Σ(AYT_net×katsayı) + sabit`
 * — yani TYT'nin KENDİ puanı (yukarıdaki formülle) önce hesaplanır, sonra
 * bu puan türüne özgü bir oranla (ör. SAY'de ~%45.4) küçültülüp AYT
 * terimleriyle toplanır. SAY, kullanıcının gerçek sonucuyla (190.93) 0.08
 * puan farkla doğrulandı.
 *
 * DİL: sadece YDT netine dayanır, TYT hiç katkı vermez (gerçek sınav
 * yapısıyla uyumlu: Dil puanı türü yalnızca YDT testinden hesaplanır).
 */
export function calculatePlacementScore(netler: Record<string, number>, puanTuru: PuanTuruTam): number {
  const tytPuani = tytSinavPuani(netler);

  if (puanTuru === "TYT") {
    return tytPuani;
  }

  const { tytAgirlik, aytKatsayilar, sabit } = PUAN_TURU_FORMUL[puanTuru];
  let toplam = tytAgirlik * tytPuani + sabit;
  for (const [ders, katsayi] of Object.entries(aytKatsayilar)) {
    toplam += (netler[ders] ?? 0) * katsayi;
  }
  return toplam;
}

/** Verilen puanı ilgili gerçek tabloda (binary search + linear interpolation) arar. */
export function calculateRanking(puan: number, puanTuru: PuanTuruTam, tabloTuru: "sinav" | "yerlestirme"): number {
  const tablo = tabloTuru === "sinav" ? DAGILIM[puanTuru].sinavPuani : DAGILIM[puanTuru].yerlestirmePuani;
  return Math.max(1, Math.round(binarySearchInterpolatedAday(puan, tablo)));
}

/** Tüm hesabı tek çağrıda birleştirir: ham puan, sınav-puanı sıralaması,
 * OBP katkısı, yerleştirme puanı ve (diploma notu girildiyse) yerleştirme
 * sıralaması. */
export function calculateFullResult(
  netler: Record<string, number>,
  puanTuru: PuanTuruTam,
  diplomaNotu: number | null,
  dahaOnceYerlesti: boolean
): PuanSonucu {
  const hamPuan = calculatePlacementScore(netler, puanTuru);
  const siralamaSinav = calculateRanking(hamPuan, puanTuru, "sinav");
  const obpKatkisi = diplomaNotu != null ? calculateOBP(diplomaNotu, dahaOnceYerlesti) : 0;
  const yerlestirmePuani = hamPuan + obpKatkisi;
  const siralamaYerlestirme = diplomaNotu != null ? calculateRanking(yerlestirmePuani, puanTuru, "yerlestirme") : null;

  return { hamPuan, siralamaSinav, obpKatkisi, yerlestirmePuani, siralamaYerlestirme };
}
