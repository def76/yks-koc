-- FAZ 7.2 — programa kişisel not (serbest metin).
-- nullable: eski kayıtlar bozulmaz.
alter table study_programs add column if not exists notes text;
