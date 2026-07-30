export interface GecmisYil {
  yil: number | null;
  basari_sirasi: number | null;
  min_puan: number | null;
  kontenjan?: number | null;
}

export interface UniversiteApiSonuc {
  kilavuz_kodu: number;
  universite: string;
  universite_turu: "DEVLET" | "VAKIF" | string;
  program: string;
  il: string;
  puan_turu: string;
  basari_sirasi: number | null;
  min_puan: number | null;
  kontenjan: number | null;
  gecmis_yillar: GecmisYil[];
}

export interface UniversiteAraResponse {
  total: number | null;
  results: UniversiteApiSonuc[];
  hata?: string;
}

export interface NormalizedUniversite {
  id: string;
  name: string;
  city: string;
  type: string;
  dept: string;
  puanTuru: string;
  approxRank: number | null;
  live: boolean;
}

export interface AkademikKadro {
  prof: number | null;
  doc: number | null;
  dr_ogr_uyesi: number | null;
  ogr_gor: number | null;
  arastirma_gorevlisi: number | null;
}

export interface ProgramDetay extends UniversiteApiSonuc {
  egitim_suresi?: number | null;
  egitim_dili?: string | null;
  ogrenim_turu?: string | null;
  akreditasyon?: string | null;
  min_basari_sirasi_kosulu?: string | null;
  akademik_kadro?: AkademikKadro | null;
}

export interface ProgramNetYili {
  yil: number | null;
  netler: Record<string, number>;
}

export interface ProgramNetlerResponse {
  kilavuz_kodu: number;
  yillar: ProgramNetYili[];
}
