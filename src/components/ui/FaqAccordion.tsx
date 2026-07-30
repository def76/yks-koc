import { useState } from "react";
import type { FaqItem } from "@/constants/faqContent";

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-2.5">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={item.soru} className="overflow-hidden rounded-xl border border-borderStrong bg-card">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
            >
              <span className="text-[13.5px] font-semibold text-textPrimary">{item.soru}</span>
              <span className={`shrink-0 text-lg leading-none text-accent transition-transform ${isOpen ? "rotate-45" : ""}`}>+</span>
            </button>
            {isOpen && <div className="border-t border-border px-4 py-3.5 text-[12.5px] leading-relaxed text-textSecondary">{item.cevap}</div>}
          </div>
        );
      })}
    </div>
  );
}
