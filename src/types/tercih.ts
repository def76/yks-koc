export interface TercihItem {
  id: string;
  name: string;
  city: string;
  type: string;
  dept: string;
  puanTuru: string;
  approxRank: number | null;
  live?: boolean;
}
