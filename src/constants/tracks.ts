import type { TrackDef, TrackKey, NetEntrySubject, TopicRef } from "@/types/track";
import { TYT_TOPIC_DAGILIMI } from "@/constants/tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "@/constants/aytDagilim";
import { topTopics, mergeTopTopics } from "@/utils/topics";

const TYT_SOSYAL_TOPICS = mergeTopTopics(
  "TYT",
  10,
  [TYT_TOPIC_DAGILIMI.tarih.konular, "tarih"],
  [TYT_TOPIC_DAGILIMI.cografya.konular, "cografya"],
  [TYT_TOPIC_DAGILIMI.felsefe.konular, "felsefe"],
  [TYT_TOPIC_DAGILIMI.din.konular, "din"]
);
const TYT_MATEMATIK_TOPICS = mergeTopTopics(
  "TYT",
  10,
  [TYT_TOPIC_DAGILIMI.matematik.konular, "matematik"],
  [TYT_TOPIC_DAGILIMI.geometri.konular, "geometri"]
);
const TYT_FEN_TOPICS = mergeTopTopics(
  "TYT",
  10,
  [TYT_TOPIC_DAGILIMI.fizik.konular, "fizik"],
  [TYT_TOPIC_DAGILIMI.kimya.konular, "kimya"],
  [TYT_TOPIC_DAGILIMI.biyoloji.konular, "biyoloji"]
);
const AYT_MAT_TOPICS = mergeTopTopics(
  "AYT",
  10,
  [AYT_TOPIC_DAGILIMI.matematik.konular, "matematik"],
  [AYT_TOPIC_DAGILIMI.geometri.konular, "geometri"]
);
// EA/Sözel'in "Edebiyat-Sosyal 1"/"Sosyal Bilimler 2" birleşik kartları kaldırıldı —
// her ham ders (Edebiyat, Tarih, Coğrafya, Felsefe, Din) artık kendi granüler kartı
// ve konu listesiyle ayrı ayrı planlanıyor (bkz. TRACKS.ea/sozel.subjects altında).
const AYT_EDEBIYAT_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.edebiyat.konular, "edebiyat", "AYT");
const AYT_TARIH_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.tarih.konular, "tarih", "AYT");
const AYT_COGRAFYA_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.cografya.konular, "cografya", "AYT");
const AYT_FELSEFE_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.felsefe.konular, "felsefe", "AYT");
const AYT_DIN_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.din.konular, "din", "AYT");

