import { supabase } from "@/supabase/client";
import type { ExamSectionDb, StudyDayRow, StudyDayTuruDb, StudyDurumDb, StudyProgramRow, StudyTaskRow, TrackKeyDb } from "@/supabase/types";
import type { SiraGuncelleme } from "@/utils/programEditor";
import type { HaftalikGorev, HaftalikGun, HaftalikGunTuru } from "@/utils/weeklyProgram";
import {
  gorevPayloadlariTekGunIcinUret,
  gorevPayloadlariUret,
  gunPayloadlariUret,
  isoTarihEkle,
  programPayloadUret,
  type StudyDayInsertPayload,
} from "@/utils/programPersistence";
import { taslakGununToplamDakikasi, type ManuelTaslakGun } from "@/utils/manuelProgramOlusturucu";

export interface CreateProgramInput {
  userId: string;
  track: TrackKeyDb;
  dailyHours: number;
  examDate: string;
  /** Programı üretirken kullanılan oturum-içi girdilerin anlık görüntüsü (bkz. programPersistence.ts). */
  kaynakGirdi: Record<string, unknown> | null;
  /** weeklyProgram.ts'in ürettiği ham çıktı — bu servis onu ÜRETMEZ, sadece kalıcı hale getirir. */
  gunler: HaftalikGun[];
  /** `gunler[0]`'in karşılık geleceği takvim tarihi (ör. bugün ya da gelecek Pazartesi). */
  baslangicTarihi: Date;
  /** FAZ 7.1 — kullanıcının verdiği program adı; boş/verilmemişse `null` (UI otomatik isim üretir, bkz. programGecmisiYardimci.ts). */
  name?: string | null;
}

export interface ProgramAgaci {
  program: StudyProgramRow;
  days: StudyDayRow[];
  tasks: StudyTaskRow[];
}

export interface CreateManualProgramInput {
  userId: string;
  track: TrackKeyDb;
  dailyHours: number;
  examDate: string;
  /** `gunler[0]`'in karşılık geleceği takvim tarihi — `CreateProgramInput`'daki aynı alanla
   * aynı anlam (bkz. programPersistence.isoTarihEkle). */
  baslangicTarihi: Date;
  /** FAZ 6.3 — kullanıcının ManuelProgramOlustur.tsx'te elle kurduğu taslak hafta. */
  gunler: ManuelTaslakGun[];
  /** FAZ 7.1 — kullanıcının verdiği program adı; boş/verilmemişse `null`. */
  name?: string | null;
}

