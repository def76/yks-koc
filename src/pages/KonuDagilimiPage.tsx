import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { TYT_YEARS, TYT_TOPIC_DAGILIMI } from "@/constants/tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "@/constants/aytDagilim";
import { konuToplam } from "@/utils/topics";
import { useTopicProgress } from "@/hooks/useTopicProgress";
import type { TopicStatusDb } from "@/supabase/types";

type Sinav = "tyt" | "ayt";

const STATUS_LABEL: Record<TopicStatusDb, string> = {
  baslanmadi: "Başlanmadı",
  devam_ediyor: "Devam ediyor",
  tamamlandi: "Tamamlandı",
};
const STATUS_STYLE: Record<TopicStatusDb, string> = {
  baslanmadi: "border-borderStrong text-textMuted",
  devam_ediyor: "border-accent text-accent",
  tamamlandi: "border-positive text-positive",
};

export default function KonuDagilimiPage() {
  const [sinav, setSinav] = useState<Sinav>("tyt");
  const { getStatus, cycleStatus, subjectProgress } = useTopicProgress();
  const dagilim = sinav === "tyt" ? TYT_TOPIC_DAGILIMI : AYT_TOPIC_DAGILIMI;
  const subjectKeys = Object.keys(dagilim);
  const [subjectKey, setSubjectKey] = useState(subjectKeys[0]);

  const examSection = sinav === "tyt" ? "TYT" : "AYT";
  const subject = dagilim[subjectKey] || dagilim[subjectKeys[0]];
  const years = sinav === "tyt" ? TYT_YEARS : subject.years!;
  const sorted = [...subject.konular].sort((a, b) => konuToplam(b) - konuToplam(a));
  const maxToplam = Math.max(...sorted.map(konuToplam));
  const progress = subjectProgress(examSection, subjectKey, sorted.map((k) => k.konu));

  function selectSinav(next: Sinav) {
    setSinav(next);
    const firstKey = Object.keys(next === "tyt" ? TYT_TOPIC_DAGILIMI : AYT_TOPIC_DAGILIMI)[0];
    setSubjectKey(firstKey);
  }

  return (
    <div>
      <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
        {years[0]}-{years[years.length - 1]} yılları arasında {sinav.toUpperCase()}'de hangi konudan kaç soru geldiğini gösterir. En çok soru
        gelen konular üstte — sınırlı zamanın varsa önce onlara odaklan.
      </Card>

      <div className="mb-2.5 flex gap-1.5">
        {(["tyt", "ayt"] as const).map((s) => (
          <button
            key={s}
            onClick={() => selectSinav(s)}
            className={`rounded-full px-4 py-[7px] text-[12.5px] font-semibold ${
              sinav === s ? "border-none bg-accent text-accentText" : "border-[1.5px] border-borderStrong bg-transparent text-textSecondary"
            }`}
          >
            {s.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {subjectKeys.map((key) => (
          <button
            key={key}
            onClick={() => setSubjectKey(key)}
            className={`rounded-full border-none px-3.5 py-[7px] font-sans text-xs font-semibold ${
              subjectKey === key ? "bg-textPrimary text-bg" : "bg-card text-textSecondary"
            }`}
          >
            {dagilim[key].label}
          </button>
        ))}
      </div>

      <Card className="mb-3.5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <div className="font-sora text-[17px] font-bold text-textPrimary">{subject.label}</div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-cardRaised px-2.5 py-1 text-[11px] font-semibold text-textPrimary">%{progress.pct} tamamlandı</span>
            <span className="text-[11px] text-textMuted">{subject.soruSayisi ? `Yıllık ${subject.soruSayisi} soru` : "Yıllık soru sayısı değişken"}</span>
          </div>
        </div>
        {sorted.map((k) => {
          const toplam = konuToplam(k);
          const widthPct = maxToplam ? (toplam / maxToplam) * 100 : 0;
          const status = getStatus(examSection, subjectKey, k.konu);
          return (
            <div key={k.konu} className="mb-3">
              <div className="mb-1 flex items-center justify-between gap-2.5 text-[12.5px]">
                <span className="text-textPrimary">{k.konu}</span>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-textSecondary">{toplam}</span>
                  <button
                    onClick={() => cycleStatus(examSection, subjectKey, k.konu)}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_STYLE[status]}`}
                  >
                    {STATUS_LABEL[status]}
                  </button>
                </div>
              </div>
              <div className="h-2 overflow-hidden rounded bg-border">
                <div className="h-full rounded bg-accent" style={{ width: `${widthPct}%` }} />
              </div>
            </div>
          );
        })}
      </Card>

      {/* Eski tablo aynen duruyor; mobilde 10 sütun sığsın diye yazı/padding küçültülüyor
          (md ve üstünde orijinal boyutlara dönüyor), yapı değişmedi. */}
      <Card className="overflow-x-auto !px-1.5 !py-3 md:!px-6 md:!py-[22px]">
        <table className="w-full border-collapse text-[9px] md:text-xs">
          <thead>
            <tr>
              <th className="whitespace-nowrap border-b border-border px-1 py-1 text-left font-medium text-textMuted md:px-2 md:py-1.5">Konu</th>
              {years.map((y) => (
                <th
                  key={y}
                  className="whitespace-nowrap border-b border-border px-1 py-1 text-right font-medium text-textMuted md:px-2 md:py-1.5"
                >
                  {y}
                </th>
              ))}
              <th className="whitespace-nowrap border-b border-border px-1 py-1 text-right font-medium text-textMuted md:px-2 md:py-1.5">
                Toplam
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((k) => (
              <tr key={k.konu}>
                <td className="border-b border-border px-1 py-1 text-textPrimary md:px-2 md:py-1.5">{k.konu}</td>
                {k.yillar.map((v, i) => (
                  <td
                    key={i}
                    className={`border-b border-border px-1 py-1 text-right font-mono md:px-2 md:py-1.5 ${v ? "text-textPrimary" : "text-textMuted"}`}
                  >
                    {v || "–"}
                  </td>
                ))}
                <td className="border-b border-border px-1 py-1 text-right font-mono font-semibold text-textPrimary md:px-2 md:py-1.5">
                  {konuToplam(k)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
