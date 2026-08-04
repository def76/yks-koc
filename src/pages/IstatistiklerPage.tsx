import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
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

const TABS = [
  { key: "universiteler", label: "Üniversiteler" },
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

function initialTab(param: string | null): TabKey {
  return TABS.some((t) => t.key === param) ? (param as TabKey) : "universiteler";
}

export default function IstatistiklerPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<TabKey>(() => initialTab(searchParams.get("tab")));
  const navigate = useNavigate();

  function openUniversiteInSearch(name: string) {
    navigate("/ara-karsilastir", { state: { universite: name } });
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
            <Card className="origin-top overflow-hidden p-0">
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
                    <span className="hidden shrink-0 whitespace-nowrap text-[11px] text-textMuted sm:inline">Programları gör →</span>
                  </button>
                ))}
              </div>
              <div className="border-t border-border px-3.5 py-2.5 text-[10.5px] leading-relaxed text-textMuted">
                Akademik performansa dayalı, dışarıdan gerçek bir sıralamadır; tercih sayısı ya da tahmini bir değer değildir.
              </div>
            </Card>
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
