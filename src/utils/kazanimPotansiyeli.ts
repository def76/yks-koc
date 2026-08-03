import { estimateTopicImportance, estimateTopicDuration, konuIdsForTopic } from "@/utils/topicDurations";
import { konuPrereqHubSayisi } from "@/utils/onkosulKontrolu";
import type { TopicStatusDb } from "@/supabase/types";

/**
 * FAZ 3.3 — Kazanım Potansiyeli Motoru.
 *
 * "Bu konuyu şimdi çalışırsam ne kadar kazanç sağlarım?" sorusuna 0-100 arası,
 * AÇIKLANABİLİR (breakdown'lu) bir skorla cevap verir. Henüz bir net tahmini
 * DEĞİL — yeterli gerçek kullanıcı verisi (bkz. rapor madde 5) birikene kadar
 * göreli/açıklayıcı bir sinyal olarak kullanılmalı.
 *
 * FAZ 3.2'deki Konu Öncelik Skoru'ndan (`konuOncelikSkoru.ts`) BAĞIMSIZDIR —
 * ondan import ETMEZ, sadece aynı alt-katman veri kaynaklarını (topicDurations,
 * onkosulKontrolu) paylaşır. İkisi birlikte de, ayrı ayrı da kullanılabilir.
 *
 * `difficulty` burada da (FAZ 3.2'deki gibi) bilerek ana belirleyici değil —
 * günlük süre tavanını (weeklyProgram.ts, FAZ 2) tek başına belirlemeye devam
 * ediyor, ayrı bir skora tekrar karıştırılmıyor.
 */

/** Bileşen ağırlıkları — TEK yer, toplamı 1.00. Değiştirilecekse sadece burası. */
const AGIRLIKLAR = {
  importance: 0.35,
  efficiency: 0.2,
  prerequisiteHub: 0.2,
  progress: 0.15,
  mistakes: 0.1,
} as const;

/** Ham değerleri [0,1]'e ölçeklemek için kullanılan referans tavanlar — TEK yer. */
const NORMALIZASYON_SINIRLARI = {
  /** data/konular.json importance skalası 1-5. */
  importance: 5,
  /** importance/dakika referans tavanı — kısa+önemli konularda gözlenen üst uçtan (bkz. rapor). */
  efficiency: 0.3,
  /** FAZ 3.1 denetiminde gözlenen en yüksek prerequisite-hub değeri (tyt-mat-temel-kavramlar). */
  prerequisiteHub: 12,
} as const;

/** baslanmadi/devam_ediyor/tamamlandi → kalan "kazanım alanı". Tamamlanmış bir konuda
 * (yanlış işaretlenmediği sürece) kazanılacak pek bir şey kalmamış demektir. */
const PROGRESS_KAZANIM_PUANI: Record<TopicStatusDb, number> = {
  baslanmadi: 1,
  devam_ediyor: 0.5,
  tamamlandi: 0,
};

/** Zorunlu önkoşulları tamamlanmamış bir konu TEORİK olarak hâlâ hesaplanır (motor bunu bir
 * filtre olarak kullanmaz — filtreleme onkosulKontrolu.ts'nin sorumluluğunda kalır) ama
 * pratikte şimdi çalışılması önerilmediği için toplam skor bu sabitle aşağı çekilir. */
const ZORUNLU_HAZIR_DEGIL_CARPANI = 0.3;

export interface KazanimPotansiyeliGirdisi {
  section: "TYT" | "AYT";
  subjectKey: string;
  topicName: string;
  status: TopicStatusDb;
  /** Bu konu bir denemede yanlış çıktı diye işaretlendi mi (bkz. useKocProgramiState'teki
   * yanlisKonular) — tamamlandı işaretlense bile gerçek bir eksik olduğunu gösterir. */
  isYanlis: boolean;
  /** Zorunlu önkoşullar tamamlanmış mı (bkz. onkosulKontrolu.onkosullarTamamlandiMi). Motor
   * bunu KENDİSİ hesaplamaz — getStatus callback'ine bağımlı olmasın, saf kalsın diye çağıran
   * taraf sağlar. */
  requiredPrereqsMet: boolean;
}

