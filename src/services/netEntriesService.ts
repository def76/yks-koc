import { supabase } from "@/supabase/client";
import type { NetEntryRow, ExamSectionDb } from "@/supabase/types";

export interface NetEntryInput {
  userId: string;
  examSection: ExamSectionDb;
  subjectKey: string;
  net: number;
  dogru?: number | null;
  yanlis?: number | null;
  isTarget?: boolean;
}

export const netEntriesService = {
  async list(userId: string): Promise<NetEntryRow[]> {
    const { data, error } = await supabase
      .from("net_entries")
      .select("*")
      .eq("user_id", userId)
      .order("entered_on", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  /** Deneme Analizcim sayfası için: hedef olmayan TÜM geçmiş satırları (en son'a
   * indirgemeden), belirtilen tarihten itibaren, artan tarih sırasıyla. */
  async history(userId: string, sinceDateIso: string): Promise<NetEntryRow[]> {
    const { data, error } = await supabase
      .from("net_entries")
      .select("*")
      .eq("user_id", userId)
      .eq("is_target", false)
      .gte("entered_on", sinceDateIso)
      .order("entered_on", { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  async upsert({ userId, examSection, subjectKey, net, dogru = null, yanlis = null, isTarget = false }: NetEntryInput) {
    const enteredOn = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("net_entries").upsert(
      {
        user_id: userId,
        exam_section: examSection,
        subject_key: subjectKey,
        net,
        dogru,
        yanlis,
        is_target: isTarget,
        entered_on: enteredOn,
      },
      { onConflict: "user_id,exam_section,subject_key,is_target,entered_on" }
    );
    if (error) throw error;
  },

  /** Kullanıcının Koç Programı'nda kayıtlı TÜM şu anki/hedef netlerini siler. */
  async deleteAll(userId: string) {
    const { error } = await supabase.from("net_entries").delete().eq("user_id", userId);
    if (error) throw error;
  },
};

/** En son girilen (tarihe bakılmaksızın) değeri her (bölüm, ders, hedef mi) için tekilleştirir. */
export function latestNetsBySubject(rows: NetEntryRow[]) {
  const map = new Map<string, NetEntryRow>();
  for (const row of rows) {
    const key = `${row.exam_section}:${row.subject_key}:${row.is_target}`;
    const existing = map.get(key);
    if (!existing || existing.entered_on < row.entered_on) {
      map.set(key, row);
    }
  }
  return map;
}
