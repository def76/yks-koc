-- ============================================================
-- Deneme Analiz Merkezi: AYT denemesinin hangi TYT denemesiyle
-- "oturum" olarak eşleştiğini kalıcı olarak saklar (bkz. useDenemeAnalizi.ts).
-- Eşleşme kaydı yoksa (eski satırlar veya kayıt anında uygun TYT yoksa)
-- uygulama aynı tarihli TYT'ye, o da yoksa en son TYT'ye geriye dönük
-- düşer — bu yüzden eski satırlar için ayrı bir backfill gerekmiyor.
-- ============================================================
alter table public.deneme_sonuclari
  add column if not exists tyt_esles_id bigint references public.deneme_sonuclari(id) on delete set null;
