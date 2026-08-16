declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

// Google Ads dönüşüm eylemleri — mevcut gtag.js yükleyicisini (bkz. index.html,
// GA4 G-6S3R9BG3X2) paylaşır, ayrı bir script eklemez. send_to değerleri gizli
// birer anahtar değil (tarayıcıda zaten herkese açık gönderiliyor), bu yüzden
// env yerine doğrudan burada tutuluyor.
const NET_HESAPLAMA_SEND_TO = "AW-18371659794/apb0CM67seIcEJKQpbhE";
const KAYIT_SEND_TO = "AW-18371659794/PAEFCN7fydwcEJKQpbhE";

function reportConversion(sendTo: string) {
  if (typeof window.gtag !== "function") return;
  try {
    window.gtag("event", "conversion", { send_to: sendTo });
  } catch {
    // Dönüşüm bildirimi asla uygulamanın çalışmasını engellememeli.
  }
}

export function reportNetHesaplamaConversion() {
  reportConversion(NET_HESAPLAMA_SEND_TO);
}

export function reportKayitConversion() {
  reportConversion(KAYIT_SEND_TO);
}
