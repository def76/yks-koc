import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface SubjectGap {
  key: string;
  label: string;
  ratio: number;
  netAcigi: number;
  mevcutNet: number;
  hedefNet: number;
  total: number;
  zorluk: number;
  agirlik: number;
  tahminiPuanKazanci: number;
  tahminiHafta: number;
}

interface OncelikStepProps {
  priority: SubjectGap[];
  strong: SubjectGap[];
  hasTargets: boolean;
  onBack: () => void;
  onNext: () => void;
}

function fmt(n: number) {
  return Number(n.toFixed(1)).toString();
}

/** "Neden?" açıklaması, öncelik skorunun bileşenlerinden (zorluk, ağırlık, net açığı) otomatik üretilir — elle yazılmaz. */
function buildGerekce(s: SubjectGap): string {
  const zorlukIfade =
    s.zorluk <= 0.8
      ? "müfredatı görece kısa olduğu için net kazanmak ucuz"
      : s.zorluk >= 1.3
        ? "zor bir ders olsa da net başına puan katkısı yüksek"
        : "orta zorlukta ama net açığı büyük";
  return `${s.label} önce, çünkü ${zorlukIfade} ve ${s.total} soruda ${fmt(s.netAcigi)} net açığın var (1 net ~${s.agirlik.toFixed(2)} puan getiriyor) — en hızlı kazanç burada.`;
}

export function OncelikStep({ priority, strong, onBack, onNext }: OncelikStepProps) {
  const [acikNeden, setAcikNeden] = useState<Set<string>>(new Set());

  function toggleNeden(key: string) {
    setAcikNeden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div>
      <Card className="mb-3">
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Önce bunlara odaklan</div>
        {priority.map((s) => (
          <div key={s.key} className="mb-1.5 rounded-lg bg-textPrimary px-2.5 py-2">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-bg">
                {s.label}
                {s.netAcigi > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleNeden(s.key)}
                    title="Neden?"
                    className="flex h-4 w-4 items-center justify-center rounded-full border border-bg text-[9px] font-bold leading-none text-bg opacity-60 hover:opacity-100"
                  >
                    i
                  </button>
                )}
              </span>
              <span className="font-mono text-xs font-semibold text-bg">
                {s.netAcigi > 0 ? `+${fmt(s.netAcigi)} net` : "Hedefe ulaştın"}
              </span>
            </div>
            {s.netAcigi > 0 && (
              <div className="mt-1 font-mono text-[10.5px] text-bg opacity-70">
                ~{fmt(s.tahminiPuanKazanci)} puan · ~{s.tahminiHafta} hafta
              </div>
            )}
            {acikNeden.has(s.key) && s.netAcigi > 0 && (
              <div className="mt-1.5 border-l-2 border-bg py-0.5 pl-2 text-[11px] leading-relaxed text-bg opacity-80">{buildGerekce(s)}</div>
            )}
          </div>
        ))}
      </Card>
      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textSecondary">İyi durumdasın</div>
        {strong.length === 0 && <div className="text-[12.5px] text-textMuted">Henüz güçlü bir ders yok, önce zayıfları toparlayalım.</div>}
        {strong.map((s) => (
          <div key={s.key} className="mb-1.5 flex items-center justify-between rounded-lg border border-borderStrong px-2.5 py-2">
            <span className="text-[13.5px] font-medium text-textPrimary">{s.label}</span>
            <span className="font-mono text-xs font-semibold text-textSecondary">
              {fmt(s.mevcutNet)} / {fmt(s.hedefNet)} net
            </span>
          </div>
        ))}
      </Card>
      <div className="mt-4 flex gap-2.5">
        <Button variant="ghost" onClick={onBack}>
          Geri
        </Button>
        <Button variant="solid" className="flex-1" onClick={onNext}>
          Çalışma programını oluştur
        </Button>
      </div>
    </div>
  );
}
