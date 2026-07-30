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

export function NetInputRow({ label, total, value, onChange, targetValue = "", onTargetChange, showTarget }: NetInputRowProps) {
  return (
    <div className="flex items-center justify-between gap-2.5 border-b border-border py-2.5">
      <div className="flex-1">
        <div className="font-sans text-sm font-medium text-textPrimary">{label}</div>
        <div className="font-mono text-[11px] text-textMuted">{total} soru</div>
      </div>
      <div className="flex gap-2">
        <div>
          {showTarget && <div className="mb-0.5 text-center text-[9px] text-textMuted">MEVCUT</div>}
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
            <div className="mb-0.5 text-center text-[9px] text-textMuted">HEDEF</div>
            <input
              type="number"
              min="0"
              max={total}
              step="0.25"
              value={targetValue}
              placeholder="0"
              onChange={(e) => onTargetChange?.(clampNet(e.target.value, total))}
              className="w-16 rounded-[8px] border-[1.5px] border-textPrimary bg-textPrimary px-2 py-1.5 text-right font-mono text-sm font-medium text-bg outline-none transition-all duration-200 hover:shadow-input-hover focus:shadow-input-focus"
            />
          </div>
        )}
      </div>
    </div>
  );
}
