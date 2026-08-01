import { useEffect, useState } from "react";
import { yokAtlasService } from "@/services/yokAtlasService";
import { TRACK_TO_PUAN_TURU } from "@/utils/netCombine";
import type { TrackKey } from "@/types/track";
import type { PuanTuru } from "@/services/puanHesaplama/types";
import type { UniversiteApiSonuc } from "@/types/university";

/** YÖK Atlas'ın ham puan_turu string'i (Türkçe karakterli) ile puanHesaplama'nın iç PuanTuru enum'u farklı — bkz. constants/tracks.ts PUAN_TURU_LABEL. */
const API_PUAN_TURU_TO_INTERNAL: Record<string, PuanTuru> = { SAY: "SAY", EA: "EA", "SÖZ": "SOZ", "DİL": "DIL" };

export interface HedefBolumSecimi {
  universite: string;
  program: string;
  basari_sirasi: number;
  min_puan: number;
  puan_turu: PuanTuru;
}

interface HedefBolumSeciciProps {
  track: TrackKey;
  onSelect: (secim: HedefBolumSecimi) => void;
  secili: { universite: string; program: string; basariSirasi: number } | null;
  uyari: string | null;
}

export function HedefBolumSecici({ track, onSelect, secili, uyari }: HedefBolumSeciciProps) {
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [results, setResults] = useState<UniversiteApiSonuc[]>([]);
  const [open, setOpen] = useState(false);
  const beklenenPuanTuru = TRACK_TO_PUAN_TURU[track];

  const hasQuery = universiteQuery.trim().length >= 2 || bolumQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setResults([]);
      return;
    }
    const id = setTimeout(() => {
      yokAtlasService
        .search({
          universite: universiteQuery.trim() || undefined,
          bolum: bolumQuery.trim() || undefined,
          il: ilQuery.trim() || undefined,
          limit: 40,
        })
        .then((data) => {
          const filtered = (data.results || []).filter(
            (r) => API_PUAN_TURU_TO_INTERNAL[r.puan_turu] === beklenenPuanTuru && r.min_puan != null && r.basari_sirasi != null
          );
          setResults(filtered);
        })
        .catch(() => setResults([]));
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, bolumQuery, ilQuery, hasQuery, beklenenPuanTuru]);

  function secildi(r: UniversiteApiSonuc) {
    const puanTuru = API_PUAN_TURU_TO_INTERNAL[r.puan_turu];
    if (!puanTuru || r.min_puan == null || r.basari_sirasi == null) return;
    onSelect({ universite: r.universite, program: r.program, basari_sirasi: r.basari_sirasi, min_puan: r.min_puan, puan_turu: puanTuru });
    setUniversiteQuery("");
    setBolumQuery("");
    setIlQuery("");
    setOpen(false);
    setResults([]);
  }

  return (
    <div className="mb-4">
      <label className="text-[13px] font-medium text-textSecondary">Hedef bölümün var mı? (opsiyonel)</label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <input
          value={universiteQuery}
          onChange={(e) => {
            setUniversiteQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Üniversite"
          className="flex-[1_1_150px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <input
          value={bolumQuery}
          onChange={(e) => {
            setBolumQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Bölüm"
          className="flex-[1_1_150px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <input
          value={ilQuery}
          onChange={(e) => {
            setIlQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Şehir"
          className="flex-[1_1_110px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
      </div>
      {open && results.length > 0 && (
        <div className="mt-1.5 max-h-[220px] overflow-y-auto rounded-lg border border-borderStrong bg-card">
          {results.slice(0, 12).map((r) => (
            <button
              key={r.kilavuz_kodu}
              type="button"
              onClick={() => secildi(r)}
              className="block w-full border-b border-border px-2.5 py-2 text-left text-[12.5px] last:border-b-0 hover:bg-cardRaised"
            >
              <div className="font-medium text-textPrimary">{r.universite}</div>
              <div className="text-[11px] text-textMuted">
                {r.program} · {r.il} · ~{r.basari_sirasi?.toLocaleString("tr-TR")} sıralama
              </div>
            </button>
          ))}
        </div>
      )}
      {open && hasQuery && results.length === 0 && (
        <div className="mt-1.5 text-[11px] text-textMuted">Sonuç yok (sadece {beklenenPuanTuru} puan türüyle alan bölümler gösteriliyor).</div>
      )}
      {secili && (
        <div className="mt-2 rounded-md bg-[var(--color-positive-glow-soft)] p-2 text-[11.5px] text-positive">
          ✅ Hedef netler <strong>
            {secili.universite} — {secili.program}
          </strong>{" "}
          (~{secili.basariSirasi.toLocaleString("tr-TR")} sıralama) için hesaplanıp aşağıdaki HEDEF kutularına dolduruldu. Yine de elle
          değiştirebilirsin.
        </div>
      )}
      {uyari && <div className="mt-2 rounded-md bg-[var(--color-accent-glow-soft)] p-2 text-[11.5px] text-textPrimary">⚠️ {uyari}</div>}
    </div>
  );
}