export const studyProgramService = {
  /**
   * Yeni bir program + günleri + görevleri tek seferde oluşturur.
   *
   * NOT: `study_programs_one_active_per_user` kısmi unique index'i
   * (bkz. migrations/0013) aynı kullanıcının iki "aktif" programı olmasını
   * veritabanı seviyesinde engeller — bu yüzden önceki aktif programı
   * arşivlemeden yeni bir tane oluşturmaya çalışmak bir hata fırlatır.
   * Çağıran taraf gerekiyorsa önce `archiveProgram` çağırmalı.
   */
  async createProgram(girdi: CreateProgramInput): Promise<ProgramAgaci> {
    const { data: program, error: programError } = await supabase
      .from("study_programs")
      .insert(
        programPayloadUret({
          userId: girdi.userId,
          track: girdi.track,
          dailyHours: girdi.dailyHours,
          examDate: girdi.examDate,
          kaynakGirdi: girdi.kaynakGirdi,
          name: girdi.name,
        })
      )
      .select()
      .single();
    if (programError) throw programError;

    const gunPayloadlari = gunPayloadlariUret(program.id, girdi.gunler, girdi.baslangicTarihi);
    if (gunPayloadlari.length === 0) {
      return { program, days: [], tasks: [] };
    }

    const { data: days, error: daysError } = await supabase.from("study_days").insert(gunPayloadlari).select();
    if (daysError) throw daysError;

    // Toplu insert'in dönüş SIRASI garanti değildir — orijinal `girdi.gunler`
    // sırasını (program_id, tarih) unique çiftinden yeniden kuruyoruz, sıraya
    // güvenmiyoruz (bkz. programPersistence.ts'teki sıra-eşleme notu).
    const gunByTarih = new Map((days ?? []).map((d) => [d.tarih, d]));
    const gunSatirlariSirali = gunPayloadlari.map((p) => {
      const satir = gunByTarih.get(p.tarih);
      if (!satir) throw new Error(`createProgram: "${p.tarih}" için oluşturulan study_days satırı bulunamadı.`);
      return satir;
    });

    const gorevPayloadlari = gorevPayloadlariUret(girdi.gunler, gunSatirlariSirali);
    let tasks: StudyTaskRow[] = [];
    if (gorevPayloadlari.length > 0) {
      const { data: taskData, error: tasksError } = await supabase.from("study_tasks").insert(gorevPayloadlari).select();
      if (tasksError) throw tasksError;
      tasks = taskData ?? [];
    }

    return { program, days: gunSatirlariSirali, tasks };
  },

  /**
   * FAZ 6.3 — "Kendi Programımı Oluştur" modu: `createProgram` ile AYNI 3 adımlı deseni
   * (program → günler → görevler) izler, ama girdi `weeklyProgram.ts`'in `HaftalikGun[]`'ü
   * DEĞİL — kullanıcının elle kurduğu `ManuelTaslakGun[]`. Bu yüzden ayrı bir metod: `HaftalikGorev`
   * (weeklyProgram.ts, DOKUNULMUYOR) sadece `{label, dakika}` taşıyor, manuel görevlerin
   * `tur`'unu (Çalışma/Deneme/Tekrar) taşıyamaz — `gorevPayloadlariUret` bu yüzden burada
   * kullanılamıyor, aynı fikirde ama `tur` alanını da yazan kendi (küçük) payload'ı kuruyor.
   * Her günün `butce_dakika`'sı kullanıcının O GÜNE koyduğu görevlerin toplamı (kendi planı
   * zaten kendi hedefi) — `gun_turu` sabit "calisma" (manuel programda gün-seviyesi tür
   * kavramı yok, görev-seviyesi `tur` zaten daha esnek bilgi taşıyor).
   */
  async createManualProgram(girdi: CreateManualProgramInput): Promise<ProgramAgaci> {
    const { data: program, error: programError } = await supabase
      .from("study_programs")
      .insert(
        programPayloadUret({
          userId: girdi.userId,
          track: girdi.track,
          dailyHours: girdi.dailyHours,
          examDate: girdi.examDate,
          kaynakGirdi: null,
          name: girdi.name,
        })
      )
      .select()
      .single();
    if (programError) throw programError;

    const gunPayloadlari: StudyDayInsertPayload[] = girdi.gunler.map((g, i) => ({
      program_id: program.id,
      tarih: isoTarihEkle(girdi.baslangicTarihi, i),
      gun_turu: "calisma",
      butce_dakika: taslakGununToplamDakikasi(g),
      durum: "bekliyor",
    }));

    const { data: days, error: daysError } = await supabase.from("study_days").insert(gunPayloadlari).select();
    if (daysError) throw daysError;

    const gunByTarih = new Map((days ?? []).map((d) => [d.tarih, d]));
    const gunSatirlariSirali = gunPayloadlari.map((p) => {
      const satir = gunByTarih.get(p.tarih);
      if (!satir) throw new Error(`createManualProgram: "${p.tarih}" için oluşturulan study_days satırı bulunamadı.`);
      return satir;
    });

    const gorevPayloadlari = girdi.gunler.flatMap((g, i) =>
      g.gorevler.map((gv, sira) => ({
        day_id: gunSatirlariSirali[i].id,
        sira,
        label: gv.label,
        dakika: gv.dakika,
        section: gv.section ?? null,
        subject_key: gv.subjectKey ?? null,
        topic: gv.topic ?? null,
        tur: gv.tur,
        durum: "bekliyor" as StudyDurumDb,
      }))
    );

    let tasks: StudyTaskRow[] = [];
    if (gorevPayloadlari.length > 0) {
      const { data: taskData, error: tasksError } = await supabase.from("study_tasks").insert(gorevPayloadlari).select();
      if (tasksError) throw tasksError;
      tasks = taskData ?? [];
    }

    return { program, days: gunSatirlariSirali, tasks };
  },

  /** Kullanıcının şu an "aktif" programını (varsa) günleri ve görevleriyle birlikte getirir. */
  async getActiveProgram(userId: string): Promise<ProgramAgaci | null> {
    const { data: program, error: programError } = await supabase
      .from("study_programs")
      .select("*")
      .eq("user_id", userId)
      .eq("durum", "aktif")
      .maybeSingle();
    if (programError) throw programError;
    if (!program) return null;

    const { data: days, error: daysError } = await supabase
      .from("study_days")
      .select("*")
      .eq("program_id", program.id)
      .order("tarih", { ascending: true });
    if (daysError) throw daysError;

    const dayIds = (days ?? []).map((d) => d.id);
    let tasks: StudyTaskRow[] = [];
    if (dayIds.length > 0) {
      const { data: taskData, error: tasksError } = await supabase
        .from("study_tasks")
        .select("*")
        .in("day_id", dayIds)
        .order("sira", { ascending: true });
      if (tasksError) throw tasksError;
      tasks = taskData ?? [];
    }

    return { program, days: days ?? [], tasks };
  },

  /** Bir programı "arsivlendi" olarak işaretler — days/tasks silinmez, sadece programın kendisi pasifleşir. */
  async archiveProgram(programId: string) {
    const { error } = await supabase
      .from("study_programs")
      .update({ durum: "arsivlendi", updated_at: new Date().toISOString() })
      .eq("id", programId);
    if (error) throw error;
  },

  /** Bir programı ve TÜM günlerini/görevlerini kalıcı olarak siler (cascade — bkz. migrations/0013). */
  async deleteProgram(programId: string) {
    const { error } = await supabase.from("study_programs").delete().eq("id", programId);
    if (error) throw error;
  },

  /**
   * FAZ 4.3 — TEK bir `study_tasks` satırının durumunu günceller (PK üzerinden). Toplu
   * (ör. "bugünün tüm görevleri") update BİLEREK yok — checkbox etkileşimi doğası gereği
   * tek bir görevi etkiliyor, "bugünü bitirdim" gibi toplu senaryolar ayrı bir fazın konusu.
   */
  async updateTaskStatus(taskId: string, durum: StudyDurumDb) {
    const { error } = await supabase
      .from("study_tasks")
      .update({ durum, updated_at: new Date().toISOString() })
      .eq("id", taskId);
    if (error) throw error;
  },

  /** FAZ 4.4 — TEK bir `study_days` satırının durumunu günceller (PK üzerinden). */
  async updateDayStatus(dayId: string, durum: StudyDurumDb) {
    const { error } = await supabase
      .from("study_days")
      .update({ durum, updated_at: new Date().toISOString() })
      .eq("id", dayId);
    if (error) throw error;
  },

  /**
   * FAZ 4.4 — "Bugünü Bitirdim": bir günün HENÜZ tamamlanmamış (`bekliyor`/`devam_ediyor`)
   * tüm görevlerini `tamamlandi` yapar. Tek satır değil TOPLU bir update — burada meşru,
   * çünkü "günü bitirdim" doğası gereği o günün TÜM görevlerini kapsıyor (checkbox'ın
   * tekil `updateTaskStatus`'undan farklı bir kullanım senaryosu).
   */
  async bulkCompleteTasks(dayId: string) {
    const { error } = await supabase
      .from("study_tasks")
      .update({ durum: "tamamlandi", updated_at: new Date().toISOString() })
      .eq("day_id", dayId)
      .neq("durum", "tamamlandi");
    if (error) throw error;
  },

  /**
   * FAZ 4.4 — "Bugünü Yapamadım" yeniden planlamasının yazma adımı: bir günün
   * `gun_turu`/`butce_dakika`'sını günceller, eski görevlerini SİLER, yenilerini
   * (`programReplanner.ts`'in hesapladığı `gorevler`) ekler. Payload'lar `programPersistence.ts`'in
   * mapper'ından geliyor — burada manuel obje kurulmuyor.
   */
  async replaceDayTasks(dayId: string, gunTuru: HaftalikGunTuru, butceDakika: number, gorevler: HaftalikGorev[]): Promise<StudyTaskRow[]> {
    const { error: dayError } = await supabase
      .from("study_days")
      .update({ gun_turu: gunTuru, butce_dakika: butceDakika, updated_at: new Date().toISOString() })
      .eq("id", dayId);
    if (dayError) throw dayError;

    const { error: deleteError } = await supabase.from("study_tasks").delete().eq("day_id", dayId);
    if (deleteError) throw deleteError;

    const gorevPayloadlari = gorevPayloadlariTekGunIcinUret(dayId, gorevler);
    if (gorevPayloadlari.length === 0) return [];

    const { data, error: insertError } = await supabase.from("study_tasks").insert(gorevPayloadlari).select();
    if (insertError) throw insertError;
    return data ?? [];
  },

  /**
   * FAZ 6.1 — bir görevi başka bir güne taşır (`day_id`+`sira` güncellenir). `yeniSira`
   * çağıran tarafça (`programEditor.sonrakiSiraDegeri`) zaten hesaplanmış gelir — bu
   * fonksiyon ekstra bir okuma yapmaz, sadece yazar. Kaynak günün sıra boşluğunu kapatmak
   * çağıran tarafın ayrıca `updateTaskSiralari` çağırmasıyla olur (bkz. useKocProgramiState.ts).
   * NOT: `study_days.butce_dakika` BİLEREK değiştirilmez — o alan weeklyProgram.ts'in
   * belirlediği hedef kapasiteyi temsil eder (bkz. `programEditor.gunButceUyarisi`); günün
   * GERÇEK toplam süresi zaten `study_tasks` üzerinden canlı hesaplanıyor, ayrıca DB'de
   * tekrar saklanmıyor (bkz. programIstatistikleri.ts, tek doğruluk kaynağı ilkesi).
   */
  async moveTask(taskId: string, hedefDayId: string, yeniSira: number): Promise<StudyTaskRow> {
    const { data, error } = await supabase
      .from("study_tasks")
      .update({ day_id: hedefDayId, sira: yeniSira, updated_at: new Date().toISOString() })
      .eq("id", taskId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * FAZ 6.1 — bir günün görev listesini (taşıma/silme sonrası boşluk kapatma) toplu sıra
   * günceller. `guncellemeler` zaten saf `programEditor.siraNumaralariniYenidenHesapla`'dan
   * gelir — burada tekrar hesaplama YAPILMAZ, sadece yazılır. Satır sayısı küçük (bir
   * günün görevleri, tipik 3-6) olduğu için tek tek update yeterli.
   */
  async updateTaskSiralari(guncellemeler: SiraGuncelleme[]): Promise<void> {
    for (const g of guncellemeler) {
      const { error } = await supabase.from("study_tasks").update({ sira: g.sira, updated_at: new Date().toISOString() }).eq("id", g.id);
      if (error) throw error;
    }
  },

  /** FAZ 6.1 — tek bir `study_tasks` satırını kalıcı olarak siler. */
  async deleteTask(taskId: string): Promise<void> {
    const { error } = await supabase.from("study_tasks").delete().eq("id", taskId);
    if (error) throw error;
  },

  /**
   * FAZ 6.1 — kullanıcının manuel eklediği bir görevi kaydeder. `section`/`subject_key`/`topic`
   * OPSİYONEL: kullanıcı bir ders+konu seçtiyse dolu gelir (bkz. ProgramStep.tsx'teki ders/konu
   * seçici — `plan` prop'undan, weeklyProgram.ts'e dokunmadan), tamamen serbest başlıkta hepsi
   * null kalır. `sira` çağıran tarafça (`programEditor.sonrakiSiraDegeri`) hesaplanmış gelir.
   */
  async addTask(
    dayId: string,
    girdi: {
      label: string;
      dakika: number;
      tur: StudyDayTuruDb | null;
      sira: number;
      section?: ExamSectionDb | null;
      subjectKey?: string | null;
      topic?: string | null;
    }
  ): Promise<StudyTaskRow> {
    const { data, error } = await supabase
      .from("study_tasks")
      .insert({
        day_id: dayId,
        sira: girdi.sira,
        label: girdi.label,
        dakika: girdi.dakika,
        tur: girdi.tur,
        section: girdi.section ?? null,
        subject_key: girdi.subjectKey ?? null,
        topic: girdi.topic ?? null,
        durum: "bekliyor",
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /** FAZ 6.1 — bir görevin süresini (dakika) günceller. */
  async updateTaskDuration(taskId: string, dakika: number): Promise<void> {
    const { error } = await supabase.from("study_tasks").update({ dakika, updated_at: new Date().toISOString() }).eq("id", taskId);
    if (error) throw error;
  },

  /**
   * FAZ 6.2 — kullanıcının TÜM programlarını (aktif + arşivlenmiş) günleri/görevleriyle
   * birlikte getirir — `getActiveProgram`'ın çoklu-program karşılığı. `created_at`'a göre
   * en yeni önce sıralanır. Program Geçmişi ekranı DIŞINDA hiçbir yerde kullanılmaz.
   */
  async getAllPrograms(userId: string): Promise<ProgramAgaci[]> {
    const { data: programs, error: programsError } = await supabase
      .from("study_programs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (programsError) throw programsError;
    if (!programs || programs.length === 0) return [];

    const programIds = programs.map((p) => p.id);
    const { data: days, error: daysError } = await supabase
      .from("study_days")
      .select("*")
      .in("program_id", programIds)
      .order("tarih", { ascending: true });
    if (daysError) throw daysError;

    const dayIds = (days ?? []).map((d) => d.id);
    let tasks: StudyTaskRow[] = [];
    if (dayIds.length > 0) {
      const { data: taskData, error: tasksError } = await supabase
        .from("study_tasks")
        .select("*")
        .in("day_id", dayIds)
        .order("sira", { ascending: true });
      if (tasksError) throw tasksError;
      tasks = taskData ?? [];
    }

    return programs.map((program) => {
      const programGunleri = (days ?? []).filter((d) => d.program_id === program.id);
      const gunIdSeti = new Set(programGunleri.map((d) => d.id));
      return { program, days: programGunleri, tasks: tasks.filter((t) => gunIdSeti.has(t.day_id)) };
    });
  },

  /**
   * FAZ 6.2 — arşivdeki bir programı yeniden "aktif" yapar. `study_programs_one_active_per_user`
   * kısmi unique index'i (bkz. migrations/0013) yüzünden ÖNCE varsa mevcut aktif programı
   * arşivlemek gerekiyor — bu yüzden burada da `archiveProgram`'ın aynısı tekrar
   * uygulanıyor (kendi kendine çağrı, kod tekrarı değil).
   */
  async activateProgram(userId: string, programId: string): Promise<void> {
    const { data: mevcutAktif, error: aktifError } = await supabase
      .from("study_programs")
      .select("id")
      .eq("user_id", userId)
      .eq("durum", "aktif")
      .maybeSingle();
    if (aktifError) throw aktifError;

    if (mevcutAktif && mevcutAktif.id !== programId) {
      const { error: arsivError } = await supabase
        .from("study_programs")
        .update({ durum: "arsivlendi", updated_at: new Date().toISOString() })
        .eq("id", mevcutAktif.id);
      if (arsivError) throw arsivError;
    }

    const { error } = await supabase
      .from("study_programs")
      .update({ durum: "aktif", updated_at: new Date().toISOString() })
      .eq("id", programId);
    if (error) throw error;
  },

  /**
   * FAZ 6.2 — bir programın günlerini/görevlerini AYNEN yeni bir programa kopyalar ve onu
   * aktif yapar (eski aktif program otomatik arşivlenir — `activateProgram` ile aynı kural).
   * Yeni bir üretim algoritması YOK: sadece var olan `study_days`/`study_tasks` satırları
   * okunup yeni `program_id`/`day_id` ile tekrar insert ediliyor. Kopyalanan günlerin/görevlerin
   * `durum`'u bilerek "bekliyor"a sıfırlanır (kopya, "baştan başlanacak" yeni bir program
   * olarak düşünülüyor — tamamlanmış işaretlerle kopyalamak kullanıcıyı yanıltır).
   */
  async duplicateProgram(userId: string, programId: string): Promise<ProgramAgaci> {
    const { data: kaynakProgram, error: programError } = await supabase
      .from("study_programs")
      .select("*")
      .eq("id", programId)
      .single();
    if (programError) throw programError;

    const { data: kaynakGunler, error: gunlerError } = await supabase
      .from("study_days")
      .select("*")
      .eq("program_id", programId)
      .order("tarih", { ascending: true });
    if (gunlerError) throw gunlerError;

    const kaynakGunIdleri = (kaynakGunler ?? []).map((d) => d.id);
    let kaynakGorevler: StudyTaskRow[] = [];
    if (kaynakGunIdleri.length > 0) {
      const { data: gorevData, error: gorevlerError } = await supabase
        .from("study_tasks")
        .select("*")
        .in("day_id", kaynakGunIdleri)
        .order("sira", { ascending: true });
      if (gorevlerError) throw gorevlerError;
      kaynakGorevler = gorevData ?? [];
    }

    const { data: mevcutAktif, error: aktifError } = await supabase
      .from("study_programs")
      .select("id")
      .eq("user_id", userId)
      .eq("durum", "aktif")
      .maybeSingle();
    if (aktifError) throw aktifError;
    if (mevcutAktif) {
      const { error: arsivError } = await supabase
        .from("study_programs")
        .update({ durum: "arsivlendi", updated_at: new Date().toISOString() })
        .eq("id", mevcutAktif.id);
      if (arsivError) throw arsivError;
    }

    const { data: yeniProgram, error: yeniProgramError } = await supabase
      .from("study_programs")
      .insert({
        user_id: userId,
        track: kaynakProgram.track,
        daily_hours: kaynakProgram.daily_hours,
        exam_date: kaynakProgram.exam_date,
        durum: "aktif",
        kaynak_girdi: kaynakProgram.kaynak_girdi,
        name: kaynakProgram.name ? `${kaynakProgram.name} (Kopya)` : null,
        notes: kaynakProgram.notes,
      })
      .select()
      .single();
    if (yeniProgramError) throw yeniProgramError;

    if ((kaynakGunler ?? []).length === 0) {
      return { program: yeniProgram, days: [], tasks: [] };
    }

    const yeniGunPayloadlari: StudyDayInsertPayload[] = (kaynakGunler ?? []).map((d) => ({
      program_id: yeniProgram.id,
      tarih: d.tarih,
      gun_turu: d.gun_turu,
      butce_dakika: d.butce_dakika,
      durum: "bekliyor",
    }));
    const { data: yeniGunler, error: yeniGunlerError } = await supabase.from("study_days").insert(yeniGunPayloadlari).select();
    if (yeniGunlerError) throw yeniGunlerError;

    const gunByTarih = new Map((yeniGunler ?? []).map((d) => [d.tarih, d]));
    const yeniGunlerSirali = yeniGunPayloadlari.map((p) => {
      const satir = gunByTarih.get(p.tarih);
      if (!satir) throw new Error(`duplicateProgram: "${p.tarih}" için oluşturulan study_days satırı bulunamadı.`);
      return satir;
    });
    const eskiGunIdToYeniGun = new Map((kaynakGunler ?? []).map((d, i) => [d.id, yeniGunlerSirali[i]]));

    const yeniGorevPayloadlari = kaynakGorevler.map((gv) => ({
      day_id: eskiGunIdToYeniGun.get(gv.day_id)!.id,
      sira: gv.sira,
      label: gv.label,
      dakika: gv.dakika,
      section: gv.section,
      subject_key: gv.subject_key,
      topic: gv.topic,
      tur: gv.tur,
      durum: "bekliyor" as StudyDurumDb,
    }));

    let yeniGorevler: StudyTaskRow[] = [];
    if (yeniGorevPayloadlari.length > 0) {
      const { data: gorevData, error: gorevError } = await supabase.from("study_tasks").insert(yeniGorevPayloadlari).select();
      if (gorevError) throw gorevError;
      yeniGorevler = gorevData ?? [];
    }

    return { program: yeniProgram, days: yeniGunlerSirali, tasks: yeniGorevler };
  },

  /** FAZ 7.1 — bir programın adını günceller. Boş string `null`'a çevrilir (silme = "otomatik isme dön"). */
  async updateProgramName(programId: string, name: string): Promise<void> {
    const temiz = name.trim();
    const { error } = await supabase
      .from("study_programs")
      .update({ name: temiz ? temiz : null, updated_at: new Date().toISOString() })
      .eq("id", programId);
    if (error) throw error;
  },

  /** FAZ 7.2 — bir programın kişisel notunu günceller (debounce'lı otomatik kayıt, bkz.
   * ProgramDetayModal.tsx). Boş string `null`'a çevrilir. */
  async updateProgramNotes(programId: string, notes: string): Promise<void> {
    const temiz = notes.trim();
    const { error } = await supabase
      .from("study_programs")
      .update({ notes: temiz ? temiz : null, updated_at: new Date().toISOString() })
      .eq("id", programId);
    if (error) throw error;
  },
};
