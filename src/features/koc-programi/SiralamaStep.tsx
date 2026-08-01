import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AnimatedNumber, AnimatedRanking } from "@/components/ui/AnimatedNumber";

interface SiralamaStepProps {
  hedefBolum: { universite: string; program: string; basariSirasi: number } | null;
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
  hedefBolum,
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

  const currentPctStr = ((gosterilenSiralama / havuz) * 100).toFixed(1).replace(".", ",");
  const targetPctStr = ((gosterilenTargetSiralama / havuz) * 100).toFixed(1).replace(".", ",");
  const kisiFarki = Math.round(gosterilenSiralama - gosterilenTargetSiralama);

  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setRevealed(true), 300);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div>
      {hasTargets && revealed && (
        <Card className="mb-4 text-center">
          <div className="flex items-center justify-around gap-2">
            <div>
              <div className="text-[11px] text-textSecondary">📈 Şu anki durum</div>
              <div className="mt-1 font-mono text-lg font-bold text-textPrimary">~{Math.round(gosterilenSiralama).toLocaleString("tr-TR")}</div>
            </div>
            <div className="text-lg text-textMuted">⬇️</div>
            <div>
              <div className="text-[11px] text-textSecondary">🎯 Hedef</div>
              <div className="mt-1 font-mono text-lg font-bold text-accent">~{Math.round(gosterilenTargetSiralama).toLocaleString("tr-TR")}</div>
            </div>
          </div>

          {kisiFarki > 0 ? (
            <div className="mt-3.5 rounded-xl bg-[var(--color-accent-glow-soft)] py-3">
              <div className="text-2xl">🔥</div>
              <div className="mt-1 px-3 text-sm font-semibold leading-snug text-textPrimary">
                {hedefBolum ? (
                  <>
                    {hedefBolum.universite} {hedefBolum.program} için ~{hedefBolum.basariSirasi.toLocaleString("tr-TR")} sıralama
                    gerekiyor — {kisiFarki.toLocaleString("tr-TR")} kişi geçmelisin.
                  </>
                ) : (
                  <>{kisiFarki.toLocaleString("tr-TR")} kişi geçmen gerekiyor</>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-3.5 rounded-xl bg-[var(--color-positive-glow-soft)] py-3 text-sm font-semibold text-positive">
              🎉 Hedefine şu anki netlerinle ulaşmış durumdasın!
            </div>
          )}

          <div className="mt-3.5 space-y-0.5 text-[11.5px] text-textSecondary">
            <div>İlk %{currentPctStr} içindesin.</div>
            <div>Hedef ilk %{targetPctStr}.</div>
          </div>
        </Card>
      )}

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
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">Diploma Notu / OBP</div>
        <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
          Girersen Yerleştirme Puanı ve buna karşılık gelen sıralama da hesaplanır. Boş bırakırsan sadece OBP'siz Sınav Puanı ve
          sıralaması kullanılır.
        </div>
        <div className="flex flex-wrap items-end gap-3.5">
          <TextField label="Diploma Notu (0-100)" width={140} value={diplomaNotuStr} onChange={setDiplomaNotuStr} />
          {diplomaNotuStr !== "" && (
            <div className="mb-2.5 flex items-center gap-1.5 rounded-full bg-[var(--color-positive-glow-soft)] px-3 py-1.5 text-[12.5px] font-semibold text-positive">
              🟢 +{obpKatkisi.toFixed(2)} puan
            </div>
          )}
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

      <Card className="mb-4">
        <div className="mb-1 flex items-center gap-2 text-[13px] font-semibold text-textPrimary">
          <span>💡</span> Hesaplama Hakkında
        </div>
        <div className="text-[12px] leading-relaxed text-textSecondary">
          2026 ÖSYM yerleştirme verileriyle hesaplanmıştır. Yaklaşık ±500-1500 sıralama farkı oluşabilir.
        </div>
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
