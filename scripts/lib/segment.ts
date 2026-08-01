import type { Kaynak } from "../types.ts";
import { temelNormallestir } from "./normalize.ts";

// temelNormallestir SONRASI: "1. Gün" -> "1 gun", "47.Gün" -> "47 gun", "2.Video" -> "2 video"
const GUN_VIDEO_SAYAC_DESENI = /^\d+\s*(gun(de)?|video)$/;

// "N) TYT <Ders> - <konu...> - <Sunucu Adı> - <Yıl>" kalıbındaki başlıklarda (ör. "9) TYT
// Türkçe - Yazım Kuralları 6 - Kadir GÜMÜŞ - 2026") baş/son zarfı at, ortadaki konu kısmını
// (içinde tire geçse bile) bırak. Sadece "|" İÇERMEYEN başlıklarda devreye girer.
const ON_EK_DESENI = /^(\d+\)?\s*)?(tyt|ayt|ydt)\s+\S+\s*-\s*/i;
const SON_EK_DESENI = /\s*-\s*[^-]+\s*-\s*\d{4}\s*$/;

function segmentGurultuMu(segmentHam: string, kaynak: Kaynak | undefined): boolean {
  const s = temelNormallestir(segmentHam);
  if (s === "") return true;
  if (kaynak) {
    const hocaNorm = temelNormallestir(kaynak.hoca);
    const kanalNorm = temelNormallestir(kaynak.kanal);
    // "Aker KARTAL - 2026" gibi hoca/kanal adı + yıl ekli segmentler de gürültü sayılır.
    const sYilsiz = s.replace(/\s*\d{4}$/, "").trim();
    if (s === hocaNorm || s === kanalNorm || sYilsiz === hocaNorm || sYilsiz === kanalNorm) return true;
  }
  if (/konu anlatim/.test(s)) return true;
  if (/\bkamp\w*/.test(s)) return true; // "55 Günde TYT Matematik Kampı", "...Kampı 1.Gün" gibi kamp-adı segmentleri
  if (GUN_VIDEO_SAYAC_DESENI.test(s)) return true;
  if (/^\d{4}$/.test(s)) return true; // yalnız yıl segmenti
  return false;
}

/**
 * Video başlığından "konu" segmentini çıkarır.
 * - "|" içeren başlıklarda: kamp-adı/gün-video sayacı/"Konu Anlatımı"/hoca-kanal
 *   adı gibi gürültü segmentlerini eler, kalan segmentlerden en uzununu döner.
 * - "Ders N - X" formatında: X kısmını döner.
 * - Hiçbiri uymuyorsa: başlığın tamamını döner (alias/fuzzy adımı zaten
 *   eşleşmezse rapora düşer, burada özel bir hata durumu yok).
 */
export function konuSegmentiCikar(baslik: string, kaynak: Kaynak | undefined): string {
  if (baslik.includes("|")) {
    const parcalar = baslik.split("|").map((s) => s.trim());
    const kalanlar = parcalar.filter((p) => !segmentGurultuMu(p, kaynak));
    if (kalanlar.length === 0) return baslik;
    return kalanlar.reduce((a, b) => (b.length > a.length ? b : a));
  }

  const dersEslesme = /^ders\s+\d+\s*-\s*(.+)$/i.exec(baslik.trim());
  if (dersEslesme) return dersEslesme[1];

  const govde = baslik.trim().replace(ON_EK_DESENI, "").replace(SON_EK_DESENI, "").trim();
  if (govde && govde !== baslik.trim()) return govde;

  return baslik;
}

/** Segmenti alias sözlüğüyle karşılaştırmaya hazır hale getirir: fold + küçük harf + baştaki/sondaki sayı ekini at. */
export function segmentiNormallestir(segment: string): string {
  // Baştaki "22) " gibi video sırası numarasını at — SADECE ")" ile bitenler (parantezsiz "1. Dereceden
  // Denklemler" gibi konu adının PARÇASI olan sıra sayıları yanlışlıkla silinmesin, bkz. kapsam-disi-konular.json).
  const govde = segment.replace(/^\d+\)\s*/, "");
  return temelNormallestir(govde)
    .replace(/\s+\d+$/, "")
    .trim();
}
