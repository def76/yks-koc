import { supabase } from "@/supabase/client";
import type { StudyDayRow, StudyDurumDb, StudyProgramRow, StudyTaskRow, TrackKeyDb } from "@/supabase/types";
import type { HaftalikGorev, HaftalikGun, HaftalikGunTuru } from "@/utils/weeklyProgram";
import {
  gorevPayloadlariTekGunIcinUret,
  gorevPayloadlariUret,
  gunPayloadlariUret,
  programPayloadUret,
} from "@/utils/programPersistence";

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
}

export interface ProgramAgaci {
  program: StudyProgramRow;
  days: StudyDayRow[];
  tasks: StudyTaskRow[];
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
};
