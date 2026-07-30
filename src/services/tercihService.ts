import { supabase } from "@/supabase/client";
import type { TercihRow } from "@/supabase/types";
import type { TercihItem } from "@/types/tercih";

function rowToItem(row: TercihRow): TercihItem {
  return {
    id: row.kilavuz_kodu,
    name: row.universite ?? "",
    city: row.il ?? "",
    type: row.universite_turu === "DEVLET" ? "Devlet" : "Vakıf",
    dept: row.program ?? "",
    puanTuru: row.puan_turu ?? "",
    approxRank: row.approx_rank,
    live: true,
  };
}

export const tercihService = {
  async list(userId: string): Promise<TercihItem[]> {
    const { data, error } = await supabase.from("tercih_list").select("*").eq("user_id", userId).order("position", { ascending: true });
    if (error) throw error;
    return (data ?? []).map(rowToItem);
  },

  async add(userId: string, item: TercihItem, position: number) {
    const { error } = await supabase.from("tercih_list").upsert(
      {
        user_id: userId,
        kilavuz_kodu: item.id,
        universite: item.name,
        program: item.dept,
        il: item.city,
        universite_turu: item.type === "Devlet" ? "DEVLET" : "VAKIF",
        puan_turu: item.puanTuru,
        approx_rank: item.approxRank,
        position,
      },
      { onConflict: "user_id,kilavuz_kodu" }
    );
    if (error) throw error;
  },

  async remove(userId: string, kilavuzKodu: string) {
    const { error } = await supabase.from("tercih_list").delete().eq("user_id", userId).eq("kilavuz_kodu", kilavuzKodu);
    if (error) throw error;
  },

  async reorder(userId: string, orderedIds: string[]) {
    await Promise.all(
      orderedIds.map((id, index) => supabase.from("tercih_list").update({ position: index }).eq("user_id", userId).eq("kilavuz_kodu", id))
    );
  },
};
