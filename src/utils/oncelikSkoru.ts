import { TYT_NET_KATSAYI, PUAN_TURU_FORMUL } from "@/services/puanHesaplama/netPuanFormulleri";
import type { PuanTuru } from "@/services/puanHesaplama/types";

/**
 * Ders bazlı "net kazanmanın göreli zorluğu" sabiti — aynı 1 netlik artışın
 * her derste eşit emek gerektirmediğini yansıtır (ör. Sosyal Bilimler'de 1 net
 * almak Fizik'te 1 net almaktan çok daha ucuzdur). Kullanıcıyla birlikte
 * belirlendi; edebiyat_sosyal1/sosyal2/ydt (ea/sözel/dil'in birleşik ders
 * anahtarları) için kesin ölçüm yok, kalibre edilene kadar makul tahmini
 * değerler kullanılıyor.
 */
export const DERS_ZORLUK: Record<string, number> = {
  turkce: 1.5,
  sosyal1: 0.6,
  matematik: 1.1,
  fen: 0.8,
  mat_ayt: 1.4,
  fizik: 1.2,
  kimya: 0.9,
  biyoloji: 0.8,
  // Aşağıdakiler için ayrı ölçüm yok — tahmini/kalibre edilebilir.
  edebiyat_sosyal1: 1.0,
  sosyal2: 0.7,
  ydt: 1.3,
};
const VARSAYILAN_ZORLUK = 1.0;

/** ea/sözel'in "birleşik" plan derslerini oluşturan ham ders anahtarları (bkz. utils/netCombine.ts). */
const BIRLESIK_DERS_BILESENLERI: Record<string, string[]> = {
  edebiyat_sosyal1: ["edebiyat", "tarih1", "cografya1"],
  sosyal2: ["tarih2", "cografya2", "felsefe", "din"],
};

/** Bölüm ağırlığı: TYT netleri yerleştirme puanına AYT netlerinden daha az katkı yapar. */
const BOLUM_AGIRLIGI: Record<"TYT" | "AYT", number> = { TYT: 0.4, AYT: 0.6 };

/**
 * Bir dersin 1 netlik artışının puan formülündeki gerçek (uydurma olmayan)
 * duyarlılığı — TYT dersleri için TYT_NET_KATSAYI, AYT dersleri için ilgili
 * puan türünün aytKatsayilar'ı kullanılır. Birleşik derslerde (edebiyat_sosyal1,
 * sosyal2) bileşen derslerin katsayı ortalaması alınır (net hangi alt derse
 * gittiği belirsiz olduğu için).
 */
function gercekKatsayi(section: "TYT" | "AYT", key: string, puanTuru: PuanTuru): number {
  if (section === "TYT") return TYT_NET_KATSAYI[key] ?? 1;

  const katsayilar = PUAN_TURU_FORMUL[puanTuru].aytKatsayilar;
  if (key in katsayilar) return katsayilar[key];

  const bilesenler = BIRLESIK_DERS_BILESENLERI[key];
  if (bilesenler) {
    const degerler = bilesenler.map((k) => katsayilar[k]).filter((v): v is number => v != null);
    if (degerler.length > 0) return degerler.reduce((a, b) => a + b, 0) / degerler.length;
  }
  return 1;
}

/** puanAgirligi = bölüm ağırlığı × dersin gerçek puan katsayısı. */
export function puanAgirligi(section: "TYT" | "AYT", key: string, puanTuru: PuanTuru): number {
  return BOLUM_AGIRLIGI[section] * gercekKatsayi(section, key, puanTuru);
}

export interface OncelikGirdisi {
  key: string;
  section: "TYT" | "AYT";
  mevcutNet: number;
  hedefNet: number;
  toplamSoru: number;
  puanTuru: PuanTuru;
  /** Bu dersin kalan (bitirilmemiş) konularının data/konular.json'daki `frekans` toplamı. */
  kalanKonularFrekansToplami?: number;
  /** Aynı planlama turundaki tüm derslerin kalanKonularFrekansToplami ortalaması — normalize etmek için. */
  ortalamaFrekansToplami?: number;
}

export interface OncelikSonucu {
  netAcigi: number;
  zorluk: number;
  agirlik: number;
  doygunluk: number;
  frekansCarpani: number;
  skor: number;
  tahminiPuanKazanci: number;
  tahminiHafta: number;
}

/** frekansÇarpanını 0.8-1.2 aralığına sıkıştırır. */
function clamp(deger: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, deger));
}

/**
 * Kalan konuların toplam soru frekansını, bu planlama turundaki derslerin
 * ortalamasına göre ölçekleyip [0.8, 1.2] aralığına sıkıştırılmış bir
 * çarpana çevirir — ortalamanın üstünde frekansı olan (sınavda daha sık
 * soru gelen konular biriken) ders hafifçe öne çıkar, ortalamanın altındaki
 * hafifçe geri çekilir. Veri yoksa (henüz eşleşme bulunamamışsa) 1 döner —
 * yani skor etkilenmez.
 */
function frekansCarpaniHesapla(kalanKonularFrekansToplami: number | undefined, ortalamaFrekansToplami: number | undefined): number {
  if (kalanKonularFrekansToplami == null || !ortalamaFrekansToplami || ortalamaFrekansToplami <= 0) return 1;
  return clamp(kalanKonularFrekansToplami / ortalamaFrekansToplami, 0.8, 1.2);
}

/**
 * Bir dersin çalışma önceliği skorunu hesaplar:
 *   oncelik = netAcigi × puanAgirligi × (1/zorluk) × doygunluk × frekansCarpani
 * netAcigi negatifse (hedef zaten geçildiyse) skor 0'dır — o ders artık
 * öncelik listesine girmemeli. frekansCarpani, kalan konuların sınavda ne
 * sıklıkla soru olarak çıktığına göre ince bir düzeltme yapar (bkz.
 * frekansCarpaniHesapla) — tek başına önceliği belirlemez, mevcut
 * faktörlerin üzerine çarpımsal, sınırlı etkili bir katman ekler.
 */
export function computeOncelikSkoru({
  key,
  section,
  mevcutNet,
  hedefNet,
  toplamSoru,
  puanTuru,
  kalanKonularFrekansToplami,
  ortalamaFrekansToplami,
}: OncelikGirdisi): OncelikSonucu {
  const netAcigi = hedefNet - mevcutNet;
  const zorluk = DERS_ZORLUK[key] ?? VARSAYILAN_ZORLUK;
  const agirlik = puanAgirligi(section, key, puanTuru);
  const doygunluk = toplamSoru > 0 ? 1 - (mevcutNet / toplamSoru) * 0.5 : 1;
  const frekansCarpani = frekansCarpaniHesapla(kalanKonularFrekansToplami, ortalamaFrekansToplami);

  if (netAcigi <= 0) {
    return { netAcigi, zorluk, agirlik, doygunluk, frekansCarpani, skor: 0, tahminiPuanKazanci: 0, tahminiHafta: 0 };
  }

  const skor = netAcigi * agirlik * (1 / zorluk) * doygunluk * frekansCarpani;
  const tahminiPuanKazanci = netAcigi * agirlik;
  const tahminiHafta = Math.max(1, Math.ceil((netAcigi * zorluk) / 3));

  return { netAcigi, zorluk, agirlik, doygunluk, frekansCarpani, skor, tahminiPuanKazanci, tahminiHafta };
}
