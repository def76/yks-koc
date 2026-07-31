-- ============================================================
-- Deneme Analiz Merkezi: hangi yayının denemesi olduğunu saklar
-- (ileride deneme zorluk kalibrasyonu için kullanılacak — bkz. NetGecmisiPage.tsx).
-- ============================================================
alter table public.deneme_sonuclari
  add column if not exists yayin text;
