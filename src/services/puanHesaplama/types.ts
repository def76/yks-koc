export type PuanTuru = "SAY" | "EA" | "SOZ" | "DIL";
export type PuanTuruTam = PuanTuru | "TYT";

export interface DagilimNoktasi {
  puan: number;
  aday: number;
}

export interface PuanDagilimVerisi {
  sinavPuani: DagilimNoktasi[];
  yerlestirmePuani: DagilimNoktasi[];
}

export interface PuanSonucu {
  hamPuan: number;
  siralamaSinav: number;
  obpKatkisi: number;
  yerlestirmePuani: number;
  siralamaYerlestirme: number | null;
}
