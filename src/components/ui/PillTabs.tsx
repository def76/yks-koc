interface PillTabsProps<T extends string> {
  items: { key: T; label: string }[];
  active: T;
  onChange: (key: T) => void;
  size?: "sm" | "md";
}

export function PillTabs<T extends string>({ items, active, onChange, size = "md" }: PillTabsProps<T>) {
  const padding = size === "sm" ? "px-3.5 py-[7px] text-xs" : "px-4 py-2 text-[12.5px]";
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <button
            key={item.key}
            onClick={() => onChange(item.key)}
            className={`rounded-full border-none font-sans font-semibold ${padding} ${isActive ? "bg-accent text-accentText" : "bg-card text-textSecondary"}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
