// Elle yazılmış Supabase tablo tipleri. Supabase CLI kurulduğunda
// `supabase gen types typescript` ile otomatik üretilecek karşılığıyla
// değiştirilebilir; şimdilik supabase/migrations/0001_init.sql ile senkron
// tutuluyor.
export type TrackKeyDb = "sayisal" | "ea" | "sozel" | "dil";
export type ThemeDb = "dark" | "light";
export type MonthsLeftDb = "<3" | "3-6" | "6-9" | "9+";
export type ExamSectionDb = "TYT" | "AYT";
export type TopicStatusDb = "baslanmadi" | "devam_ediyor" | "tamamlandi";
export type GoalKindDb = "daily" | "weekly";
export type GoalMetricDb = "sure_dakika" | "soru_sayisi";

export interface ProfileRow {
  id: string;
  display_name: string | null;
  theme: ThemeDb;
  track: TrackKeyDb;
  exam_date: string;
  daily_hours: number;
  months_left: MonthsLeftDb;
  show_targets: boolean;
  diploma_notu: number | null;
  daha_once_yerlesti: boolean;
  avatar_emoji: string | null;
  avatar_url: string | null;
  selected_badge_code: string | null;
  tyt_hedef_net: number | null;
  ayt_hedef_net: number | null;
  net_aktarimi_aktif: boolean;
  tyt_simdi_net: number | null;
  ayt_simdi_net: number | null;
  created_at: string;
  updated_at: string;
}

export interface NetEntryRow {
  id: number;
  user_id: string;
  exam_section: ExamSectionDb;
  subject_key: string;
  dogru: number | null;
  yanlis: number | null;
  net: number;
  is_target: boolean;
  entered_on: string;
  created_at: string;
}

export interface TercihRow {
  id: number;
  user_id: string;
  kilavuz_kodu: string;
  universite: string | null;
  program: string | null;
  il: string | null;
  universite_turu: string | null;
  puan_turu: string | null;
  approx_rank: number | null;
  position: number;
  created_at: string;
}

export interface TopicProgressRow {
  id: number;
  user_id: string;
  exam_section: ExamSectionDb;
  subject_key: string;
  topic: string;
  status: TopicStatusDb;
  completed_at: string;
}

export interface GoalRow {
  id: number;
  user_id: string;
  kind: GoalKindDb;
  metric: GoalMetricDb;
  target_value: number;
  period_start: string;
  created_at: string;
}

export interface StudySessionRow {
  id: number;
  user_id: string;
  subject_key: string;
  duration_minutes: number | null;
  question_count: number | null;
  session_date: string;
  created_at: string;
}

export interface BadgeRow {
  id: number;
  code: string;
  label: string;
  description: string | null;
  icon: string | null;
}

export interface UserBadgeRow {
  id: number;
  user_id: string;
  badge_id: number;
  earned_at: string;
}

export type StudyProgramDurumDb = "aktif" | "arsivlendi";
export type StudyDayTuruDb = "calisma" | "deneme" | "tekrar";
/** study_days.durum ve study_tasks.durum aynı 4 durumu paylaşır (bkz. src/supabase/migrations/0013_study_programs.sql). */
export type StudyDurumDb = "bekliyor" | "devam_ediyor" | "tamamlandi" | "atlanildi";

