import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";
import type { TrackKey, TopicRef } from "@/types/track";
import type { ExamSectionDb } from "@/supabase/types";

export interface YanlisGrup {
  key: string;
  label: string;
  yanlisSayisi: number;
  topics: TopicRef[];
}

export function toplamYanlis(yanlisSayilari: Record<string, number> | null | undefined): number {
  if (!yanlisSayilari) return 0;
  return Object.values(yanlisSayilari).reduce((a, b) => a + b, 0);
}

/**
 * Ham ders bazında (dogruYanlis girişindeki) yanlış sayılarını, Koç
 * Programı'ndaki konu listeleriyle aynı ders gruplarına eşler — ayrı bir
 * konu listesi tutulmaz, aynı TYT_SUBJECTS/TRACKS verisi kullanılır.
 * `TRACKS[track].subjects` artık (Adım 3 granülerleştirmesinden sonra) net
 * girişiyle birebir aynı ham ders anahtarlarını kullandığı için ek bir
 * dönüşüme gerek yok.
 */
export function resolveYanlisGruplari(
  examSection: ExamSectionDb,
  track: TrackKey | null,
  yanlisSayilari: Record<string, number>
): YanlisGrup[] {
  if (examSection === "TYT") {
    return TYT_SUBJECTS.filter((s) => (yanlisSayilari[s.key] ?? 0) > 0).map((s) => ({
      key: s.key,
      label: s.label,
      yanlisSayisi: yanlisSayilari[s.key] ?? 0,
      topics: s.topics,
    }));
  }

  const t = track ?? "sayisal";
  return TRACKS[t].subjects
    .filter((s) => (yanlisSayilari[s.key] ?? 0) > 0)
    .map((s) => ({ key: s.key, label: s.label, yanlisSayisi: Math.round(yanlisSayilari[s.key] ?? 0), topics: s.topics }));
}
