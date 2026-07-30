import { useEffect, useState } from "react";
import { yokAtlasService } from "@/services/yokAtlasService";
import { PUAN_TURU_LABEL } from "@/constants/tracks";
import type { NormalizedUniversite } from "@/types/university";

function normalizeApiResult(r: {
  kilavuz_kodu: number;
  universite: string;
  il: string;
  universite_turu: string;
  program: string;
  puan_turu: string;
  basari_sirasi: number | null;
}): NormalizedUniversite {
  return {
    id: String(r.kilavuz_kodu),
    name: r.universite,
    city: r.il,
    type: r.universite_turu === "DEVLET" ? "Devlet" : "Vakıf",
    dept: r.program,
    puanTuru: PUAN_TURU_LABEL[r.puan_turu] || r.puan_turu,
    approxRank: r.basari_sirasi,
    live: true,
  };
}

export function useUniversiteAra(universiteQuery: string, bolumQuery: string, ilQuery: string) {
  const [liveResults, setLiveResults] = useState<NormalizedUniversite[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "offline">("idle");
  const [hata, setHata] = useState("");

  const hasQuery = universiteQuery.trim().length >= 2 || bolumQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setLiveResults(null);
      setStatus("idle");
      setHata("");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      yokAtlasService
        .search({
          universite: universiteQuery.trim() || undefined,
          bolum: bolumQuery.trim() || undefined,
          il: ilQuery.trim() || undefined,
          limit: 300,
        })
        .then((data) => {
          setLiveResults((data.results || []).map(normalizeApiResult));
          setHata(data.hata ? `Tam eşleşme bulunamadı (${data.hata}).` : "");
          setStatus("live");
        })
        .catch(() => {
          setLiveResults(null);
          setStatus("offline");
        });
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, bolumQuery, ilQuery, hasQuery]);

  return { liveResults, status, hata, hasQuery };
}
