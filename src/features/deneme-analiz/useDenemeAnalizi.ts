import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { denemeSonuclariService } from "@/services/denemeSonuclariService";
import { calculatePlacementScore, calculateRanking, calculateNetScore, PUAN_TURU_FORMUL } from "@/services/puanHesaplama";
import type { DenemeSonucRow, ExamSectionDb, TrackKeyDb } from "@/supabase/types";

const PUAN_TURU_LABEL: Record<string, string> = { SAY: "Sayısal", EA: "Eşit Ağırlık", SOZ: "Sözel", DIL: "Dil" };
const AYT_PUAN_TURULERI = ["SAY", "EA", "SOZ", "DIL"] as const;

export interface PuanSonucItem {
  puanTuru: string;
  label: string;
  hamPuan: number;
  siralama: number;
}

export interface DenemeGosterim {
  id: number;
  examSection: ExamSectionDb;
  denemeAdi: string | null;
  enteredOn: string;
  netToplam: number;
  sonuclar: PuanSonucItem[];
  eksikTytUyarisi: boolean;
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
    denemeSonuclariService
      .list(user.id)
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

  async function addDeneme(
    examSection: ExamSectionDb,
    track: TrackKeyDb | null,
    denemeAdi: string,
    enteredOn: string,
    dogruYanlis: Record<string, { dogru: number; yanlis: number }>
  ) {
    if (!user) return;
    const netler: Record<string, number> = {};
    for (const [key, v] of Object.entries(dogruYanlis)) netler[key] = calculateNetScore(v.dogru, v.yanlis);
    await denemeSonuclariService.add({ userId: user.id, examSection, track, denemeAdi: denemeAdi || null, enteredOn, netler });
    setRows(await denemeSonuclariService.list(user.id));
  }

  async function deleteDeneme(id: number) {
    await denemeSonuclariService.remove(id);
    setRows((prev) => prev.filter((r) => r.id !== id));
  }

  const tytRows = [...rows].filter((r) => r.exam_section === "TYT").sort((a, b) => (a.entered_on < b.entered_on ? 1 : -1));
  const enSonTyt = tytRows[0] as DenemeSonucRow | undefined;

  const gosterimler: DenemeGosterim[] = rows.map((r) => {
    const netToplam = netToplami(r.netler);

    if (r.exam_section === "TYT") {
      const hamPuan = calculatePlacementScore(r.netler, "TYT");
      const siralama = calculateRanking(hamPuan, "TYT", "sinav");
      return {
        id: r.id,
        examSection: r.exam_section,
        denemeAdi: r.deneme_adi,
        enteredOn: r.entered_on,
        netToplam,
        sonuclar: [{ puanTuru: "TYT", label: "TYT", hamPuan, siralama }],
        eksikTytUyarisi: false,
      };
    }

    const sonuclar: PuanSonucItem[] = [];
    let eksikTytUyarisi = false;
    for (const puanTuru of AYT_PUAN_TURULERI) {
      const requiredKeys = Object.keys(PUAN_TURU_FORMUL[puanTuru].aytKatsayilar);
      const hasAll = requiredKeys.every((k) => r.netler[k] !== undefined);
      if (!hasAll) continue;
      if (puanTuru !== "DIL" && !enSonTyt) {
        eksikTytUyarisi = true;
        continue;
      }
      const combined = { ...(enSonTyt?.netler ?? {}), ...r.netler };
      const hamPuan = calculatePlacementScore(combined, puanTuru);
      const siralama = calculateRanking(hamPuan, puanTuru, "sinav");
      sonuclar.push({ puanTuru, label: PUAN_TURU_LABEL[puanTuru], hamPuan, siralama });
    }

    return { id: r.id, examSection: r.exam_section, denemeAdi: r.deneme_adi, enteredOn: r.entered_on, netToplam, sonuclar, eksikTytUyarisi };
  });

  return { loading, gosterimler, addDeneme, deleteDeneme, isLoggedIn: Boolean(user) };
}
