import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { denemeSonuclariService } from "@/services/denemeSonuclariService";
import { getDenemeGecmisi } from "@/services/denemeVeriKatmani";
import { calculatePlacementScore, calculateRanking, calculateNetScore, PUAN_TURU_FORMUL } from "@/services/puanHesaplama";
import { toplamYanlis } from "@/utils/konuYanlisAnalizi";
import type { DenemeSonucRow, ExamSectionDb, TrackKeyDb } from "@/supabase/types";

const PUAN_TURU_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit Ağırlık", SOZ: "Sözel", DIL: "Dil" };
const AYT_PUAN_TURULERI = ["SAY", "EA", "SOZ", "DIL"] as const;

export interface PuanSonucItem {
  puanTuru: string;
  label: string;
  hamPuan: number;
  siralama: number;
}

export interface EslesenTyt {
  id: number;
  denemeAdi: string | null;
  enteredOn: string;
  netToplam: number;
}

export interface DenemeGosterim {
  key: string;
  id: number;
  examSection: ExamSectionDb;
  track: TrackKeyDb | null;
  denemeAdi: string | null;
  yayin: string | null;
  enteredOn: string;
  netToplam: number;
  sonuclar: PuanSonucItem[];
  eksikTytUyarisi: boolean;
  eslesenTyt: EslesenTyt | null;
  yanlisSayilari: Record<string, number>;
  konuYanlislari: Record<string, Record<string, number>> | null;
  yanlislarIsaretlenmedi: boolean;
}

/** AYT formundaki "Hangi TYT denemesiyle eşleşsin?" seçicisi için. */
export interface TytOption {
  id: number;
  denemeAdi: string | null;
  enteredOn: string;
}

function netToplami(netler: Record<string, number>) {
  return Object.values(netler).reduce((sum, v) => sum + v, 0);
}

