-- ============================================================
-- Deneme Analiz Merkezi: konu bazlı yanlış analizi.
-- yanlis_sayilari: kayıt anında doğru/yanlıştan otomatik türetilir
-- (ham ders anahtarı -> yanlış sayısı), kullanıcı tarafından
-- düzenlenmez — sadece "kaç yanlışın var" ve "işaretlenmedi" rozetini
-- göstermek için saklanır.
-- konu_yanlislari: kullanıcının "Hangi konulardan?" adımında (hemen
-- sonra ya da daha sonra) işaretlediği konu bazlı yanlış sayıları;
-- null ise henüz işaretlenmemiş demektir.
-- ============================================================
alter table public.deneme_sonuclari
  add column if not exists yanlis_sayilari jsonb,
  add column if not exists konu_yanlislari jsonb;
