-- YKS Koçu — Phase 2a: birleşik konu takibi
-- Bu dosyayı Supabase projenin SQL Editor'ünde çalıştır (0001_init.sql'den sonra).

-- completed_topics artık ikili (var/yok) değil, 3 durumlu (başlanmadı/devam
-- ediyor/tamamlandı) — hem Konu Dağılımı sayfasında hem Koç Programı'nın
-- plan pill'lerinde AYNI kaynaktan okunacak. Postgres RENAME, mevcut RLS
-- politikalarını ve constraint'leri tabloya bağlı tutar, kaybolmaz.
alter table public.completed_topics rename to topic_progress;

alter table public.topic_progress
  add column if not exists exam_section text not null default 'TYT' check (exam_section in ('TYT','AYT')),
  add column if not exists status text not null default 'tamamlandi' check (status in ('baslanmadi','devam_ediyor','tamamlandi'));

-- Eski unique(user_id, subject_key, topic) kısıtı, TYT ve AYT'de tekrar eden
-- ham ders anahtarlarını (tarih, matematik, cografya, fizik, kimya, biyoloji
-- her ikisinde de var) ayırt edemiyordu; exam_section'ı da içeren yenisiyle
-- değiştiriliyor.
alter table public.topic_progress drop constraint if exists completed_topics_user_id_subject_key_topic_key;
alter table public.topic_progress add constraint topic_progress_user_examsection_subject_topic_key
  unique (user_id, exam_section, subject_key, topic);