export interface StudyProgramRow {
  id: string;
  user_id: string;
  track: TrackKeyDb;
  daily_hours: number;
  exam_date: string;
  durum: StudyProgramDurumDb;
  kaynak_girdi: Record<string, unknown> | null;
  /** FAZ 7.1 — kullanıcının verdiği program adı; boşsa UI otomatik isim üretir (bkz.
   * programGecmisiYardimci.programAdiUret). Nullable — eski kayıtlarda hep null. */
  name: string | null;
  /** FAZ 7.2 — kişisel serbest metin not. Nullable — eski kayıtlarda hep null. */
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudyDayRow {
  id: string;
  program_id: string;
  tarih: string;
  gun_turu: StudyDayTuruDb;
  butce_dakika: number;
  durum: StudyDurumDb;
  created_at: string;
  updated_at: string;
}

export interface StudyTaskRow {
  id: string;
  day_id: string;
  sira: number;
  label: string;
  dakika: number;
  section: ExamSectionDb | null;
  subject_key: string | null;
  topic: string | null;
  durum: StudyDurumDb;
  /** FAZ 6.1 — sadece manuel eklenen görevlerde dolu; weeklyProgram.ts'in ürettiği
   * görevlerde her zaman null (bkz. migrations/0014). */
  tur: StudyDayTuruDb | null;
  created_at: string;
  updated_at: string;
}

export interface DenemeSonucRow {
  id: number;
  user_id: string;
  exam_section: ExamSectionDb;
  track: TrackKeyDb | null;
  deneme_adi: string | null;
  yayin: string | null;
  entered_on: string;
  tyt_esles_id: number | null;
  netler: Record<string, number>;
  yanlis_sayilari: Record<string, number> | null;
  konu_yanlislari: Record<string, Record<string, number>> | null;
  created_at: string;
}

export type Database = {
  public: {
    Tables: {
      profiles: { Row: ProfileRow; Insert: Partial<ProfileRow> & { id: string }; Update: Partial<ProfileRow>; Relationships: [] };
      net_entries: {
        Row: NetEntryRow;
        Insert: Omit<NetEntryRow, "id" | "created_at">;
        Update: Partial<NetEntryRow>;
        Relationships: [];
      };
      tercih_list: { Row: TercihRow; Insert: Omit<TercihRow, "id" | "created_at">; Update: Partial<TercihRow>; Relationships: [] };
      topic_progress: {
        Row: TopicProgressRow;
        Insert: Omit<TopicProgressRow, "id" | "completed_at">;
        Update: Partial<TopicProgressRow>;
        Relationships: [];
      };
      goals: { Row: GoalRow; Insert: Omit<GoalRow, "id" | "created_at">; Update: Partial<GoalRow>; Relationships: [] };
      study_sessions: {
        Row: StudySessionRow;
        Insert: Omit<StudySessionRow, "id" | "created_at">;
        Update: Partial<StudySessionRow>;
        Relationships: [];
      };
      badges: { Row: BadgeRow; Insert: Omit<BadgeRow, "id">; Update: Partial<BadgeRow>; Relationships: [] };
      user_badges: {
        Row: UserBadgeRow;
        Insert: Omit<UserBadgeRow, "id" | "earned_at">;
        Update: Partial<UserBadgeRow>;
        Relationships: [];
      };
      deneme_sonuclari: {
        Row: DenemeSonucRow;
        Insert: Omit<DenemeSonucRow, "id" | "created_at">;
        Update: Partial<DenemeSonucRow>;
        Relationships: [];
      };
      study_programs: {
        Row: StudyProgramRow;
        Insert: Omit<StudyProgramRow, "id" | "created_at" | "updated_at">;
        Update: Partial<StudyProgramRow>;
        Relationships: [];
      };
      study_days: {
        Row: StudyDayRow;
        Insert: Omit<StudyDayRow, "id" | "created_at" | "updated_at">;
        Update: Partial<StudyDayRow>;
        Relationships: [];
      };
      study_tasks: {
        Row: StudyTaskRow;
        // `tur` opsiyonel: weeklyProgram.ts kaynaklı mevcut payload üreticileri
        // (programPersistence.ts) bu alanı hiç göndermiyor — DB'de nullable olduğu
        // için (bkz. migrations/0014) atlanınca otomatik NULL yazılır.
        Insert: Omit<StudyTaskRow, "id" | "created_at" | "updated_at" | "tur"> & { tur?: StudyDayTuruDb | null };
        Update: Partial<StudyTaskRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
