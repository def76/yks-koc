import { useState } from "react";
import type { FaqItem } from "@/constants/faqContent";

/**
 * FAZ 8.1 — sadece görsel/UX iyileştirmesi (ikon boyutu, başlık belirginliği, yumuşak
 * açılış animasyonu, hover/açık-kart vurgusu, boşluk dengesi). Accordion mantığı
 * (tek `openIndex` state'i, tıklayınca aç/kapa) DEĞİŞMEDİ — yeni state/özellik yok.
 */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <div className="space-y-3">
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div
            key={item.soru}
            className={`overflow-hidden rounded-xl border bg-card transition-all duration-[220ms] ease-out hover:-translate-y-0.5 hover:shadow-md ${
              isOpen
                ? "border-accent bg-cardRaised shadow-[0_4px_18px_-6px_var(--color-accent-glow-soft)] hover:border-accent"
                : "border-borderStrong hover:border-accent/50"
            }`}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-[14.5px] font-bold leading-snug text-textPrimary">{item.soru}</span>
              <span
                className={`shrink-0 text-2xl leading-none transition-transform duration-300 ease-out ${
                  isOpen ? "rotate-45 text-accent" : "text-textMuted"
                }`}
              >
                +
              </span>
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                <div className="border-t border-border px-5 py-4 text-[13px] leading-relaxed text-textSecondary">{item.cevap}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
