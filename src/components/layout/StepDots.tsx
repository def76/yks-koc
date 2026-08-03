interface StepDotsProps {
  step: number;
  setStep: (step: number) => void;
  maxReached: number;
}

const LABELS = ["Netler", "Sıralama", "Konular", "Program"];

export function StepDots({ step, setStep, maxReached }: StepDotsProps) {
  const progressPct = LABELS.length > 1 ? ((Math.min(step, LABELS.length) - 1) / (LABELS.length - 1)) * 100 : 0;

  return (
    <div className="mb-6">
      <div className="relative mb-1.5 flex gap-1.5">
        <div className="absolute left-0 right-0 top-[13px] -z-10 mx-[13px] h-[2px] rounded-full bg-border" />
        <div
          className="absolute left-0 top-[13px] -z-10 ml-[13px] h-[2px] rounded-full bg-accent transition-all duration-300"
          style={{ width: `calc(${progressPct}% - ${progressPct > 0 ? 26 : 0}px)` }}
        />
        {LABELS.map((label, i) => {
          const n = i + 1;
          const filled = n <= maxReached;
          const active = n === step;
          return (
            <button
              key={label}
              onClick={() => filled && setStep(n)}
              className="flex flex-1 cursor-pointer flex-col items-center gap-1.5 border-none bg-transparent p-0 disabled:cursor-default"
              disabled={!filled}
            >
              <div
                className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] font-mono text-xs font-semibold transition-all duration-200 ${
                  active
                    ? "border-accent bg-accent text-accentText shadow-[0_0_0_4px_var(--color-accent-glow-soft)]"
                    : filled
                      ? "border-accent bg-accent text-accentText"
                      : "border-borderStrong bg-cardRaised text-textSecondary"
                }`}
              >
                {n}
              </div>
              <span className={`font-sans text-[11px] ${active ? "font-semibold text-accent" : filled ? "font-medium text-textPrimary" : "font-normal text-textMuted"}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
