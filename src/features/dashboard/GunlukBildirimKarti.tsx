import { Card } from "@/components/ui/Card";
import type { BildirimTuru, GunlukBildirim } from "@/utils/programBildirimleri";

const TUR_STIL: Record<BildirimTuru, string> = {
  success: "border-positive bg-cardRaised",
  warning: "border-negative bg-cardRaised",
  info: "border-accent bg-cardRaised",
  neutral: "border-borderStrong bg-card",
};

const TUR_EMOJI: Record<BildirimTuru, string> = {
  success: "🎉",
  warning: "⚠️",
  info: "📣",
  neutral: "📘",
};

interface GunlukBildirimKartiProps {
  bildirim: GunlukBildirim;
}

/**
 * FAZ 6.0 — Dashboard'un en üstündeki tek satırlık, tamamen deterministic bildirim
 * kartı. Sadece SUNUM: mesajı `programBildirimleri.gunlukBildirimMesaji()` üretiyor.
 */
export function GunlukBildirimKarti({ bildirim }: GunlukBildirimKartiProps) {
  return (
    <Card className={`mb-3.5 ${TUR_STIL[bildirim.tur]}`}>
      <div className="flex items-start gap-2.5">
        <span className="text-[18px] leading-none">{TUR_EMOJI[bildirim.tur]}</span>
        <div>
          <div className="text-[13px] font-semibold text-textPrimary">{bildirim.baslik}</div>
          <div className="mt-0.5 text-[12px] leading-relaxed text-textSecondary">{bildirim.mesaj}</div>
        </div>
      </div>
    </Card>
  );
}
