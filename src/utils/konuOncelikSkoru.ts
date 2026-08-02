import { estimateTopicImportance, estimateTopicDuration, konuIdsForTopic } from "@/utils/topicDurations";
import { konuPrereqHubSayisi } from "@/utils/onkosulKontrolu";
import type { TopicStatusDb } from "@/supabase/types";

/**
 * FAZ 3.2a — Konu Öncelik Skoru (0-100). SADECE aynı dersin (subjectKey)
 * `remainingTopicsBase` listesi gibi TEK bir grup içinde anlamlıdır: her
 * bileşen bu grubun kendi min/max'ına göre normalize edilir (bkz.
 * `normalizeEdici`). Grup dışına taşınıp tek başına yorumlanmamalı — 3
 * konuluk bir grupla 30 konuluk bir grubun ham hub/verim değerleri farklı
 * aralıklara yayılabilir, mutlak bir sabitle normalize etmek yerine listenin
 * kendi dağılımına göre ölçeklenir.
 *
 * `zorunlu` önkoşul filtresi ve `onerilen` hazır-mı tier'i bu skordan
 * BAĞIMSIZ, ondan ÖNCE çalışmaya devam eder (bkz. useKocProgramiState.ts) —
 * bu fonksiyon sadece o filtrelerden geçmiş konular arasındaki ince
 * sıralamayı üretir. `difficulty` bilerek dışarıda bırakıldı: FAZ 2'deki
 * günlük süre tavanı (weeklyProgram.ts) mekanizmasıyla çakışmasın diye.
 */

const AGIRLIKLAR = {
  importance: 0.3,
  progress: 0.25,
  hub: 0.25,
  verim: 0.2,
} as const;

/** baslanmadi/devam_ediyor/tamamlandi → 0/0.5/1. Gerçek bir "confidence" ölçümü DEĞİL,
 * mevcut (ikili) durum takibinden türetilen kaba bir vekil (proxy) — ileride gerçek bir
 * confidence alanı eklenirse bu tablo onunla değiştirilir. */
const PROGRESS_PUANI: Record<TopicStatusDb, number> = {
  baslanmadi: 0,
  devam_ediyor: 0.5,
  tamamlandi: 1,
};

export interface KonuOncelikGirdisi {
  section: "TYT" | "AYT";
  subjectKey: string;
  topicName: string;
  status: TopicStatusDb;
}

export interface KonuOncelikBileseni extends KonuOncelikGirdisi {
  /** data/konular.json importance (1-5), eşleşme yoksa 0. */
  importanceHam: number;
  /** PROGRESS_PUANI'ndan. */
  progressHam: number;
  /** konuPrereqHubSayisi — bu konuyu kaç farklı konu zorunlu/önerilen önkoşul gösteriyor. */
  hubHam: number;
  /** importance / tahmini dakika — kısa sürede yüksek önem getiren konu daha "verimli". */
  verimHam: number;
}

export interface KonuOncelikSonucu extends KonuOncelikBileseni {
  importanceNorm: number;
  progressNorm: number;
  hubNorm: number;
  verimNorm: number;
  /** 0-100, ağırlıklı toplam. */
  skor: number;
}

/** Bir dagilim konusunun konular.json id'leri üzerinden hub değeri — çok parçalı
 * gruplarda MAKSİMUM alınır (estimateTopicDifficulty/Importance ile aynı gerekçe). */
function konuHubDegeri(section: "TYT" | "AYT", subjectKey: string, topicName: string): number {
  const idler = konuIdsForTopic(section, subjectKey, topicName);
  if (idler.length === 0) return 0;
  return Math.max(...idler.map((id) => konuPrereqHubSayisi(id)));
}

/** Tek bir konunun ham (normalize edilmemiş) bileşenlerini hesaplar — saf fonksiyon. */
export function konuOncelikBileseni(girdi: KonuOncelikGirdisi): KonuOncelikBileseni {
  const importanceHam = estimateTopicImportance(girdi.section, girdi.subjectKey, girdi.topicName) ?? 0;
  const progressHam = PROGRESS_PUANI[girdi.status];
  const hubHam = konuHubDegeri(girdi.section, girdi.subjectKey, girdi.topicName);
  const dakika = estimateTopicDuration(girdi.section, girdi.subjectKey, girdi.topicName).toplamSaniye / 60;
  const verimHam = dakika > 0 ? importanceHam / dakika : 0;
  return { ...girdi, importanceHam, progressHam, hubHam, verimHam };
}

/** [min,max] aralığını [0,1]'e ölçekleyen bir fonksiyon döner. Grup içinde hiç varyans
 * yoksa (herkes eşit) 0.5 (nötr) döner — bu durumda bileşen zaten hiçbir konuyu diğerinden
 * ayırt etmiyor demektir, tüm konulara eşit (dolayısıyla sıralamayı etkilemeyen) bir katkı verir. */
function normalizeEdici(degerler: number[]): (deger: number) => number {
  const min = Math.min(...degerler);
  const max = Math.max(...degerler);
  if (max - min < 1e-9) return () => 0.5;
  return (deger) => (deger - min) / (max - min);
}

/**
 * Bir grup (aynı ders/dagilim listesi) konu için 0-100 öncelik skorunu hesaplar.
 * Saf ve deterministik: aynı `girdiler` dizisi için her zaman aynı sonucu üretir
 * (grup içi min/max normalizasyonu YALNIZCA verilen diziye bakar, dış/global state
 * kullanmaz). Boş dizi için boş dizi döner.
 */
export function konuOncelikSkorlariHesapla(girdiler: KonuOncelikGirdisi[]): KonuOncelikSonucu[] {
  const bilesenler = girdiler.map(konuOncelikBileseni);
  if (bilesenler.length === 0) return [];

  const importanceNormFn = normalizeEdici(bilesenler.map((b) => b.importanceHam));
  const progressNormFn = normalizeEdici(bilesenler.map((b) => b.progressHam));
  const hubNormFn = normalizeEdici(bilesenler.map((b) => b.hubHam));
  const verimNormFn = normalizeEdici(bilesenler.map((b) => b.verimHam));

  return bilesenler.map((b) => {
    const importanceNorm = importanceNormFn(b.importanceHam);
    const progressNorm = progressNormFn(b.progressHam);
    const hubNorm = hubNormFn(b.hubHam);
    const verimNorm = verimNormFn(b.verimHam);
    const skor =
      100 *
      (AGIRLIKLAR.importance * importanceNorm +
        AGIRLIKLAR.progress * progressNorm +
        AGIRLIKLAR.hub * hubNorm +
        AGIRLIKLAR.verim * verimNorm);
    return { ...b, importanceNorm, progressNorm, hubNorm, verimNorm, skor };
  });
}
