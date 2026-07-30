export interface KonuDagilim {
  konu: string;
  yillar: number[];
}

export interface DersDagilim {
  label: string;
  years?: number[];
  soruSayisi: number | null;
  konular: KonuDagilim[];
}

export type TopicDagilimMap = Record<string, DersDagilim>;
