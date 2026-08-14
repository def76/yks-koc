import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { yokAtlasService } from "@/services/yokAtlasService";
import { ProgramDetayKart } from "@/features/universiteler/ProgramDetayKart";
import { env } from "@/lib/env";
import type { UniversiteApiSonuc } from "@/types/university";

type EnrichedResult = UniversiteApiSonuc & {
  id: string;
  _yon: "zorlasiyor" | "kolaylasiyor" | "sabit" | null;
  _delta: number | null;
};

export default function AraKarsilastirPage() {
  const location = useLocation();
  const gelenUniversite = (location.state as { universite?: string } | null)?.universite ?? "";

  const [universiteQuery, setUniversiteQuery] = useState(gelenUniversite);
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [results, setResults] = useState<UniversiteApiSonuc[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "offline">("idle");
  const [hata, setHata] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<"basari_sirasi" | "min_puan">("basari_sirasi");
  const [turFilter, setTurFilter] = useState<"hepsi" | "DEVLET" | "VAKIF">("hepsi");

  const hasQuery = universiteQuery.trim().length >= 2 || bolumQuery.trim().length >= 2 || ilQuery.trim().length >= 2;

  useEffect(() => {
    if (!hasQuery) {
      setResults([]);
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
          setResults(data.results || []);
          setHata(data.hata ? `Tam eşleşme bulunamadı (${data.hata}).` : "");
          setStatus("live");
        })
        .catch(() => {
          setResults([]);
          setStatus("offline");
        });
    }, 400);
    return () => clearTimeout(id);
  }, [universiteQuery, bolumQuery, ilQuery, hasQuery]);

  const enriched: EnrichedResult[] = results.map((r) => {
    const hist = r.gecmis_yillar || [];
    const onceki = hist.find((y) => y.basari_sirasi != null);
    let yon: EnrichedResult["_yon"] = null;
    let delta: number | null = null;
    if (onceki && r.basari_sirasi != null) {
      delta = r.basari_sirasi - (onceki.basari_sirasi as number);
      yon = delta < 0 ? "zorlasiyor" : delta > 0 ? "kolaylasiyor" : "sabit";
    }
    return { ...r, id: String(r.kilavuz_kodu), _yon: yon, _delta: delta };
  });

  const filtered = turFilter === "hepsi" ? enriched : enriched.filter((r) => r.universite_turu === turFilter);

  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === "basari_sirasi") return (a.basari_sirasi ?? Infinity) - (b.basari_sirasi ?? Infinity);
    if (sortKey === "min_puan") return (b.min_puan ?? 0) - (a.min_puan ?? 0);
    return 0;
  });

  return (
    <div>
      <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
        {status === "live" && (
          <span>Canlı YÖK Atlas verisiyle karşılaştırma. Bir satırın "Grafik" butonuna basarak 4 yıllık trendi görebilirsin.</span>
        )}
        {status === "loading" && <span>Aranıyor…</span>}
        {status === "idle" && <span>Üniversite, bölüm veya şehir alanlarından istediğine yazarak karşılaştırma tablosunu oluştur.</span>}
        {status === "offline" && <span>Backend'e ulaşılamadı. Yerel backend'in ({env.yokAtlasApiUrl}) çalıştığından emin ol.</span>}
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
      </div>

      <div className="mb-3.5 flex gap-1.5">
        {(
          [
            { key: "hepsi", label: "Hepsi" },
            { key: "DEVLET", label: "Devlet" },
            { key: "VAKIF", label: "Vakıf" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setTurFilter(opt.key)}
            className={`rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              turFilter === opt.key
                ? "border-accent bg-accent text-accentText"
                : "border-borderStrong bg-cardRaised text-textSecondary hover:border-accent"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {sorted.length === 0 && status !== "loading" && (
        <Card className="text-center text-[13px] text-textMuted">{hasQuery ? "Sonuç bulunamadı." : "Karşılaştırmak için yukarıdan ara."}</Card>
      )}

      {sorted.length > 0 && (
        <>
          {/* Kart listesi: tablo 5 sütunla (uzun üniversite/bölüm isimleri dahil) dar-orta genişlikte
              (md, 768-1024px) sıkışıp satırları düzensizce sarıyordu — bu yüzden kart görünümü lg (1024px)
              altında kullanılıyor, tablo sadece gerçekten geniş masaüstünde açılıyor. */}
          <div className="flex flex-col gap-2.5 lg:hidden">
            {sorted.map((r) => (
              <Card key={r.id} className="p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-accent">{r.universite}</div>
                    <div className="mt-px text-[11px] text-textPrimary">
                      {r.program} · {r.il}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    className="shrink-0 !px-3 !py-1.5 !text-[11.5px]"
                    onClick={() => setSelectedId(selectedId === r.id ? null : r.id)}
                  >
                    {selectedId === r.id ? "Kapat" : "Grafik"}
                  </Button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-[9px] uppercase tracking-wide text-textMuted">Taban Puan</div>
                    <div className="mt-0.5 font-mono text-[12px] text-textPrimary">
                      {r.min_puan ? Number(r.min_puan).toFixed(2) : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wide text-textMuted">Başarı Sırası</div>
                    <div className="mt-0.5 font-mono text-[12px] text-textPrimary">
                      {r.basari_sirasi ? Number(r.basari_sirasi).toLocaleString("tr-TR") : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] uppercase tracking-wide text-textMuted">Yıllık Değişim</div>
                    <div className="mt-0.5 font-mono text-[12px]">
                      {r._yon === "zorlasiyor" && <span className="text-negative">▲ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>}
                      {r._yon === "kolaylasiyor" && <span className="text-positive">▼ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>}
                      {r._yon === "sabit" && <span className="text-textMuted">— sabit</span>}
                      {r._yon == null && <span className="text-textMuted">—</span>}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Mobil grafik modalı: hover/transform'lu ata elementlerden (Card) etkilenmemesi için
              body'ye portal ile taşınıyor — aksi halde position:fixed, dokunma sonrası "hover"
              durumuna giren Card'ın transform'una göre konumlanıp tam ekranı kaplamıyordu. */}
          {selectedId &&
            createPortal(
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-xl lg:hidden"
                onClick={() => setSelectedId(null)}
              >
                <div
                  className="relative max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-card border border-border bg-card p-4 shadow-glass"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Kapat"
                    className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-textMuted hover:bg-cardRaised hover:text-textPrimary"
                  >
                    ✕
                  </button>
                  <div className="mb-1 pr-8 text-[13px] font-semibold text-accent">
                    {sorted.find((r) => r.id === selectedId)?.universite}
                  </div>
                  <ProgramDetayKart kilavuzKodu={selectedId} />
                </div>
              </div>,
              document.body,
            )}

          {/* Geniş masaüstü: mevcut tablo, değişmedi */}
          <Card className="hidden origin-top overflow-hidden p-0 lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[12.5px]">
                <thead>
                  <tr>
                    <th className="border-b border-border px-3.5 py-2.5 text-left font-medium text-textMuted">Üniversite / Bölüm</th>
                    <th
                      onClick={() => setSortKey("min_puan")}
                      className={`cursor-pointer whitespace-nowrap border-b border-border px-3.5 py-2.5 text-right font-medium ${
                        sortKey === "min_puan" ? "text-accent" : "text-textMuted"
                      }`}
                    >
                      Taban Puan
                    </th>
                    <th
                      onClick={() => setSortKey("basari_sirasi")}
                      className={`cursor-pointer whitespace-nowrap border-b border-border px-3.5 py-2.5 text-right font-medium ${
                        sortKey === "basari_sirasi" ? "text-accent" : "text-textMuted"
                      }`}
                    >
                      Başarı Sırası
                    </th>
                    <th className="whitespace-nowrap border-b border-border px-3.5 py-2.5 text-right font-medium text-textMuted">Yıllık Değişim</th>
                    <th className="border-b border-border px-3.5 py-2.5"></th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r) => (
                    <Fragment key={r.id}>
                      <tr className={selectedId === r.id ? "" : "border-b border-border"}>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-accent">{r.universite}</div>
                          <div className="mt-px text-[11px] text-textPrimary">
                            {r.program} · {r.il}
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-textPrimary">{r.min_puan ? Number(r.min_puan).toFixed(2) : "—"}</td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-textPrimary">
                          {r.basari_sirasi ? Number(r.basari_sirasi).toLocaleString("tr-TR") : "—"}
                        </td>
                        <td className="px-3.5 py-2.5 text-right font-mono text-[11.5px]">
                          {r._yon === "zorlasiyor" && <span className="text-negative">▲ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>}
                          {r._yon === "kolaylasiyor" && <span className="text-positive">▼ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>}
                          {r._yon === "sabit" && <span className="text-textMuted">— sabit</span>}
                          {r._yon == null && <span className="text-textMuted">—</span>}
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <Button
                            variant="ghost"
                            className="!px-3 !py-1.5 whitespace-nowrap !text-[11.5px]"
                            onClick={() => setSelectedId(selectedId === r.id ? null : r.id)}
                          >
                            {selectedId === r.id ? "Kapat" : "Grafik"}
                          </Button>
                        </td>
                      </tr>
                      {selectedId === r.id && (
                        <tr className="border-b border-border">
                          <td colSpan={5} className="px-3.5 pb-[18px] pt-0">
                            <ProgramDetayKart kilavuzKodu={r.id} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
