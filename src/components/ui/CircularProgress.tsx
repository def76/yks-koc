interface CircularProgressProps {
  pct: number;
  label: string;
  sublabel?: string;
  size?: number;
}

export function CircularProgress({ pct, label, sublabel, size = 96 }: CircularProgressProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--color-border)" strokeWidth={strokeWidth} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-sora text-lg font-semibold text-textPrimary">
          %{Math.round(clamped)}
        </div>
      </div>
      <div className="mt-2 text-center text-xs font-semibold text-textPrimary">{label}</div>
      {sublabel && <div className="text-center text-[10.5px] text-textMuted">{sublabel}</div>}
    </div>
  );
}