export function useDenemeAnalizi() {
  const { user } = useAuth();
  const [rows, setRows] = useState<DenemeSonucRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setRows([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getDenemeGecmisi(user.id)
      .then((data) => {
        if (!cancelled) setRows(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const tytRows = [...rows].filter((r) => r.exam_section === "TYT").sort((a, b) => (a.entered_on < b.entered_on ? 1 : -1));
  const tytById = new Map(tytRows.map((t) => [t.id, t]));
  const tytOptions: TytOption[] = tytRows.map((r) => ({ id: r.id, denemeAdi: r.deneme_adi, enteredOn: r.entered_on }));

  /** "Hangi TYT denemesiyle eşleşsin?" seçicisinde önerilen varsayılan: aynı tarihli TYT, yoksa en son TYT. */
  function defaultTytEslesId(aytEnteredOn: string): number | null {
    const ayniTarihli = tytRows.find((r) => r.entered_on === aytEnteredOn);
    if (ayniTarihli) return ayniTarihli.id;
    return tytRows[0]?.id ?? null;
  }

  /** Kayıt anında seçilmiş bir eşleşme yoksa (eski satırlar dahil) aynı mantıkla geriye dönük çözülür. */
  function resolvePairedTytId(aytRow: DenemeSonucRow): number | null {
    if (aytRow.tyt_esles_id != null && tytById.has(aytRow.tyt_esles_id)) return aytRow.tyt_esles_id;
    return defaultTytEslesId(aytRow.entered_on);
  }

  /** Kaydedilen denemenin id'sini döner — "Hangi konulardan?" adımını hemen ardından açabilmek için. */
  async function addDeneme(
    examSection: ExamSectionDb,
    track: TrackKeyDb | null,
    denemeAdi: string,
    yayin: string,
    enteredOn: string,
    dogruYanlis: Record<string, { dogru: number; yanlis: number }>,
    tytEslesId: number | null = null
  ): Promise<number | null> {
    if (!user) return null;
    const netler: Record<string, number> = {};
    const yanlisSayilari: Record<string, number> = {};
    for (const [key, v] of Object.entries(dogruYanlis)) {
      netler[key] = calculateNetScore(v.dogru, v.yanlis);
      yanlisSayilari[key] = v.yanlis;
    }
    const inserted = await denemeSonuclariService.add({
      userId: user.id,
      examSection,
      track,
      denemeAdi: denemeAdi || null,
      yayin: yayin || null,
      enteredOn,
      netler,
      yanlisSayilari,
      tytEslesId: examSection === "AYT" ? tytEslesId : null,
    });
    setRows(await getDenemeGecmisi(user.id));
    return inserted.id;
  }

  async function saveKonuYanlislari(id: number, konuYanlislari: Record<string, Record<string, number>>) {
    await denemeSonuclariService.setKonuYanlislari(id, konuYanlislari);
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, konu_yanlislari: konuYanlislari } : r)));
  }

  async function deleteDeneme(id: number) {
    await denemeSonuclariService.remove(id);
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const aytRows = rows.filter((r) => r.exam_section === "AYT");
  const pairedTytIdByAytId = new Map<number, number | null>(aytRows.map((r) => [r.id, resolvePairedTytId(r)]));
  const referencedTytIds = new Set([...pairedTytIdByAytId.values()].filter((id): id is number => id != null));
  const standaloneTytRows = tytRows.filter((t) => !referencedTytIds.has(t.id));

  const aytGosterimler: DenemeGosterim[] = aytRows.map((r) => {
    const pairedId = pairedTytIdByAytId.get(r.id) ?? null;
    const pairedTyt = pairedId != null ? tytById.get(pairedId) : undefined;
    const netToplam = netToplami(r.netler);

    const sonuclar: PuanSonucItem[] = [];
    let eksikTytUyarisi = false;
    for (const puanTuru of AYT_PUAN_TURULERI) {
      const requiredKeys = Object.keys(PUAN_TURU_FORMUL[puanTuru].aytKatsayilar);
      const hasAll = requiredKeys.every((k) => r.netler[k] !== undefined);
      if (!hasAll) continue;
      if (puanTuru !== "DIL" && !pairedTyt) {
        eksikTytUyarisi = true;
        continue;
      }
      const combined = { ...(pairedTyt?.netler ?? {}), ...r.netler };
      const hamPuan = calculatePlacementScore(combined, puanTuru);
      const siralama = calculateRanking(hamPuan, puanTuru, "sinav");
      sonuclar.push({ puanTuru, label: PUAN_TURU_LABEL[puanTuru], hamPuan, siralama });
    }

    const yanlisSayilari = r.yanlis_sayilari ?? {};
    return {
      key: `ayt-${r.id}`,
      id: r.id,
      examSection: "AYT" as const,
      track: r.track,
      denemeAdi: r.deneme_adi,
      yayin: r.yayin,
      enteredOn: r.entered_on,
      netToplam,
      sonuclar,
      eksikTytUyarisi,
      eslesenTyt: pairedTyt
        ? { id: pairedTyt.id, denemeAdi: pairedTyt.deneme_adi, enteredOn: pairedTyt.entered_on, netToplam: netToplami(pairedTyt.netler) }
        : null,
      yanlisSayilari,
      konuYanlislari: r.konu_yanlislari,
      yanlislarIsaretlenmedi: r.konu_yanlislari == null && toplamYanlis(yanlisSayilari) > 0,
    };
  });

  const tytGosterimler: DenemeGosterim[] = standaloneTytRows.map((r) => {
    const hamPuan = calculatePlacementScore(r.netler, "TYT");
    const siralama = calculateRanking(hamPuan, "TYT", "sinav");
    const yanlisSayilari = r.yanlis_sayilari ?? {};
    return {
      key: `tyt-${r.id}`,
      id: r.id,
      examSection: "TYT" as const,
      track: r.track,
      denemeAdi: r.deneme_adi,
      yayin: r.yayin,
      enteredOn: r.entered_on,
      netToplam: netToplami(r.netler),
      sonuclar: [{ puanTuru: "TYT", label: "TYT", hamPuan, siralama }],
      eksikTytUyarisi: false,
      eslesenTyt: null,
      yanlisSayilari,
      konuYanlislari: r.konu_yanlislari,
      yanlislarIsaretlenmedi: r.konu_yanlislari == null && toplamYanlis(yanlisSayilari) > 0,
    };
  });

  const gosterimler = [...aytGosterimler, ...tytGosterimler].sort((a, b) => (a.enteredOn < b.enteredOn ? 1 : -1));

  return {
    loading,
    gosterimler,
    addDeneme,
    saveKonuYanlislari,
    deleteDeneme,
    isLoggedIn: Boolean(user),
    tytOptions,
    defaultTytEslesId,
  };
}
