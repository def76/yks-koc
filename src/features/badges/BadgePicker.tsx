import { useBadges } from "@/features/badges/useBadges";

export function BadgePicker() {
  const { loaded, badges, earnedCodes, selectedBadge, selectBadge } = useBadges();

  if (!loaded) return null;

  return (
    <div>
      <div className="mb-3 text-[13px] font-semibold text-textPrimary">Rozetlerim</div>
      {earnedCodes.size === 0 && (
        <div className="mb-3 text-[12px] leading-relaxed text-textMuted">Henüz rozet kazanmadın — çalışmaya devam et, ilk rozetin yakında!</div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {badges.map((b) => {
          const earned = earnedCodes.has(b.code);
          const selected = selectedBadge?.code === b.code;
          return (
            <button
              key={b.code}
              type="button"
              disabled={!earned}
              onClick={() => selectBadge(selected ? null : b.code)}
              className={`flex items-center gap-2 rounded-lg border-[1.5px] px-2.5 py-2 text-left transition-all duration-[220ms] ease-out ${
                !earned
                  ? "border-border opacity-30 grayscale"
                  : selected
                    ? "border-accent bg-cardRaised shadow-[0_4px_18px_-6px_var(--color-accent-glow-soft)] ring-1 ring-accent"
                    : "border-borderStrong hover:-translate-y-0.5 hover:border-accent/60 hover:bg-cardRaised hover:shadow-md"
              }`}
            >
              <span className="text-lg">{b.icon}</span>
              <div className="min-w-0">
                <div className="truncate text-[12px] font-semibold text-textPrimary">{b.label}</div>
                <div className="truncate text-[10.5px] text-textMuted">{b.description}</div>
              </div>
            </button>
          );
        })}
      </div>
      {selectedBadge && (
        <div className="mt-2.5 text-[11px] text-textMuted">
          "{selectedBadge.label}" rozetin profilinde gösteriliyor — kaldırmak için tekrar tıkla.
        </div>
      )}
    </div>
  );
}
