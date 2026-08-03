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
      <div className="mb-4 text-center">
        <div className="font-sora text-[20px] font-bold text-textPrimary">Koç Programı</div>
        <div className="mt-1 text-[12.5px] text-textSecondary">Programını nasıl oluşturmak istersin?</div>
      </div>

      <Card className="mb-3.5 text-center">
        <div className="mb-1.5 text-[15px] font-semibold text-textPrimary">🤖 Akıllı Koç Programı</div>
        <div className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">
          Netlerine, eksik konularına ve çalışma sürene göre otomatik program oluştur.
        </div>
        <Button variant="solid" className="w-full" onClick={onAkilli}>
          Program Oluştur
        </Button>
      </Card>

      <Card className="text-center">
        <div className="mb-1.5 text-[15px] font-semibold text-textPrimary">✍️ Kendi Programımı Oluştur</div>
        <div className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">Haftalık programını tamamen kendin planla.</div>
        <Button variant="ghost" className="w-full" onClick={onManuel} disabled={!girisYapilmisMi}>
          Manuel Program Oluştur
        </Button>
        {!girisYapilmisMi && <div className="mt-2 text-[11px] text-textMuted">Bu özellik için giriş yapmalısın.</div>}
      </Card>
    </div>
  );
}
