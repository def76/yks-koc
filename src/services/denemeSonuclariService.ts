import { supabase } from "@/supabase/client";
import type { DenemeSonucRow, ExamSectionDb, TrackKeyDb } from "@/supabase/types";

export interface DenemeSonucInput {
  userId: string;
  examSection: ExamSectionDb;
  track: TrackKeyDb | null;
  denemeAdi: string | null;
  yayin: string | null;
  enteredOn: string;
  netler: Record<string, number>;
  tytEslesId?: number | null;
}

export const denemeSonuclariService = {
  async list(userId: string): Promise<DenemeSonucRow[]> {
    const { data, error } = await supabase
      .from("deneme_sonuclari")
      .select("*")
      .eq("user_id", userId)
      .order("entered_on", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async add({ userId, examSection, track, denemeAdi, yayin, enteredOn, netler, tytEslesId }: DenemeSonucInput) {
    const { error } = await supabase.from("deneme_sonuclari").insert({
      user_id: userId,
      exam_section: examSection,
      track,
      deneme_adi: denemeAdi,
      yayin,
      entered_on: enteredOn,
      tyt_esles_id: tytEslesId ?? null,
      netler,
    });
    if (error) throw error;
  },

  async remove(id: number) {
    const { error } = await supabase.from("deneme_sonuclari").delete().eq("id", id);
    if (error) throw error;
  },
};
