import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";
import { deriveLegacyAytNet } from "@/utils/netCombine";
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
 * Programı'ndaki konu listeleriyle aynı ders gruplarına (ör. AYT'de
 * edebiyat+tarih1+cografya1 -> "Edebiyat - Sosyal 1") toplar — ayrı bir
 * konu listesi tutulmaz, aynı TYT_SUBJECTS/TRACKS verisi kullanılır.
 * `deriveLegacyAytNet` net toplamak için yazılmıştı ama sayı toplama
 * mantığı (ham anahtar -> birleşik anahtar toplamı) yanlış sayıları için
 * de birebir geçerli.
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
  const gruplanmis = deriveLegacyAytNet(t, yanlisSayilari);
  return TRACKS[t].subjects
    .filter((s) => (gruplanmis[s.key] ?? 0) > 0)
    .map((s) => ({ key: s.key, label: s.label, yanlisSayisi: Math.round(gruplanmis[s.key] ?? 0), topics: s.topics }));
}
