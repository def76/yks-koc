import { clampNet } from "@/utils/net";

interface NetInputRowProps {
  label: string;
  total: number;
  value: string | number;
  onChange: (value: string | number) => void;
  targetValue?: string | number;
  onTargetChange?: (value: string | number) => void;
  showTarget?: boolean;
}

function formatNet(n: number) {
  return Number(n.toFixed(2)).toString();
}

export function NetInputRow({ label, total, value, onChange, targetValue = "", onTargetChange, showTarget }: NetInputRowProps) {
  const hasProgress = showTarget && value !== "" && value != null && targetValue !== "" && targetValue != null;
  const diff = hasProgress ? Number(targetValue) - Number(value) : 0;

  return (
    <div className="border-b border-border py-2.5">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex-1">
          <div className="font-sans text-sm font-medium text-textPrimary">{label}</div>
          <div className="font-mono text-[11px] text-textMuted">{total} soru</div>
        </div>
        <div className="flex gap-2">
          <div>
            {showTarget && <div className="mb-0.5 text-center text-[9px] font-semibold text-textMuted">MEVCUT</div>}
            <input
              type="number"
              min="0"
              max={total}
              step="0.25"
              value={value}
              placeholder="0"
              onChange={(e) => onChange(clampNet(e.target.value, total))}
              className="w-16 rounded-[8px] border-[1.5px] border-borderStrong bg-cardRaised px-2 py-1.5 text-right font-mono text-sm font-medium text-textPrimary outline-none transition-all duration-200 hover:border-accent hover:shadow-input-hover focus:border-accent focus:shadow-input-focus"
            />
          </div>
          {showTarget && (
            <div>
              <div className="mb-0.5 text-center text-[9px] font-semibold text-positive">HEDEF</div>
              <input
                type="number"
                min="0"
                max={total}
                step="0.25"
                value={targetValue}
                placeholder="0"
                onChange={(e) => onTargetChange?.(clampNet(e.target.value, total))}
                className="w-16 rounded-[8px] border-2 border-positive bg-cardRaised px-2 py-1.5 text-right font-mono text-sm font-medium text-textPrimary outline-none transition-all duration-200 hover:shadow-input-hover focus:shadow-input-focus"
              />
            </div>
          )}
        </div>
      </div>
      {hasProgress && (
        <div className={`mt-1 font-mono text-[11px] ${diff > 0 ? "text-positive" : "text-textMuted"}`}>
          {formatNet(Number(value))} → {formatNet(Number(targetValue))} ({diff >= 0 ? "+" : ""}
          {formatNet(diff)} net)
        </div>
      )}
    </div>
  );
}
