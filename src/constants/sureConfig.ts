import { EXAM_SESSIONS } from "@/constants/examSessions";

/**
 * Haftalık çalışma programındaki her görev türünün tahmini süresi (dakika).
 * Tek bir yerde toplanır ki ileride kalibre etmek (ör. gerçek kullanım
 * verisiyle) kolay olsun — bkz. utils/weeklyProgram.ts.
 */
export const SURE_SABITLERI = {
  /** Bir "{ders} — konu çalışması" bloğunun taban süresi (günlük bütçe tam karşılıyorsa). */
  konuCalismaTabanDk: 90,
  /** Günlük bütçe fazlaysa konu çalışması bu süreye kadar uzatılır (soru sayısı şişirilmez). */
  konuCalismaMaksDk: 210,
  /**
   * Sabit "30 Paragraf + 20 Problem" görevi — bütçeye göre büyümez, sadece
   * bütçe yetmezse tamamen düşer. Süre, soru başına ortalama okuma+çözme
   * süresinden hesaplandı: paragraf ~1,5 dk/soru (30×1,5=45), problem
   * ~1,5 dk/soru (20×1,5=30) → toplam ~75 dk. Eski değer (30 dk, ~0,6
   * dk/soru) gerçekçi değildi.
   */
  paragrafProblemDk: 75,
  /** Deneme sonrası analiz + yanlış inceleme bloğu. */
  denemeAnaliziDk: 45,
  /** Pazar günü genel tekrar bloğu. */
  tekrarGunuDk: 120,
  /** Bir görevin alabileceği en küçük anlamlı süre; bunun altına düşecekse görev tamamen kaldırılır. */
  minGorevDk: 30,
  /**
   * FAZ 7.2 — "Okula/derse gidiyorum" işaretliyse haftalık TOPLAM bütçe aynı kalır, sadece
   * günlere dağılımı değişir: hafta içi (5 gün) × `haftaIciKatsayisi`, hafta sonu (2 gün) ×
   * `haftaSonuKatsayisi`. Toplamın korunması için 5×haftaIci + 2×haftaSonu = 7 olmalı —
   * 5×0.8 + 2×1.5 = 7 ✓ (bkz. utils/weeklyProgram.ts `butceFor`, DOKUNULMADI dışında tek
   * kullanım yeri). Okula gitmiyorsa (`okulaGidiyor=false`) hiçbir katsayı uygulanmaz,
   * her gün eskisi gibi `dailyHours`.
   */
  haftaIciKatsayisi: 0.8,
  /** "Okula/derse gidiyorum" işaretliyse hafta sonu bütçesi = günlük bütçe × bu katsayı. */
  haftaSonuKatsayisi: 1.5,
} as const;

/** TYT/AYT tam süreli deneme dakikaları — ÖSYM'nin gerçek sınav formatından (bkz. constants/examSessions.ts). */
export const DENEME_SURESI_DK: Record<"TYT" | "AYT", number> = {
  TYT: EXAM_SESSIONS.find((s) => s.key === "tyt")!.durationMin,
  AYT: EXAM_SESSIONS.find((s) => s.key === "ayt")!.durationMin,
};
