declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Google Ads "Net Hesaplama" dönüşüm eylemi — mevcut gtag.js yükleyicisini
// (bkz. index.html, GA4 G-6S3R9BG3X2) paylaşır, ayrı bir script eklemez.
// Değer gizli bir anahtar değil (tarayıcıda zaten herkese açık gönderiliyor),
// bu yüzden env yerine doğrudan burada tutuluyor.
const NET_HESAPLAMA_SEND_TO = "AW-18371659794/apb0CM67seIcEJKQpbhE";

export function reportNetHesaplamaConversion() {
  if (typeof window.gtag !== "function") return;
  try {
    window.gtag("event", "conversion", { send_to: NET_HESAPLAMA_SEND_TO });
  } catch {
    // Dönüşüm bildirimi asla uygulamanın çalışmasını engellememeli.
  }
}
