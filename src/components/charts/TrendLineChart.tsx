import { useState } from "react";

interface TrendPoint {
  yil: string | number | null;
  value: number | null;
}

interface TrendLineChartProps {
  title: string;
  subtitle?: string;
  points: TrendPoint[];
  formatValue: (v: number) => string;
}

export function TrendLineChart({ title, subtitle, points, formatValue }: TrendLineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const valid = points.filter((p): p is { yil: string | number; value: number } => p.value != null && p.value !== 0);

  const W = 560;
  const H = 150;
  const padX = 10;
  const padTop = 18;
  const padBottom = 26;

  if (valid.length < 2) {
    return (
      <div className="mb-1">
        <div className="mb-1 text-xs font-semibold text-textPrimary">{title}</div>
        <div className="text-[11.5px] text-textMuted">Grafik için yeterli geçmiş veri yok.</div>
      </div>
    );
  }

  const values = valid.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const range = max - min;

  const xFor = (i: number) => padX + (i / (valid.length - 1)) * (W - padX * 2);
  const yFor = (v: number) => padTop + (1 - (v - min) / range) * (H - padTop - padBottom);

  const linePath = valid.map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.value).toFixed(1)}`).join(" ");
  const lastIdx = valid.length - 1;
  const hovered = hoverIdx != null ? valid[hoverIdx] : null;

  return (
    <div className="mb-1">
      <div className={`text-xs font-semibold text-textPrimary ${subtitle ? "mb-0.5" : "mb-2"}`}>{title}</div>
      {subtitle && <div className="mb-2 text-[10.5px] text-textMuted">{subtitle}</div>}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full overflow-visible">
          <line x1={padX} x2={W - padX} y1={yFor(max)} y2={yFor(max)} stroke="var(--color-border)" strokeWidth="1" />
          <line x1={padX} x2={W - padX} y1={yFor(min)} y2={yFor(min)} stroke="var(--color-border)" strokeWidth="1" />
          <text x={padX} y={yFor(max) - 6} fontSize="10" fill="var(--color-text-muted)" fontFamily="'IBM Plex Mono', monospace">
            {formatValue(max)}
          </text>
          <text x={padX} y={yFor(min) + 16} fontSize="10" fill="var(--color-text-muted)" fontFamily="'IBM Plex Mono', monospace">
            {formatValue(min)}
          </text>
          <path d={linePath} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {valid.map((p, i) => (
            <g key={p.yil} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx((h) => (h === i ? null : h))} className="cursor-pointer">
              <circle cx={xFor(i)} cy={yFor(p.value)} r="12" fill="transparent" />
              <circle cx={xFor(i)} cy={yFor(p.value)} r="4" fill="var(--color-accent)" stroke="var(--color-card)" strokeWidth="2" />
            </g>
          ))}
        </svg>
        <div
          className="pointer-events-none absolute whitespace-nowrap font-mono text-[11px] font-semibold text-textPrimary"
          style={{
            left: `${(xFor(lastIdx) / W) * 100}%`,
            top: `${(yFor(valid[lastIdx].value) / H) * 100}%`,
            transform: "translate(-100%, -140%)",
          }}
        >
          {valid[lastIdx].yil}: {formatValue(valid[lastIdx].value)}
        </div>
        {hovered && hoverIdx !== lastIdx && (
          <div
            className="pointer-events-none absolute whitespace-nowrap rounded-md bg-textPrimary px-[7px] py-[3px] font-mono text-[11px] font-semibold text-bg"
            style={{
              left: `${(xFor(hoverIdx as number) / W) * 100}%`,
              top: `${(yFor(hovered.value) / H) * 100}%`,
              transform: "translate(-50%, -140%)",
            }}
          >
            {hovered.yil}: {formatValue(hovered.value)}
          </div>
        )}
      </div>
    </div>
  );
}
