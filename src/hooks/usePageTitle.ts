import { useEffect } from "react";

/**
 * FAZ 8.2 — YKSPusulan marka kimliği: her sayfanın kendine özel `<title>`'ı olsun diye.
 * Yeni bir bağımlılık (react-helmet vb.) EKLENMEDİ — sadece `document.title`'ı senkron
 * güncelleyen minimal bir hook. Sayfadan çıkılınca eski başlığı geri koymuyor (SPA'da
 * bir sonraki sayfa zaten kendi başlığını set ediyor, gereksiz karmaşıklık eklemiyoruz).
 */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
