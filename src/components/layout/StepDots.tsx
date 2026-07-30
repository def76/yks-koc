interface StepDotsProps {
  step: number;
  setStep: (step: number) => void;
  maxReached: number;
}

const LABELS = ["Netler", "Sıralama", "Öncelik", "Program"];

export function StepDots({ step, setStep, maxReached }: StepDotsProps) {
  return (
    <div className="mb-6 flex gap-1.5">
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
              className={`flex h-[26px] w-[26px] items-center justify-center rounded-full border-[1.5px] font-mono text-xs font-semibold ${
                active || filled ? "border-textPrimary" : "border-borderStrong"
              } ${filled && !active ? "bg-textPrimary text-bg" : "bg-transparent text-textPrimary"}`}
            >
              {n}
            </div>
            <span className={`font-sans text-[11px] ${active ? "font-medium text-textPrimary" : "font-normal text-textSecondary"}`}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
