-- ============================================================
-- Rozetler: sabit rozet listesini doldurur + profile "kullanılan rozet" alanı ekler.
-- ============================================================
alter table public.profiles
  add column if not exists selected_badge_code text references public.badges(code);

insert into public.badges (code, label, description, icon) values
  ('ilk_adim', 'İlk Adım', 'İlk netini girdin', '🐣'),
  ('soru_canavari', 'Soru Canavarı', '500 soru çözdün', '👹'),
  ('seri_ustasi', 'Seri Ustası', '7 gün üst üste çalıştın', '🔥'),
  ('demir_irade', 'Demir İrade', '30 gün üst üste çalıştın', '💪'),
  ('deneme_kasifi', 'Deneme Kaşifi', 'İlk deneme sonucunu kaydettin', '🧭'),
  ('hedef_avcisi', 'Hedef Avcısı', 'Haftalık hedefini tamamladın', '🎯'),
  ('maraton_kosucusu', 'Maraton Koşucusu', '1000 dakika çalıştın', '⏱️')
on conflict (code) do nothing;
