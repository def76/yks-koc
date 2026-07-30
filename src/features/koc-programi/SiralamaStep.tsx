import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AnimatedNumber, AnimatedRanking } from "@/components/ui/AnimatedNumber";

interface SiralamaStepProps {
  hamPuan: number;
  obpKatkisi: number;
  yerlestirmePuani: number;
  approxRanking: number;
  approxYerlestirmeRanking: number | null;
  approxTargetRanking: number;
  approxTargetYerlestirmeRanking: number | null;
  havuz: number;
  hasTargets: boolean;
  tytNet: number;
  tytTotal: number;
  aytNet: number;
  aytTotal: number;
  diplomaNotuStr: string;
  setDiplomaNotuStr: (v: string) => void;
  dahaOnceYerlesti: boolean;
  setDahaOnceYerlesti: (v: boolean) => void;
  onBack: () => void;
  onNext: () => void;
}

export function SiralamaStep({
  hamPuan,
  obpKatkisi,
  yerlestirmePuani,
  approxRanking,
  approxYerlestirmeRanking,
  approxTargetRanking,
  approxTargetYerlestirmeRanking,
  havuz,
  hasTargets,
  tytNet,
  tytTotal,
  aytNet,
  aytTotal,
  diplomaNotuStr,
  setDiplomaNotuStr,
  dahaOnceYerlesti,
  setDahaOnceYerlesti,
  onBack,
  onNext,
}: SiralamaStepProps) {
  const gosterilenSiralama = approxYerlestirmeRanking ?? approxRanking;
  const gosterilenTargetSiralama = approxTargetYerlestirmeRanking ?? approxTargetRanking;
  const fillPct = Math.max(1.5, 100 - (gosterilenSiralama / havuz) * 100);
  const targetPct = Math.min(99, Math.max(0, 100 - (gosterilenTargetSiralama / havuz) * 100));

  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setRevealed(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div>
      <div className="mb-4 flex gap-3">
        <Card className="flex-1 text-center">
          <div className="text-[11px] text-textSecondary">Mevcut sıralama</div>
          <div className="my-1 font-sora text-[28px] font-semibold text-textPrimary">
            {revealed ? <AnimatedRanking value={gosterilenSiralama} /> : "…"}
          </div>
        </Card>
        {hasTargets && (
          <Card className="flex-1 border border-textPrimary text-center">
            <div className="text-[11px] text-textSecondary">Hedef sıralama</div>
            <div className="my-1 font-sora text-[28px] font-semibold text-textPrimary">
              {revealed ? <AnimatedRanking value={gosterilenTargetSiralama} /> : "…"}
            </div>
          </Card>
        )}
      </div>

      <Card className="mb-4">
        <div className="mb-2 flex justify-between text-[11.5px] text-textSecondary">
          <span>Adayların yaklaşık ilk %{((gosterilenSiralama / havuz) * 100).toFixed(1)}'i içindesin</span>
          <span className="text-textMuted">Havuz: ~{havuz.toLocaleString("tr-TR")}</span>
        </div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-border">
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-accent transition-all duration-700 ease-out"
            style={{ width: `${revealed ? fillPct : 0}%` }}
          />
          {hasTargets && revealed && <div className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-textPrimary" style={{ left: `${targetPct}%` }} />}
        </div>
        {hasTargets && <div className="mt-1.5 text-[10.5px] text-textMuted">Dikey çizgi: hedef sıralaman</div>}
      </Card>

      <Card className="mb-4">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">Diploma Notu / OBP</div>
        <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
          Girersen Yerleştirme Puanı ve buna karşılık gelen sıralama da hesaplanır. Boş bırakırsan sadece OBP'siz Sınav Puanı ve
          sıralaması kullanılır.
        </div>
        <div className="flex flex-wrap items-end gap-3.5">
          <TextField label="Diploma Notu (0-100)" width={140} value={diplomaNotuStr} onChange={setDiplomaNotuStr} />
          <label className="flex items-center gap-2 pb-2.5 text-[12.5px] text-textSecondary">
            <input type="checkbox" checked={dahaOnceYerlesti} onChange={(e) => setDahaOnceYerlesti(e.target.checked)} />
            Daha önce bir programa yerleştim
          </label>
        </div>
      </Card>

      <Card className="mb-4">
        <div className="space-y-1 text-[12.5px]">
          <div className="flex justify-between gap-2">
            <span className="text-textMuted">Ham Puan (Sınav)</span>
            <span className="font-mono text-textPrimary">{revealed ? <AnimatedNumber value={hamPuan} /> : "…"}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-textMuted">OBP Katkısı</span>
            <span className="font-mono text-textSecondary">{revealed ? <AnimatedNumber value={obpKatkisi} /> : "…"}</span>
          </div>
          <div className="flex justify-between gap-2 border-t border-border pt-1">
            <span className="text-textMuted">Yerleştirme Puanı</span>
            <span className="font-mono font-semibold text-textPrimary">{revealed ? <AnimatedNumber value={yerlestirmePuani} /> : "…"}</span>
          </div>
        </div>
      </Card>

      <div className="mb-4 flex gap-3">
        <Card className="flex-1 text-center">
          <div className="text-[11px] text-textSecondary">TYT net</div>
          <div className="font-mono text-xl font-semibold text-textPrimary">{tytNet.toFixed(2)}</div>
          <div className="text-[11px] text-textMuted">/ {tytTotal}</div>
        </Card>
        <Card className="flex-1 text-center">
          <div className="text-[11px] text-textSecondary">AYT net</div>
          <div className="font-mono text-xl font-semibold text-textPrimary">{aytNet.toFixed(2)}</div>
          <div className="text-[11px] text-textMuted">/ {aytTotal}</div>
        </Card>
      </div>

      <Card className="mb-4 text-[12.5px] leading-relaxed text-textSecondary">
        Puan, ÖSYM'nin resmi katsayıları hiçbir yerde yayınlanmadığı için gerçek bir hesap makinesi (yerles.net) sistematik
        olarak test edilerek türetilen ham-net tabanlı formülle hesaplanıyor; sıralama ise bu puanın ÖSYM'nin yayınladığı
        gerçek 2026 dağılım tablosunda aranmasıyla bulunuyor. Gerçek ÖSYM sonucuyla karşılaştırıldığında birkaç ondalık puan
        farkla doğrulandı.
      </Card>

      <div className="flex gap-2.5">
        <Button variant="ghost" onClick={onBack}>
          Geri
        </Button>
        <Button variant="solid" className="flex-1" onClick={onNext}>
          Öncelikli konulara bak
        </Button>
      </div>
    </div>
  );
}
