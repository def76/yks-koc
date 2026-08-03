-- FAZ 7.1 — kullanıcının programa verebileceği isteğe bağlı isim.
-- nullable: eski kayıtlar bozulmaz, boşsa UI otomatik isim üretmeye devam eder (bkz. programOzeti.ts/programGecmisiYardimci.ts).
alter table study_programs add column if not exists name text;
