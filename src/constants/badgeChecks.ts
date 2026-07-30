export interface BadgeStats {
  hasNet: boolean;
  soruToplam: number;
  sureToplam: number;
  streak: number;
  denemeYapildi: boolean;
  haftalikTamamlandi: boolean;
}

/** Her rozet kodunun kazanma koşulu — `badges` tablosundaki `code` ile eşleşir. */
export const BADGE_CHECKS: Record<string, (stats: BadgeStats) => boolean> = {
  ilk_adim: (s) => s.hasNet,
  soru_canavari: (s) => s.soruToplam >= 500,
  seri_ustasi: (s) => s.streak >= 7,
  demir_irade: (s) => s.streak >= 30,
  deneme_kasifi: (s) => s.denemeYapildi,
  hedef_avcisi: (s) => s.haftalikTamamlandi,
  maraton_kosucusu: (s) => s.sureToplam >= 1000,
};
