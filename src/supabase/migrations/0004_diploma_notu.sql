-- ============================================================
-- Koç Programı'na OBP/diploma notu desteği ekler.
-- ============================================================
alter table public.profiles
  add column if not exists diploma_notu numeric,
  add column if not exists daha_once_yerlesti boolean not null default false;