export const TRACKS: Record<TrackKey, TrackDef> = {
  sayisal: {
    label: "Sayısal (MF)",
    pool: 1100000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: AYT_MAT_TOPICS },
      { key: "fizik", label: "Fizik", total: 14, topics: topTopics(AYT_TOPIC_DAGILIMI.fizik.konular, "fizik", "AYT") },
      { key: "kimya", label: "Kimya", total: 13, topics: topTopics(AYT_TOPIC_DAGILIMI.kimya.konular, "kimya", "AYT") },
      { key: "biyoloji", label: "Biyoloji", total: 13, topics: topTopics(AYT_TOPIC_DAGILIMI.biyoloji.konular, "biyoloji", "AYT") },
    ],
  },
  ea: {
    label: "Eşit Ağırlık (TM)",
    pool: 850000,
    subjects: [
      { key: "mat_ayt", label: "AYT Matematik", total: 40, topics: AYT_MAT_TOPICS },
      { key: "edebiyat", label: "Edebiyat (AYT)", total: 24, topics: AYT_EDEBIYAT_TOPICS },
      { key: "tarih1", label: "Tarih-1 (AYT)", total: 10, topics: AYT_TARIH_TOPICS },
      { key: "cografya1", label: "Coğrafya-1 (AYT)", total: 6, topics: AYT_COGRAFYA_TOPICS },
    ],
  },
  sozel: {
    label: "Sözel (TS)",
    pool: 550000,
    subjects: [
      { key: "edebiyat", label: "Edebiyat (AYT)", total: 24, topics: AYT_EDEBIYAT_TOPICS },
      { key: "tarih1", label: "Tarih-1 (AYT)", total: 10, topics: AYT_TARIH_TOPICS },
      { key: "cografya1", label: "Coğrafya-1 (AYT)", total: 6, topics: AYT_COGRAFYA_TOPICS },
      { key: "tarih2", label: "Tarih-2 (AYT)", total: 11, topics: AYT_TARIH_TOPICS },
      { key: "cografya2", label: "Coğrafya-2 (AYT)", total: 11, topics: AYT_COGRAFYA_TOPICS },
      { key: "felsefe", label: "Felsefe (AYT)", total: 12, topics: AYT_FELSEFE_TOPICS },
      { key: "din", label: "Din Kültürü (AYT)", total: 6, topics: AYT_DIN_TOPICS },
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
  { key: "turkce", label: "Türkçe", total: 40, topics: topTopics(TYT_TOPIC_DAGILIMI.turkce.konular, "turkce", "TYT") },
  { key: "sosyal1", label: "Sosyal Bilimler", total: 20, topics: TYT_SOSYAL_TOPICS },
  { key: "matematik", label: "Temel Matematik", total: 40, topics: TYT_MATEMATIK_TOPICS },
  { key: "fen", label: "Fen Bilimleri", total: 20, topics: TYT_FEN_TOPICS },
];

interface AltDers {
  key: string;
  label: string;
  topics: TopicRef[];
}

/**
 * TYT "Fen Bilimleri"/"Sosyal Bilimler" gerçek sınavda TEK booklet bölümü (tek net,
 * tek puan katsayısı — bkz. netPuanFormulleri.ts TYT_NET_KATSAYI) — bu yüzden net
 * girişi ve sade yoldaki öncelik kartı BİRLEŞİK kalıyor. Ama detaylı yolun "Derslerini
 * işaretle" checklist'i için Fizik/Kimya/Biyoloji ve Tarih/Coğrafya/Felsefe/Din'in
 * kendi ayrı konu dağılımı verisi zaten var (bkz. TYT_TOPIC_DAGILIMI) — bu yüzden
 * checklist'te SADECE bu ders başına, kendi top-N konu listesiyle granüler kartlar
 * gösterilebiliyor; skor/net hesabına dokunmuyor (bkz. useKocProgramiState.ts'teki
 * `plan` map'inin "fen"/"sosyal1" için alt-ders bazlı remainingTopics birleştirmesi).
 */
export const TYT_ALT_DERS_HARITASI: Record<string, AltDers[]> = {
  fen: [
    { key: "fizik", label: "Fizik", topics: topTopics(TYT_TOPIC_DAGILIMI.fizik.konular, "fizik", "TYT") },
    { key: "kimya", label: "Kimya", topics: topTopics(TYT_TOPIC_DAGILIMI.kimya.konular, "kimya", "TYT") },
    { key: "biyoloji", label: "Biyoloji", topics: topTopics(TYT_TOPIC_DAGILIMI.biyoloji.konular, "biyoloji", "TYT") },
  ],
  sosyal1: [
    { key: "tarih", label: "Tarih", topics: topTopics(TYT_TOPIC_DAGILIMI.tarih.konular, "tarih", "TYT") },
    { key: "cografya", label: "Coğrafya", topics: topTopics(TYT_TOPIC_DAGILIMI.cografya.konular, "cografya", "TYT") },
    { key: "felsefe", label: "Felsefe", topics: topTopics(TYT_TOPIC_DAGILIMI.felsefe.konular, "felsefe", "TYT") },
    { key: "din", label: "Din Kültürü", topics: topTopics(TYT_TOPIC_DAGILIMI.din.konular, "din", "TYT") },
  ],
};

export const PUAN_TURU_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit Ağırlık", "SÖZ": "Sözel", "DİL": "Dil" };

export interface DersKonuSeciciDersi {
  key: string;
  section: "TYT" | "AYT";
  label: string;
  topics: TopicRef[];
}

const TYT_MATEMATIK_TEK_TOPICS = topTopics(TYT_TOPIC_DAGILIMI.matematik.konular, "matematik", "TYT");
const TYT_GEOMETRI_TEK_TOPICS = topTopics(TYT_TOPIC_DAGILIMI.geometri.konular, "geometri", "TYT");
const AYT_MATEMATIK_TEK_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.matematik.konular, "matematik", "AYT");
const AYT_GEOMETRI_TEK_TOPICS = topTopics(AYT_TOPIC_DAGILIMI.geometri.konular, "geometri", "AYT");

/**
 * SADECE ders/konu seçicileri için (ProgramStep.tsx'teki "Görev ekle" formu ve
 * ManuelProgramOlustur.tsx) — Matematik ve Geometri burada AYRI iki ders olarak
 * gösterilir. Gerçek YKS sınavında Matematik+Geometri sorularının ikisi de TEK bir net
 * olarak sayıldığı için (ayrı puan katsayısı yok) net girişi/puan hesaplama tarafı
 * (TYT_SUBJECTS/TRACKS[track].subjects, yukarısı) BİLEREK BİRLEŞİK bırakıldı — bu ayrım
 * SADECE görev etiketleme/konu takibi kolaylığı, skor/gün-dağılımı hesabına dokunmuyor
 * (weeklyProgram.ts/oncelikSkoru.ts'in kullandığı `plan` bu fonksiyonu KULLANMIYOR).
 */
export function dersKonuSeciciDersleriUret(track: TrackKey): DersKonuSeciciDersi[] {
  const tyt: DersKonuSeciciDersi[] = TYT_SUBJECTS.flatMap((s): DersKonuSeciciDersi[] => {
    if (s.key !== "matematik") return [{ key: s.key, section: "TYT", label: s.label, topics: s.topics }];
    return [
      { key: "matematik", section: "TYT", label: "TYT Matematik", topics: TYT_MATEMATIK_TEK_TOPICS },
      { key: "geometri_tyt", section: "TYT", label: "TYT Geometri", topics: TYT_GEOMETRI_TEK_TOPICS },
    ];
  });
  const ayt: DersKonuSeciciDersi[] = TRACKS[track].subjects.flatMap((s): DersKonuSeciciDersi[] => {
    if (s.key !== "mat_ayt") return [{ key: s.key, section: "AYT", label: s.label, topics: s.topics }];
    return [
      { key: "mat_ayt", section: "AYT", label: "AYT Matematik", topics: AYT_MATEMATIK_TEK_TOPICS },
      { key: "geometri_ayt", section: "AYT", label: "AYT Geometri", topics: AYT_GEOMETRI_TEK_TOPICS },
    ];
  });
  return [...tyt, ...ayt];
}
