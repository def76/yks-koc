import type { TrackDef, TrackKey, MonthsLeft, NetEntrySubject } from "@/types/track";
import { TYT_TOPIC_DAGILIMI } from "@/constants/tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "@/constants/aytDagilim";
import { topTopics, mergeTopTopics } from "@/utils/topics";

const TYT_SOSYAL_TOPICS = mergeTopTopics(
  10,
  [TYT_TOPIC_DAGILIMI.tarih.konular, "tarih"],
  [TYT_TOPIC_DAGILIMI.cografya.konular, "cografya"],
  [TYT_TOPIC_DAGILIMI.felsefe.konular, "felsefe"],
  [TYT_TOPIC_DAGILIMI.din.konular, "din"]
);
const TYT_MATEMATIK_TOPICS = mergeTopTopics(10, [TYT_TOPIC_DAGILIMI.matematik.konular, "matematik"], [TYT_TOPIC_DAGILIMI.geometri.konular, "geometri"]);
const TYT_FEN_TOPICS = mergeTopTopics(
  10,
  [TYT_TOPIC_DAGILIMI.fizik.konular, "fizik"],
  [TYT_TOPIC_DAGILIMI.kimya.konular, "kimya"],
  [TYT_TOPIC_DAGILIMI.biyoloji.konular, "biyoloji"]
);
const AYT_MAT_TOPICS = mergeTopTopics(10, [AYT_TOPIC_DAGILIMI.matematik.konular, "matematik"], [AYT_TOPIC_DAGILIMI.geometri.konular, "geometri"]);
const AYT_EDEBIYAT_SOSYAL1_TOPICS = mergeTopTopics(
  10,
  [AYT_TOPIC_DAGILIMI.edebiyat.konular, "edebiyat"],
  [AYT_TOPIC_DAGILIMI.tarih.konular, "tarih"],
  [AYT_TOPIC_DAGILIMI.cografya.konular, "cografya"]
);
const AYT_SOSYAL2_TOPICS = mergeTopTopics(
  10,
  [AYT_TOPIC_DAGILIMI.tarih.konular, "tarih"],
  [AYT_TOPIC_DAGILIMI.cografya.konular, "cografya"],
  [AYT_TOPIC_DAGILIMI.felsefe.konular, "felsefe"],
  [AYT_TOPIC_DAGILIMI.din.konular, "din"]
);

export const TRACKS: Record<TrackKey, TrackDef> = {
  sayisal: {
    label: "Sayısal (MF)",
    pool: 1100000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: AYT_MAT_TOPICS },
      { key: "fizik", label: "Fizik", total: 14, topics: topTopics(AYT_TOPIC_DAGILIMI.fizik.konular, "fizik") },
      { key: "kimya", label: "Kimya", total: 13, topics: topTopics(AYT_TOPIC_DAGILIMI.kimya.konular, "kimya") },
      { key: "biyoloji", label: "Biyoloji", total: 13, topics: topTopics(AYT_TOPIC_DAGILIMI.biyoloji.konular, "biyoloji") },
    ],
  },
  ea: {
    label: "Eşit Ağırlık (TM)",
    pool: 850000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: AYT_MAT_TOPICS },
      { key: "edebiyat_sosyal1", label: "Edebiyat - Sosyal 1", total: 40, topics: AYT_EDEBIYAT_SOSYAL1_TOPICS },
    ],
  },
  sozel: {
    label: "Sözel (TS)",
    pool: 550000,
    subjects: [
      { key: "edebiyat_sosyal1", label: "Edebiyat - Sosyal 1", total: 40, topics: AYT_EDEBIYAT_SOSYAL1_TOPICS },
      { key: "sosyal2", label: "Sosyal Bilimler 2", total: 40, topics: AYT_SOSYAL2_TOPICS },
    ],
  },
  dil: {
    label: "Dil (YDT)",
    pool: 60000,
    subjects: [
      {
        key: "ydt",
        label: "Yabancı Dil",
        total: 80,
        topics: ["Kelime Bilgisi", "Dil Bilgisi", "Paragraf-Anlam"].map((topic) => ({ topic, subjectKey: "ydt" })),
      },
    ],
  },
};

/**
 * Net girişi (Koç Programı, Sıralama hesabı) için kullanılan HAM ders listesi.
 * `TRACKS[track].subjects` çalışma planının konu bazlı önceliklendirmesi için
 * birleşik test anahtarlarını (edebiyat_sosyal1, sosyal2) kullanır — sınav
 * kağıdı fiziksel olarak öyle bölündüğü için. Ama puan formülü (bkz.
 * netPuanFormulleri.ts) her ham dersi ayrı katsayıyla kullanıyor, bu yüzden
 * ea/sözel'de net girişi de ham ders bazında yapılır (yaklaşık oransal bölme
 * yerine gerçek, ayrı ayrı girilmiş netler kullanılır).
 */
export const AYT_ENTRY_SUBJECTS: Record<TrackKey, NetEntrySubject[]> = {
  sayisal: [
    { key: "mat_ayt", label: "AYT Matematik", total: 40 },
    { key: "fizik", label: "Fizik", total: 14 },
    { key: "kimya", label: "Kimya", total: 13 },
    { key: "biyoloji", label: "Biyoloji", total: 13 },
  ],
  ea: [
    { key: "mat_ayt", label: "AYT Matematik", total: 40 },
    { key: "edebiyat", label: "Türk Dili ve Edebiyatı", total: 24 },
    { key: "tarih1", label: "Tarih-1", total: 10 },
    { key: "cografya1", label: "Coğrafya-1", total: 6 },
  ],
  sozel: [
    { key: "edebiyat", label: "Türk Dili ve Edebiyatı", total: 24 },
    { key: "tarih1", label: "Tarih-1", total: 10 },
    { key: "cografya1", label: "Coğrafya-1", total: 6 },
    { key: "tarih2", label: "Tarih-2", total: 11 },
    { key: "cografya2", label: "Coğrafya-2", total: 11 },
    { key: "felsefe", label: "Felsefe Grubu", total: 12 },
    { key: "din", label: "Din Kültürü ve Ahlak Bilgisi", total: 6 },
  ],
  dil: [{ key: "ydt", label: "Yabancı Dil", total: 80 }],
};

export const TYT_SUBJECTS = [
  { key: "turkce", label: "Türkçe", total: 40, topics: topTopics(TYT_TOPIC_DAGILIMI.turkce.konular, "turkce") },
  { key: "sosyal1", label: "Sosyal Bilimler", total: 20, topics: TYT_SOSYAL_TOPICS },
  { key: "matematik", label: "Temel Matematik", total: 40, topics: TYT_MATEMATIK_TOPICS },
  { key: "fen", label: "Fen Bilimleri", total: 20, topics: TYT_FEN_TOPICS },
];

export const MONTHS_TO_DAYS: Record<MonthsLeft, number> = { "<3": 75, "3-6": 135, "6-9": 225, "9+": 300 };

/** Sınav yaklaştıkça haftalık deneme sayısı artar. */
export const DENEME_SAYISI_HAFTALIK: Record<MonthsLeft, number> = { "<3": 4, "3-6": 3, "6-9": 2, "9+": 1 };

export const PUAN_TURU_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit Ağırlık", "SÖZ": "Sözel", "DİL": "Dil" };
