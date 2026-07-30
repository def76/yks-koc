import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useUniversiteAra } from "@/features/universiteler/useUniversiteAra";
import { ProgramDetayKart } from "@/features/universiteler/ProgramDetayKart";
import { useTercihList } from "@/hooks/useTercihList";
import { SAMPLE_UNIVERSITIES } from "@/constants/sampleUniversities";
import { env } from "@/lib/env";

const PUAN_FILTERS = ["Hepsi", "Sayısal", "Eşit Ağırlık", "Sözel", "Dil"] as const;

export default function UniversitelerPage() {
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [puanFilter, setPuanFilter] = useState<(typeof PUAN_FILTERS)[number]>("Hepsi");
  const [openDetayId, setOpenDetayId] = useState<string | null>(null);

  const { liveResults, status, hata } = useUniversiteAra(universiteQuery, bolumQuery, ilQuery);
  const { tercihList, addToTercih } = useTercihList();

  const baseList = liveResults || SAMPLE_UNIVERSITIES;
  const filtered = baseList
    .filter((u) => puanFilter === "Hepsi" || u.puanTuru === puanFilter)
    .filter(
      (u) =>
        liveResults ||
        ((!universiteQuery.trim() || u.name.toLowerCase().includes(universiteQuery.trim().toLowerCase())) &&
          (!bolumQuery.trim() || u.dept.toLowerCase().includes(bolumQuery.trim().toLowerCase())) &&
          (!ilQuery.trim() || u.city.toLowerCase().includes(ilQuery.trim().toLowerCase())))
    )
    .sort((a, b) => (a.approxRank || 999999) - (b.approxRank || 999999));

  return (
    <div>
      <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
        {status === "live" && <span>Canlı YÖK Atlas verisi gösteriliyor.</span>}
        {status === "loading" && <span>Aranıyor…</span>}
        {(status === "idle" || status === "offline") && (
          <span>
            {status === "offline" ? "Backend'e ulaşılamadı, " : ""}
            Örnek/temsili veri gösteriliyor. Yerel backend'in ({env.yokAtlasApiUrl}) çalıştığından emin olup üniversite, bölüm ve şehir
            alanlarından istediğine (en az 2 harf) yazarak canlı arama yapabilirsin.
          </span>
        )}
        {hata && <div className="mt-1.5 text-negative">{hata}</div>}
      </Card>

      <div className="mb-3.5 flex flex-wrap gap-2">
        <input
          placeholder="Üniversite"
          value={universiteQuery}
          onChange={(e) => setUniversiteQuery(e.target.value)}
          className="flex-[1_1_150px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <input
          placeholder="Bölüm"
          value={bolumQuery}
          onChange={(e) => setBolumQuery(e.target.value)}
          className="flex-[1_1_150px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <input
          placeholder="Şehir"
          value={ilQuery}
          onChange={(e) => setIlQuery(e.target.value)}
          className="flex-[1_1_110px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        />
        <select
          value={puanFilter}
          onChange={(e) => setPuanFilter(e.target.value as (typeof PUAN_FILTERS)[number])}
          className="rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-[13px] text-textPrimary"
        >
          {PUAN_FILTERS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {filtered.map((u) => {
        const added = tercihList.some((t) => t.id === u.id);
        const detayAcik = openDetayId === u.id;
        return (
          <Card key={u.id} className="mb-2.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-textPrimary">{u.name}</div>
                <div className="mt-0.5 text-xs text-textSecondary">
                  {u.dept} · {u.city} · {u.type}
                </div>
                <div className="mt-1 font-mono text-[11px] text-textMuted">
                  {u.approxRank ? `~${Number(u.approxRank).toLocaleString("tr-TR")}. sıralama` : "sıralama verisi yok"} · {u.puanTuru}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" className="px-3 py-2 text-xs" onClick={() => setOpenDetayId(detayAcik ? null : u.id)}>
                  {detayAcik ? "Detayı Kapat" : "Detay"}
                </Button>
                <Button
                  variant="solid"
                  className="px-3 py-2 text-xs"
                  disabled={added}
                  onClick={() => addToTercih(u)}
                >
                  {added ? "Eklendi" : "Listeye Ekle"}
                </Button>
              </div>
            </div>
            {detayAcik && (
              <div className="mt-3 border-t border-border">
                <ProgramDetayKart kilavuzKodu={u.id} />
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
