export type TrackKey = "sayisal" | "ea" | "sozel" | "dil";

/** Bir konunun hangi HAM derse (örn. "tarih") ait olduğunu taşır — birleşik
 * derslerde (Sosyal Bilimler, Fen Bilimleri gibi) konu durumu, kendi ham
 * dersinin anahtarıyla takip edilir, birleşik grup anahtarıyla değil. */
export interface TopicRef {
  topic: string;
  subjectKey: string;
}

export interface SubjectDef {
  key: string;
  label: string;
  total: number;
  topics: TopicRef[];
}

export interface TrackDef {
  label: string;
  pool: number;
  subjects: SubjectDef[];
}

/** Net girişi için kullanılan ham ders tanımı — konu takibi gerekmez (bkz. AYT_ENTRY_SUBJECTS). */
export interface NetEntrySubject {
  key: string;
  label: string;
  total: number;
}

export type NetMap = Record<string, string>;

export type MonthsLeft = "<3" | "3-6" | "6-9" | "9+";
