import { Fragment, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { yokAtlasService } from "@/services/yokAtlasService";
import { ProgramDetayKart } from "@/features/universiteler/ProgramDetayKart";
import { TOP_UNIVERSITIES_TR } from "@/constants/topUniversities";
import {
  GENEL_ISTIHDAM,
  LISANS_ISTIHDAM_TOP5,
  ON_LISANS_ISTIHDAM_TOP5,
  LISANS_HIZLI_IS_BULMA,
  ON_LISANS_HIZLI_IS_BULMA,
  LISANS_EN_YUKSEK_KAZANC,
  ON_LISANS_EN_YUKSEK_KAZANC,
  LISANS_ALAN_UYUMU,
  ON_LISANS_ALAN_UYUMU,
} from "@/constants/jobMarketData";
import { env } from "@/lib/env";
import type { UniversiteApiSonuc } from "@/types/university";

type EnrichedResult = UniversiteApiSonuc & {
  id: string;
  _yon: "zorlasiyor" | "kolaylasiyor" | "sabit" | null;
  _delta: number | null;
};

const TABS = [
  { key: "universiteler", label: "Üniversiteler" },
  { key: "sehirler", label: "Ara & Karşılaştır" },
  { key: "isbulma", label: "İş Bulma" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

const MEDAL = ["🥇", "🥈", "🥉"];

function RankedStatList({
  title,
  items,
  unit,
}: {
  title: string;
  items: { bolum: string; deger: number; yil?: number }[];
  unit: string;
}) {
  return (
    <Card className="mb-3.5 overflow-hidden p-0">
      <div className="border-b border-border px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-textMuted">{title}</div>
      {items.map((it, i) => (
        <div key={it.bolum} className="flex items-center gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0">
          <span className="w-6 shrink-0 text-center font-mono text-[12px] font-semibold text-textMuted">{i + 1}</span>
          <span className="flex-1 text-[13px] font-medium text-textPrimary">
            {it.bolum}
            {it.yil && <span className="ml-1.5 rounded bg-cardRaised px-1.5 py-0.5 text-[9.5px] font-semibold text-textMuted">{it.yil}</span>}
          </span>
          <span className="whitespace-nowrap font-mono text-[12.5px] font-semibold text-textPrimary">
            {it.deger.toLocaleString("tr-TR")}
            {unit}
          </span>
        </div>
      ))}
    </Card>
  );
}

function NameOnlyList({ title, items }: { title: string; items: string[] }) {
  return (
    <Card className="mb-3.5 overflow-hidden p-0">
      <div className="border-b border-border px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-textMuted">{title}</div>
      {items.map((name, i) => (
        <div key={name} className="flex items-center gap-3 border-b border-border px-3.5 py-2.5 last:border-b-0">
          <span className="w-6 shrink-0 text-center font-mono text-[12px] font-semibold text-textMuted">{i + 1}</span>
          <span className="flex-1 text-[13px] font-medium text-textPrimary">{name}</span>
        </div>
      ))}
    </Card>
  );
}

function AlanUyumuListesi({ title, items }: { title: string; items: { alan: string; oran: number }[] }) {
  return (
    <Card className="mb-3.5 overflow-hidden p-0">
      <div className="border-b border-border px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-textMuted">{title}</div>
      {items.map((it) => (
        <div key={it.alan} className="border-b border-border px-3.5 py-2.5 last:border-b-0">
          <div className="mb-1 flex items-center justify-between text-[12.5px]">
            <span className="font-medium text-textPrimary">{it.alan}</span>
            <span className="font-mono font-semibold text-textPrimary">%{it.oran.toLocaleString("tr-TR")}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded bg-border">
            <div className="h-full rounded bg-accent" style={{ width: `${it.oran}%` }} />
          </div>
        </div>
      ))}
    </Card>
  );
}

export default function IstatistiklerPage() {
  const [tab, setTab] = useState<TabKey>("universiteler");
  const [universiteQuery, setUniversiteQuery] = useState("");
  const [bolumQuery, setBolumQuery] = useState("");
  const [ilQuery, setIlQuery] = useState("");
  const [results, setResults] = useState<UniversiteApiSonuc[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "offline">("idle");
  const [hata, setHata] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<"basari_sirasi" | "min_puan">("basari_sirasi");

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

  const sorted = [...enriched].sort((a, b) => {
    if (sortKey === "basari_sirasi") return (a.basari_sirasi ?? Infinity) - (b.basari_sirasi ?? Infinity);
    if (sortKey === "min_puan") return (b.min_puan ?? 0) - (a.min_puan ?? 0);
    return 0;
  });

  function openUniversiteInSearch(name: string) {
    setUniversiteQuery(name);
    setBolumQuery("");
    setIlQuery("");
    setTab("sehirler");
  }

  return (
    <div>
      <div className="mb-3.5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full border-[1.5px] px-4 py-2 text-[12.5px] font-semibold transition-colors ${
              tab === t.key ? "border-accent bg-accent text-accentText" : "border-borderStrong text-textSecondary hover:bg-cardRaised"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.15 }}
        >
          {tab === "universiteler" && (
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border px-3.5 py-2.5 text-[11px] font-medium uppercase tracking-wide text-textMuted">
                En İyi Eğitim Veren Üniversiteler
              </div>
              <div>
                {TOP_UNIVERSITIES_TR.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => openUniversiteInSearch(name)}
                    className="flex w-full items-center gap-3 border-b border-border px-3.5 py-2.5 text-left last:border-b-0 hover:bg-cardRaised"
                  >
                    <span className="w-7 shrink-0 text-center font-mono text-[13px] font-semibold text-textMuted">{MEDAL[i] ?? i + 1}</span>
                    <span className="flex-1 text-[13px] font-medium text-textPrimary">{name}</span>
                    <span className="whitespace-nowrap text-[11px] text-textMuted">Programları gör →</span>
                  </button>
                ))}
              </div>
              <div className="border-t border-border px-3.5 py-2.5 text-[10.5px] leading-relaxed text-textMuted">
                Akademik performansa dayalı, dışarıdan gerçek bir sıralamadır; tercih sayısı ya da tahmini bir değer değildir.
              </div>
            </Card>
          )}

          {tab === "sehirler" && (
            <div>
              <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
                {status === "live" && (
                  <span>Canlı YÖK Atlas verisiyle karşılaştırma. Bir satırın "Grafik" butonuna basarak 4 yıllık trendi görebilirsin.</span>
                )}
                {status === "loading" && <span>Aranıyor…</span>}
                {status === "idle" && (
                  <span>Üniversite, bölüm veya şehir alanlarından istediğine (en az 2 harf) yazarak karşılaştırma tablosunu oluştur.</span>
                )}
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

              {sorted.length === 0 && status !== "loading" && (
                <Card className="text-center text-[13px] text-textMuted">{hasQuery ? "Sonuç bulunamadı." : "Karşılaştırmak için yukarıdan ara."}</Card>
              )}

              {sorted.length > 0 && (
                <Card className="overflow-hidden p-0">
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
                          <th className="whitespace-nowrap border-b border-border px-3.5 py-2.5 text-right font-medium text-textMuted">
                            Yıllık Değişim
                          </th>
                          <th className="border-b border-border px-3.5 py-2.5"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((r) => (
                          <Fragment key={r.id}>
                            <tr className={selectedId === r.id ? "" : "border-b border-border"}>
                              <td className="px-3.5 py-2.5">
                                <div className="font-semibold text-textPrimary">{r.universite}</div>
                                <div className="mt-px text-[11px] text-textSecondary">
                                  {r.program} · {r.il}
                                </div>
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-textPrimary">
                                {r.min_puan ? Number(r.min_puan).toFixed(2) : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-textPrimary">
                                {r.basari_sirasi ? Number(r.basari_sirasi).toLocaleString("tr-TR") : "—"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-[11.5px]">
                                {r._yon === "zorlasiyor" && (
                                  <span className="text-negative">▲ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>
                                )}
                                {r._yon === "kolaylasiyor" && (
                                  <span className="text-positive">▼ {Math.abs(r._delta as number).toLocaleString("tr-TR")}</span>
                                )}
                                {r._yon === "sabit" && <span className="text-textMuted">— sabit</span>}
                                {r._yon == null && <span className="text-textMuted">—</span>}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                <Button
                                  variant="ghost"
                                  className="px-3 py-1.5 text-[11.5px]"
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
              )}
            </div>
          )}

          {tab === "isbulma" && (
            <div>
              <div className="mb-3.5 grid grid-cols-2 gap-2.5">
                <Card className="text-center">
                  <div className="font-mono text-xl font-semibold text-textPrimary">%{GENEL_ISTIHDAM.lisansOrani2025}</div>
                  <div className="text-[11px] text-textSecondary">Lisans kayıtlı istihdam oranı</div>
                </Card>
                <Card className="text-center">
                  <div className="font-mono text-xl font-semibold text-textPrimary">%{GENEL_ISTIHDAM.onLisansOrani2025}</div>
                  <div className="text-[11px] text-textSecondary">Ön lisans kayıtlı istihdam oranı</div>
                </Card>
                <Card className="text-center">
                  <div className="font-mono text-xl font-semibold text-textPrimary">{GENEL_ISTIHDAM.lisansIlkIsSuresi2025} ay</div>
                  <div className="text-[11px] text-textSecondary">Lisans ort. ilk iş bulma süresi</div>
                </Card>
                <Card className="text-center">
                  <div className="font-mono text-xl font-semibold text-textPrimary">{GENEL_ISTIHDAM.onLisansIlkIsSuresi2025} ay</div>
                  <div className="text-[11px] text-textSecondary">Ön lisans ort. ilk iş bulma süresi</div>
                </Card>
              </div>

              <RankedStatList
                title="Kayıtlı İstihdam Oranı En Yüksek 5 Lisans Bölümü"
                items={LISANS_ISTIHDAM_TOP5.map((x) => ({ bolum: x.bolum, deger: x.oran }))}
                unit="%"
              />
              <RankedStatList
                title="Kayıtlı İstihdam Oranı En Yüksek 5 Ön Lisans Bölümü"
                items={ON_LISANS_ISTIHDAM_TOP5.map((x) => ({ bolum: x.bolum, deger: x.oran }))}
                unit="%"
              />
              <RankedStatList
                title="En Hızlı İş Bulunan 5 Lisans Bölümü"
                items={LISANS_HIZLI_IS_BULMA.map((x) => ({ bolum: x.bolum, deger: x.ay }))}
                unit=" ay"
              />
              <RankedStatList
                title="En Hızlı İş Bulunan 10 Ön Lisans Bölümü"
                items={ON_LISANS_HIZLI_IS_BULMA.map((x) => ({ bolum: x.bolum, deger: x.ay, yil: x.yil }))}
                unit=" ay"
              />
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <NameOnlyList title="En Yüksek Kazançlı 5 Lisans Bölümü" items={LISANS_EN_YUKSEK_KAZANC} />
                <NameOnlyList title="En Yüksek Kazançlı 5 Ön Lisans Bölümü" items={ON_LISANS_EN_YUKSEK_KAZANC} />
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <AlanUyumuListesi title="Lisans — Kendi Alanında Çalışma Oranı" items={LISANS_ALAN_UYUMU} />
                <AlanUyumuListesi title="Ön Lisans — Kendi Alanında Çalışma Oranı" items={ON_LISANS_ALAN_UYUMU} />
              </div>

              <Card className="text-[10.5px] leading-relaxed text-textMuted">
                Kaynak: TÜİK, Yükseköğretim İstihdam Göstergeleri 2025 (SGK kayıtlarına dayalı resmi istatistik).
              </Card>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