export interface KazanimPotansiyeliBreakdown {
  importance: number;
  efficiency: number;
  prerequisiteHub: number;
  progress: number;
  mistakes: number;
}

export interface KazanimPotansiyeliSonucu {
  /** 0-100. breakdown değerlerinin toplamına eşittir (yuvarlama breakdown seviyesinde yapılır). */
  score: number;
  breakdown: KazanimPotansiyeliBreakdown;
}

function clamp01(deger: number): number {
  return Math.min(1, Math.max(0, deger));
}

/** Bir dagilim konusunun konular.json id'leri üzerinden hub değeri — çok parçalı gruplarda
 * MAKSİMUM alınır (estimateTopicDifficulty/Importance ile aynı gerekçe, bkz. topicDurations.ts). */
function konuHubDegeriHesapla(section: "TYT" | "AYT", subjectKey: string, topicName: string): number {
  const idler = konuIdsForTopic(section, subjectKey, topicName);
  if (idler.length === 0) return 0;
  return Math.max(...idler.map((id) => konuPrereqHubSayisi(id)));
}

/**
 * Tek bir konu için kazanım potansiyeli skoru ve bileşen kırılımını hesaplar.
 * Saf fonksiyon: aynı girdi için her zaman aynı sonucu üretir (alt katmandaki
 * data/konular.json ve data/konu-onkosullari.json sabit veridir).
 */
export function kazanimPotansiyeliHesapla(girdi: KazanimPotansiyeliGirdisi): KazanimPotansiyeliSonucu {
  const importanceHam = estimateTopicImportance(girdi.section, girdi.subjectKey, girdi.topicName) ?? 0;
  const dakika = estimateTopicDuration(girdi.section, girdi.subjectKey, girdi.topicName).toplamSaniye / 60;
  const efficiencyHam = dakika > 0 ? importanceHam / dakika : 0;
  const hubHam = konuHubDegeriHesapla(girdi.section, girdi.subjectKey, girdi.topicName);
  const progressHam = PROGRESS_KAZANIM_PUANI[girdi.status];
  const mistakesHam = girdi.isYanlis ? 1 : 0;

  const importanceNorm = clamp01(importanceHam / NORMALIZASYON_SINIRLARI.importance);
  const efficiencyNorm = clamp01(efficiencyHam / NORMALIZASYON_SINIRLARI.efficiency);
  const hubNorm = clamp01(hubHam / NORMALIZASYON_SINIRLARI.prerequisiteHub);
  const progressNorm = progressHam;
  const mistakesNorm = mistakesHam;

  const hazirlikCarpani = girdi.requiredPrereqsMet ? 1 : ZORUNLU_HAZIR_DEGIL_CARPANI;

  const breakdown: KazanimPotansiyeliBreakdown = {
    importance: Math.round(100 * importanceNorm * AGIRLIKLAR.importance * hazirlikCarpani),
    efficiency: Math.round(100 * efficiencyNorm * AGIRLIKLAR.efficiency * hazirlikCarpani),
    prerequisiteHub: Math.round(100 * hubNorm * AGIRLIKLAR.prerequisiteHub * hazirlikCarpani),
    progress: Math.round(100 * progressNorm * AGIRLIKLAR.progress * hazirlikCarpani),
    mistakes: Math.round(100 * mistakesNorm * AGIRLIKLAR.mistakes * hazirlikCarpani),
  };

  const score = breakdown.importance + breakdown.efficiency + breakdown.prerequisiteHub + breakdown.progress + breakdown.mistakes;

  return { score, breakdown };
}

/** Birden çok konu için `kazanimPotansiyeliHesapla`'nın toplu (kolay import edilebilir)
 * hali — her konu bağımsız hesaplanır, aralarında hiçbir çapraz-normalizasyon YOKTUR
 * (bkz. dosya başı not: bu motor konuOncelikSkoru.ts'in aksine grup-bağımsız/mutlak skor üretir). */
export function kazanimPotansiyelleriHesapla(girdiler: KazanimPotansiyeliGirdisi[]): KazanimPotansiyeliSonucu[] {
  return girdiler.map(kazanimPotansiyeliHesapla);
}
