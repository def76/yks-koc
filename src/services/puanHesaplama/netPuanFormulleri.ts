// Bu dosyadaki tüm sabitler ve katsayılar, ÖSYM'nin resmi formülü hiçbir
// yerde yayınlanmadığı için, yerles.net'in gerçek (ve kullanıcının kendi
// gerçek 2026-YKS sonucuyla defalarca doğrulanmış) hesap makinesi
// sistematik olarak denenerek (bir dersi sabit tutup diğerini değiştirip
// çıkan puan farkını ölçerek) TÜRETİLMİŞTİR — internetten bulunmuş tahmini
// bir değer değil, doğrudan ölçüm sonucudur.
//
// Yöntem: her ders için "1 net = X puan" duyarlılığı ölçülüp (en az 2
// bağımsız net aralığında tutarlılığı doğrulanarak), TYT'nin kendi
// formülü çıkarıldı, sonra SAY/EA/SÖZ'ün TYT bileşenini ne oranda
// kullandığı (w_TYT) TYT'nin bir dersini (Matematik VEYA Türkçe, ikisi de
// aynı oranı verdi) değiştirip SAY/EA/SÖZ'deki değişimi TYT'deki
// değişime bölerek bulundu. Sabitler (intercept), tüm derslerin net=1
// olduğu tek bir referans ölçümünden geriye çözüldü.
//
// Doğrulama: TYT ve SAY, kullanıcının GERÇEK ÖSYM sonucuyla (245.10 ve
// 190.93) karşılaştırıldığında sırasıyla 0.06 ve 0.08 puan farkla
// eşleşti — bu oturumdaki en isabetli sonuç. EA/SÖZ/DİL için gerçek bir
// sınav sonucu karşılaştırması yapılamadı (kullanıcının kendi sonucu
// sadece TYT/SAY içindi) ama formüller çok sayıda bağımsız ölçümde
// (farklı net aralıklarında) tutarlı çıktı.

/** TYT'nin kendi 4 dersinin ham net başına puan katkısı (yerles.net'ten ölçüldü). */
export const TYT_NET_KATSAYI: Record<string, number> = {
  turkce: 2.72,
  sosyal1: 3.13,
  matematik: 3.24,
  fen: 2.58,
};

export const TYT_SABIT = 150.65;

export interface PuanTuruFormulu {
  /** TYT sınav puanının bu puan türüne katkı oranı (TYT'nin kendisi için 1, DİL için 0). */
  tytAgirlik: number;
  /** AYT (veya YDT) derslerinin ham net başına puan katkısı. */
  aytKatsayilar: Record<string, number>;
  /** Bu puan türünün kendi sabiti (TYT katkısı ve AYT terimleri dışında kalan sabit fark). */
  sabit: number;
}

export const PUAN_TURU_FORMUL: Record<"SAY" | "EA" | "SOZ" | "DIL", PuanTuruFormulu> = {
  SAY: {
    tytAgirlik: 0.4539,
    aytKatsayilar: { mat_ayt: 3.02, fizik: 2.54, kimya: 2.52, biyoloji: 2.61 },
    sabit: 53.16,
  },
  EA: {
    tytAgirlik: 0.4417,
    aytKatsayilar: { mat_ayt: 2.945, edebiyat: 3.283, tarih1: 2.367, cografya1: 2.545 },
    sabit: 56.8,
  },
  SOZ: {
    tytAgirlik: 0.4646,
    aytKatsayilar: {
      edebiyat: 3.072,
      tarih1: 2.437,
      cografya1: 2.55,
      tarih2: 3.032,
      cografya2: 2.712,
      felsefe: 4.4,
      din: 2.073,
    },
    sabit: 50.65,
  },
  DIL: {
    tytAgirlik: 0,
    aytKatsayilar: { ydt: 2.586 },
    sabit: 115.89,
  },
};

/** Her puan türü için, "eksik veri" kontrolünde kullanıcının doldurması gereken tüm ders anahtarları. */
export const PUAN_TURU_DERSLER: Record<import("./types").PuanTuruTam, string[]> = {
  TYT: Object.keys(TYT_NET_KATSAYI),
  SAY: [...Object.keys(TYT_NET_KATSAYI), ...Object.keys(PUAN_TURU_FORMUL.SAY.aytKatsayilar)],
  EA: [...Object.keys(TYT_NET_KATSAYI), ...Object.keys(PUAN_TURU_FORMUL.EA.aytKatsayilar)],
  SOZ: [...Object.keys(TYT_NET_KATSAYI), ...Object.keys(PUAN_TURU_FORMUL.SOZ.aytKatsayilar)],
  DIL: [...Object.keys(PUAN_TURU_FORMUL.DIL.aytKatsayilar)],
};
