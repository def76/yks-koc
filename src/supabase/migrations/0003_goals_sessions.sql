-- YKS Koçu — Phase 2b: çalışma oturumu kaydı + günlük/haftalık hedefler
-- Bu dosyayı Supabase projenin SQL Editor'ünde çalıştır (0002'den sonra).

-- goals'ta hangi METRİĞİN hedeflendiğini ayırt eden bir sütun yoktu —
-- "günde 180 dk çalış" ile "günde 50 soru çöz" aynı (kind, period_start)
-- altında çakışırdı. study_sessions'a şema değişikliği gerekmiyor:
-- subject_key zaten serbest metin, "genel" oturumlar için doğrudan kullanılır.
alter table public.goals
  add column if not exists metric text not null default 'sure_dakika' check (metric in ('sure_dakika','soru_sayisi'));

alter table public.goals
  add constraint goals_user_kind_metric_period_key unique (user_id, kind, metric, period_start);
