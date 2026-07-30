-- ============================================================
-- Deneme Analiz Merkezi: her deneme sonucu ayrı bir kayıt.
-- ============================================================
create table if not exists public.deneme_sonuclari (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  exam_section text not null check (exam_section in ('TYT','AYT')),
  track text,
  deneme_adi text,
  entered_on date not null default current_date,
  netler jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.deneme_sonuclari enable row level security;

drop policy if exists "own rows only" on public.deneme_sonuclari;
create policy "own rows only" on public.deneme_sonuclari for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
