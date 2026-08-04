import { Card } from "@/components/ui/Card";

interface DashboardHeroProps {
  karsilama: string;
  isim: string;
  programAdi: string | null;
  sinavaKalanGun: number | null;
  gunlukCalismaHedefiSaat: number | null;
}

/**
 * FAZ 8.0 — Dashboard'un en üstündeki, sayfanın "hero"su. Tamamen SUNUM — hiçbir hesap
 * yapmaz, `useDashboard`'un zaten hesapladığı hazır değerleri gösterir (bkz. useDashboard.ts,
 * `gunSelamlamasi`/`programAdiUret`/`programSureBilgisi` — hepsi mevcut saf fonksiyonlar).
 */
export function DashboardHero({ karsilama, isim, programAdi, sinavaKalanGun, gunlukCalismaHedefiSaat }: DashboardHeroProps) {
  return (
    <Card className="mb-3.5 bg-cardRaised">
      <div className="font-sora text-[24px] font-bold leading-tight text-textPrimary sm:text-[28px]">
        {karsilama}, {isim} 👋
      </div>
      <div className="mt-1 text-[12.5px] text-textSecondary">
        YKS<span className="text-accent">Pusulan</span> bugün de hedeflerine ulaşmanda sana yardımcı olacak.
      </div>

      {(programAdi || sinavaKalanGun !== null || gunlukCalismaHedefiSaat !== null) && (
        <div className="mt-3.5 flex flex-wrap gap-2">
          {programAdi && (
            <div className="rounded-full bg-[var(--color-glass-light)] px-3 py-1.5 text-[12px] font-semibold text-textPrimary">
              📘 {programAdi}
            </div>
          )}
          {sinavaKalanGun !== null && (
            <div className="rounded-full bg-[var(--color-glass-light)] px-3 py-1.5 text-[12px] font-semibold text-textPrimary">
              ⏳ Sınava <span className="font-mono text-accent">{sinavaKalanGun}</span> gün kaldı
            </div>
          )}
          {gunlukCalismaHedefiSaat !== null && (
            <div className="rounded-full bg-[var(--color-glass-light)] px-3 py-1.5 text-[12px] font-semibold text-textPrimary">
              🎯 Günlük hedef: <span className="font-mono text-accent">{gunlukCalismaHedefiSaat}</span> saat
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
