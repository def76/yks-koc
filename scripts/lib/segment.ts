import type { Kaynak } from "../types.ts";
import { temelNormallestir } from "./normalize.ts";

// temelNormallestir SONRASI: "1. Gün" -> "1 gun", "47.Gün" -> "47 gun", "2.Video" -> "2 video",
// "3. Günün Dersi" -> "3 gunun dersi", "12. Gün 1. Ders" -> "12 gun 1 ders"
const GUN_VIDEO_SAYAC_DESENI = /^\d+\s*(gun(de|u|un)?(\s*dersi)?(\s+\d+\s*ders)?|video)$/;

// "N) TYT <Ders> - <konu...> - <Sunucu Adı> - <Yıl>" kalıbındaki başlıklarda (ör. "9) TYT
// Türkçe - Yazım Kuralları 6 - Kadir GÜMÜŞ - 2026") baş/son zarfı at, ortadaki konu kısmını
// (içinde tire geçse bile) bırak. Sadece "|" İÇERMEYEN başlıklarda devreye girer.
const ON_EK_DESENI = /^(\d+\)?\s*)?(tyt|ayt|ydt)\s+\S+\s*-\s*/i;
const SON_EK_DESENI = /\s*-\s*[^-]+\s*-\s*\d{4}\s*$/;

// "TYT <Ders> (N. GÜN) <konu...> - <Sunucu Adı>" kalıbı (ör. "TYT TARİH (12. GÜN) Dünya
// Gücü Osmanlı (Osmanlı Yükselme Dönemi) - Sadettin Akyayla") — yıl EKLEMEDEN sadece
// hoca adıyla biten başlıklar, bu yüzden SON_EK_DESENI (yıl şartlı) devreye giremiyor.
const GUN_PARANTEZ_ON_EK_DESENI = /^(tyt|ayt|ydt)\s+\S+\s*\(\s*\d+\.?\s*g[uü]n\s*\)\s*/i;
const GUN_PARANTEZ_SON_EK_DESENI = /\s*-\s*[^-]+\s*$/;

function segmentGurultuMu(segmentHam: string, kaynak: Kaynak | undefined): boolean {
  const s = temelNormallestir(segmentHam);
  if (s === "") return true;
  if (kaynak) {
    const hocaNorm = temelNormallestir(kaynak.hoca);
    const kanalNorm = temelNormallestir(kaynak.kanal);
    // "Aker KARTAL - 2026" gibi hoca/kanal adı + yıl ekli segmentler de gürültü sayılır.
    const sYilsiz = s.replace(/\s*\d{4}$/, "").trim();
    if (s === hocaNorm || s === kanalNorm || sYilsiz === hocaNorm || sYilsiz === kanalNorm) return true;

    // "TYT KİMYA FULL" gibi ders-markası segmentleri de gürültü ("full" opsiyonel ek).
    const dersNorm = temelNormallestir(kaynak.altDers ?? kaynak.ders);
    const sSayisiz = s.replace(/^\d+\s*/, "").trim();
    const sFullsuz = s.replace(/\s+full$/, "").trim();
    if (
      dersNorm &&
      (sSayisiz === dersNorm ||
        sSayisiz === `tyt ${dersNorm}` ||
        sSayisiz === `ayt ${dersNorm}` ||
        sFullsuz === `tyt ${dersNorm}` ||
        sFullsuz === dersNorm)
    )
      return true;
  }
  if (/^konu anlatim\w*(\s+\d{4})?$/.test(s)) return true; // segmentin TAMAMI "Konu Anlatımı" (yıl ekli olabilir) ise gürültü
  if (/\bkamp\w*/.test(s)) return true; // "55 Günde TYT Matematik Kampı", "...Kampı 1.Gün" gibi kamp-adı segmentleri
  if (GUN_VIDEO_SAYAC_DESENI.test(s)) return true;
  if (/^\d{4}$/.test(s)) return true; // yalnız yıl segmenti
  if (/^donem\s+\d{4}(\s*-?\s*\d{4})?$/.test(s)) return true; // "Dönem 2026 - 2027" (Dr. Biyoloji zarfı)
  if (kaynak) {
    const dersNorm = temelNormallestir(kaynak.altDers ?? kaynak.ders);
    if (dersNorm && new RegExp(`^${dersNorm}\\s+\\d{4}\\s*-\\s*\\d{4}$`).test(s)) return true; // "Biyoloji 2026-2027"
  }
  if (s === "animasyonlu" || s === "deneyli") return true;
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
  const etiketsiz = baslik.replace(/#\S+/g, "").trim(); // "#tyt #kimya" gibi hashtag'ler saf gürültü

  if (etiketsiz.includes("|")) {
    const parcalar = etiketsiz.split("|").map((s) => s.trim());
    const kalanlar = parcalar.filter((p) => !segmentGurultuMu(p, kaynak));
    if (kalanlar.length === 0) return baslik;
    return kalanlar.reduce((a, b) => (b.length > a.length ? b : a));
  }

  const dersEslesme = /^ders\s+\d+\s*-\s*(.+)$/i.exec(baslik.trim());
  if (dersEslesme) return dersEslesme[1];

  // " I " ayraçlı başlıklar (ör. Kimya Adası: "KONU I TYT KİMYA FULL I 2027 I 14. GÜN 1.DERS
  // #tyt #kimya"). En az 3 parçaya bölünen başlıklarda devreye girer — tek seferlik rastgele
  // " I " geçişlerini (nadir) yanlışlıkla ayraç sanmamak için.
  const iParcalari = etiketsiz.split(/\s+I\s+/);
  if (iParcalari.length >= 3) {
    const kalanlar = iParcalari.map((s) => s.trim()).filter((p) => !segmentGurultuMu(p, kaynak));
    if (kalanlar.length > 0) return kalanlar.reduce((a, b) => (b.length > a.length ? b : a));
  }

  if (GUN_PARANTEZ_ON_EK_DESENI.test(etiketsiz)) {
    const govdeGun = etiketsiz.replace(GUN_PARANTEZ_ON_EK_DESENI, "").replace(GUN_PARANTEZ_SON_EK_DESENI, "").trim();
    if (govdeGun) return govdeGun;
  }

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
    .replace(/^konu anlatim\w*\s*/, "") // "Konu Anlatımı - Karbohidratlar" gibi baştaki ek
    // "X Konu Anlatımı 1" gibi sondaki sıra numarası önce atılmalı — yoksa "konu anlatim\w*$"
    // deseni sondaki sayı yüzünden hiç eşleşmiyor ve "konu anlatimi" segmentin içinde kalıyor.
    .replace(/\s+\d+$/, "")
    .replace(/\s*konu anlatim\w*$/, "") // "Karbohidratlar - Konu Anlatımı" gibi sondaki ek
    .replace(/\s+\d+$/, "")
    .trim();
}
