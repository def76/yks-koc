const TURKCE_KATLAMA: Record<string, string> = {
  İ: "i",
  I: "i",
  ı: "i",
  Ş: "s",
  ş: "s",
  Ğ: "g",
  ğ: "g",
  Ü: "u",
  ü: "u",
  Ö: "o",
  ö: "o",
  Ç: "c",
  ç: "c",
  // Düzeltme uzatma işaretli harfler ("kâr", "rüzgâr", "hikâye" vb.) — bunlar
  // olmadan generic noktalama temizliği bu harfleri SİLİYORDU ("kâr" -> "k r").
  Â: "a",
  â: "a",
  Î: "i",
  î: "i",
  Û: "u",
  û: "u",
};

const TURKCE_KATLAMA_DESENI = /[İIışŞğĞüÜöÖçÇÂâÎîÛû]/g;

export function turkceKatla(text: string): string {
  return text.replace(TURKCE_KATLAMA_DESENI, (ch) => TURKCE_KATLAMA[ch] ?? ch);
}

/**
 * Türkçe katlama + küçük harf + noktalama temizliği + boşluk sadeleştirme.
 * Gürültü kelimelerini (KAMP, AYT, yıl vb.) SİLMEZ — classify.ts bu kelimeleri
 * arayacağı için ham (ama ASCII/küçük harf) hâliyle bırakır.
 */
export function temelNormallestir(text: string): string {
  // NFC'ye normalize et: bazı kaynaklardan gelen başlıklarda Türkçe harfler ayrışık
  // (decomposed, NFD) Unicode formunda geliyor ("ü" = "u" + combining diaeresis), bu da
  // aşağıdaki noktalama temizliğinde combining mark'ın silinip "u kleik" gibi hatalı
  // boşluklu segmentler üretmesine yol açıyordu.
  let t = turkceKatla(text.normalize("NFC")).toLowerCase();
  t = t.replace(/[^a-z0-9\s]/g, " ");
  t = t.replace(/\s+/g, " ").trim();
  return t;
}

// Bu desenler temelNormallestir() SONRASI (yani zaten ASCII, küçük harf, noktalamasız) metne uygulanır.
const GURULTU_DESENLERI: RegExp[] = [
  /\bkamp\b/g,
  /\bkonu anlatimi\b/g,
  /\bsoru cozumu\b/g,
  /\btekrar\b/g,
  /\bsifirdan\b/g,
  /\bayt\b/g,
  /\btyt\b/g,
  /\bydt\b/g,
  /\bbolum\s*\d+\b/g,
  /\b\d+\.?\s*(bolum|part|kisim)\b/g,
  /\b\d+\b/g, // kalan tüm sayılar: yıl, bölüm/soru numarası, "#12" (# zaten noktalama temizliğinde gitti) vb. — en sonda çalışmalı
];

/** Video başlığı / konu adı karşılaştırması için: temelNormallestir + gürültü kelimelerini temizle. */
export function normalizeForMatch(text: string): string {
  let t = temelNormallestir(text);
  for (const desen of GURULTU_DESENLERI) t = t.replace(desen, " ");
  t = t.replace(/\s+/g, " ").trim();
  return t;
}

function ikiliHarfler(text: string): string[] {
  const gramlar: string[] = [];
  for (let i = 0; i < text.length - 1; i++) gramlar.push(text.slice(i, i + 2));
  return gramlar;
}

/** Sørensen–Dice benzerlik katsayısı (karakter ikilileri üzerinden), 0-1 arası. */
export function diceCoefficient(a: string, b: string): number {
  const gramlarA = ikiliHarfler(a);
  const gramlarB = ikiliHarfler(b);
  if (gramlarA.length === 0 || gramlarB.length === 0) return 0;

  const sayaç = new Map<string, number>();
  for (const g of gramlarA) sayaç.set(g, (sayaç.get(g) ?? 0) + 1);

  let eslesen = 0;
  for (const g of gramlarB) {
    const mevcut = sayaç.get(g) ?? 0;
    if (mevcut > 0) {
      eslesen++;
      sayaç.set(g, mevcut - 1);
    }
  }
  return (2 * eslesen) / (gramlarA.length + gramlarB.length);
}
