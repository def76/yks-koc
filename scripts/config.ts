/**
 * Konu anlatım video süresinden çalışma süresine çevirirken kullanılan tek sabit.
 * calismaSureSaniye = konuAnlatimSureSaniye * EK_CALISMA_KATSAYISI
 * Soru çözümü videoları süreye girmiyor (bkz. hesapla-sureler.ts) VE soru
 * çözümü koç programında ayrı bir blok olarak eklenecek — bu yüzden katsayı
 * soru bankası çözümünü içermiyor, sadece izleme + not tutma + kısa tekrar
 * için (3.0'dan 1.5'e düşürüldü, aksi halde soru çözümü çift sayılıyordu).
 */
export const EK_CALISMA_KATSAYISI = 1.5;

/**
 * scripts/lib/classify.ts — video başlığını türüne göre sınıflandıran sıralı
 * kural setleri (ilk eşleşen kazanır, hiçbiri eşleşmezse varsayılan "konu-anlatimi").
 * Tümü temelNormallestir() SONRASI (ASCII, küçük harf, noktalamasız, AMA
 * "kamp"/"soru"/"tanitim" gibi kelimeler SİLİNMEMİŞ) metne uygulanır.
 */
export const SHORTS_DESENLERI: RegExp[] = [/\bshorts\b/, /\bshorts\s*\d+\b/];

export const TANITIM_DESENLERI: RegExp[] = [
  /kamp\w*\s+basliyor/,
  /\bkamplarimiz\b/,
  /\btanitim\b/,
  /\bduyuru\b/,
  /\btayfa basliyoruz\b/,
  /\bbilgilendirme\b/,
  /\bvideo destekli defter\b/,
];

export const TEKRAR_DESENLERI: RegExp[] = [
  /\btekrar\s+kamp\w*/, // "tekrarlı" YAKALANMAZ — "tekrar" izole kelime + boşluk + "kamp..." şart
  /\bfull\s*check\s*up\b/,
  /\bcheck\s*up\b/,
  /\bgenel\s+tekrar\b/,
];

export const SORU_COZUMU_DESENLERI: RegExp[] = [
  /\bsoru cozumu\b/,
  /\bosym yaklasim\b/,
  /\bbire?\s*bir\s*osym\b/, // "Bire Bir ÖSYM" VE bitişik yazılan "Birebir ÖSYM" ikisini de yakalar
  /\bbeceri temelli\b/,
  /\btest cozumu\b/,
  /\bcikmis soru\b/,
  /\bkamp sorusu\b/,
  /\bbiyikli sorular\b/, // Bıyıklı Matematik'in kanal markası pratik/soru videoları (ör. "Kesir Problemleri Bıyıklı Sorular")
];

/** Alias sözlüğünde tam eşleşme yoksa, fuzzy (Dice) skoru bu eşiğin altındaysa eşleşme kabul edilmez. */
export const ALIAS_FUZZY_ESIGI = 0.75;

export const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export const PATHS = {
  konular: "data/konular.json",
  kaynaklar: "data/kaynaklar.json",
  videolar: "data/videolar.json",
  konuAliaslari: "data/konu-aliaslari.json",
  kapsamDisiKonular: "data/kapsam-disi-konular.json",
  eslesmeyenRapor: "reports/eslesmeyen-videolar.md",
  linkRapor: "reports/link-kontrolu.md",
} as const;
