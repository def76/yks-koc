import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface ModSecimEkraniProps {
  onAkilli: () => void;
  onManuel: () => void;
  /** Manuel program kaydı giriş gerektirir (bkz. useKocProgramiState.handleManuelProgramKaydet) — misafirse kart bilgilendirici şekilde disabled olur. */
  girisYapilmisMi: boolean;
}

/**
 * FAZ 6.3 — Koç Programı'nın yeni giriş ekranı: kullanıcı "Akıllı Koç Programı" (mevcut
 * sihirbaz, hiç değişmedi) ile "Kendi Programımı Oluştur" (yeni, manuel) arasında seçim
 * yapar. Tamamen SUNUM — hiçbir hesap/DB çağrısı yok.
 */
export function ModSecimEkrani({ onAkilli, onManuel, girisYapilmisMi }: ModSecimEkraniProps) {
  return (
    <div>
      <div className="mb-5 text-center">
        <div className="font-sora text-[22px] font-bold text-textPrimary">
          YKS<span className="text-accent">Pusulan</span> Akıllı Koç
        </div>
        <div className="mt-1.5 text-[13px] text-textSecondary">Sana özel hazırlanan çalışma planını takip et.</div>
      </div>

      <Card className="mb-3.5 overflow-hidden text-center" style={{ borderColor: "var(--color-accent)" }}>
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-accent-glow-soft)] text-[22px] shadow-[0_0_0_6px_var(--color-accent-glow-soft)]">
          🤖
        </div>
        <div className="mb-1.5 text-[15.5px] font-semibold text-textPrimary">Akıllı Koç Programı</div>
        <div className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">
          Netlerine, eksik konularına ve çalışma sürene göre otomatik program oluştur.
        </div>
        <Button variant="accent" className="w-full" onClick={onAkilli}>
          Program Oluştur →
        </Button>
      </Card>

      <Card className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-cardRaised text-[22px]">✍️</div>
        <div className="mb-1.5 text-[15.5px] font-semibold text-textPrimary">Kendi Programımı Oluştur</div>
        <div className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">Haftalık programını tamamen kendin planla.</div>
        <Button
          variant="ghost"
          className="w-full text-accent"
          style={{ borderColor: "var(--color-accent)" }}
          onClick={onManuel}
          disabled={!girisYapilmisMi}
        >
          Manuel Program Oluştur
        </Button>
        {!girisYapilmisMi && <div className="mt-2 text-[11px] text-textMuted">Bu özellik için giriş yapmalısın.</div>}
      </Card>
    </div>
  );
}
