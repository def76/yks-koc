import { programKarsilastirmaVerisiUret, type ProgramKarsilastirmaVerisi } from "@/utils/programGecmisiYardimci";
import type { ProgramAgaci } from "@/services/studyProgramService";

interface ProgramKarsilastirmaModalProps {
  agac1: ProgramAgaci;
  agac2: ProgramAgaci;
  onKapat: () => void;
}

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

const SATIRLAR: { label: string; deger: (v: ProgramKarsilastirmaVerisi) => string }[] = [
  { label: "Toplam Görev", deger: (v) => String(v.toplamGorev) },
  { label: "Tamamlanan Görev", deger: (v) => String(v.tamamlananGorev) },
  { label: "Toplam Dakika", deger: (v) => fmtSure(v.toplamDakika) },
  { label: "Tamamlanan Dakika", deger: (v) => fmtSure(v.tamamlananDakika) },
  { label: "Başarı Yüzdesi", deger: (v) => `%${v.basariYuzdesi.toFixed(0)}` },
  { label: "Program Süresi", deger: (v) => `${v.programSuresiGun} gün` },
  { label: "Günlük Çalışma Süresi", deger: (v) => `${v.gunlukCalismaSaati} saat` },
  { label: "Haftalık Deneme", deger: (v) => String(v.haftalikDeneme) },
];

/**
 * FAZ 7.4 — iki programı yan yana karşılaştıran kart görünümü. Grafik YOK (spec'in açık
 * isteği) — sadece satır satır metrik kartları. Veriler `programKarsilastirmaVerisiUret`
 * ile bellekteki `agac.days`/`agac.tasks`'tan hesaplanır, yeni bir Supabase sorgusu yok.
 */
export function ProgramKarsilastirmaModal({ agac1, agac2, onKapat }: ProgramKarsilastirmaModalProps) {
  const v1 = programKarsilastirmaVerisiUret(agac1);
  const v2 = programKarsilastirmaVerisiUret(agac2);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 sm:p-6" onClick={onKapat}>
      <div
        className="flex h-full w-full flex-col overflow-hidden bg-card sm:h-auto sm:max-h-[85vh] sm:w-full sm:max-w-[560px] sm:rounded-card sm:border sm:border-borderStrong"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5">
          <div className="text-[15px] font-semibold text-textPrimary">⚖️ Program Karşılaştırması</div>
          <button
            type="button"
            onClick={onKapat}
            className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div className="truncate rounded-lg bg-cardRaised px-2.5 py-2 text-center text-[12.5px] font-semibold text-textPrimary">
              {v1.programAdi}
            </div>
            <div className="truncate rounded-lg bg-cardRaised px-2.5 py-2 text-center text-[12.5px] font-semibold text-textPrimary">
              {v2.programAdi}
            </div>
          </div>

          <div className="space-y-2">
            {SATIRLAR.map((satir) => (
              <div key={satir.label} className="rounded-lg border border-border px-3 py-2">
                <div className="mb-1 text-center text-[10.5px] font-semibold uppercase tracking-wide text-textMuted">{satir.label}</div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="font-mono text-[14px] font-semibold text-textPrimary">{satir.deger(v1)}</div>
                  <div className="font-mono text-[14px] font-semibold text-textPrimary">{satir.deger(v2)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
