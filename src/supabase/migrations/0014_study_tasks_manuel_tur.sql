-- FAZ 6.1 — Programı Manuel Düzenleme Sistemi
-- Manuel eklenen görevlerin türünü ("Çalışma"/"Deneme"/"Tekrar") saklamak için
-- study_tasks'a nullable bir kolon. Var olan satırlar etkilenmez (NULL kalır) —
-- sadece kullanıcının bizzat eklediği görevler bu alanı doldurur. weeklyProgram.ts'in
-- ürettiği görevler bu alanı hiç yazmaz (o zaten study_days.gun_turu'nu kullanır).
alter table study_tasks
  add column if not exists tur text check (tur in ('calisma', 'deneme', 'tekrar'));
