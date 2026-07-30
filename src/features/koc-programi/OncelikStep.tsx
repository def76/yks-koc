import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface SubjectGap {
  key: string;
  label: string;
  ratio: number;
  gap: number;
}

interface OncelikStepProps {
  priority: SubjectGap[];
  strong: SubjectGap[];
  hasTargets: boolean;
  onBack: () => void;
  onNext: () => void;
}

export function OncelikStep({ priority, strong, hasTargets, onBack, onNext }: OncelikStepProps) {
  return (
    <div>
      <Card className="mb-3">
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Önce bunlara odaklan</div>
        {priority.map((s) => (
          <div key={s.key} className="mb-1.5 flex items-center justify-between rounded-lg bg-textPrimary px-2.5 py-2">
            <span className="text-[13.5px] font-medium text-bg">{s.label}</span>
            <span className="font-mono text-xs font-semibold text-bg">
              {hasTargets ? `+${s.gap.toFixed(1)} net gerek` : `%${Math.round(s.ratio * 100)}`}
            </span>
          </div>
        ))}
      </Card>
      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textSecondary">İyi durumdasın</div>
        {strong.length === 0 && <div className="text-[12.5px] text-textMuted">Henüz güçlü bir ders yok, önce zayıfları toparlayalım.</div>}
        {strong.map((s) => (
          <div key={s.key} className="mb-1.5 flex items-center justify-between rounded-lg border border-borderStrong px-2.5 py-2">
            <span className="text-[13.5px] font-medium text-textPrimary">{s.label}</span>
            <span className="font-mono text-xs font-semibold text-textSecondary">%{Math.round(s.ratio * 100)}</span>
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
