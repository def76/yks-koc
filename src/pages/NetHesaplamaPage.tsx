import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { CalculateButton } from "@/components/ui/CalculateButton";
import { AnimatedNumber, AnimatedRanking } from "@/components/ui/AnimatedNumber";
import {
  useNetHesaplama,
  TYT_BATTERY,
  AYT_BATTERY,
  YDT_BATTERY,
  PUAN_TURU_ORDER,
  type BatterySubject,
} from "@/features/net-hesaplama/useNetHesaplama";
import type { PuanSonucu } from "@/services/puanHesaplama";

function PuanKartiSkeleton() {
  return (
    <div className="space-y-1.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-3 animate-pulse rounded bg-cardRaised" />
      ))}
    </div>
  );
}

function PuanKartiSonucGorunum({ sonuc }: { sonuc: PuanSonucu }) {
  return (
    <div className="space-y-1 text-[11.5px]">
      <div className="flex justify-between gap-2">
        <span className="text-textMuted">Ham Puan</span>
        <span className="font-mono text-textPrimary">
          <AnimatedNumber value={sonuc.hamPuan} />
        </span>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-textMuted">Sıralama (Sınav)</span>
        <span className="font-mono text-textSecondary">
          <AnimatedRanking value={sonuc.siralamaSinav} />
        </span>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-textMuted">OBP Katkısı</span>
        <span className="font-mono text-textSecondary">
          <AnimatedNumber value={sonuc.obpKatkisi} />
        </span>
      </div>
      <div className="flex justify-between gap-2 border-t border-border pt-1">
        <span className="text-textMuted">Yerleştirme Puanı</span>
        <span className="font-mono font-semibold text-textPrimary">
          <AnimatedNumber value={sonuc.yerlestirmePuani} />
        </span>
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-textMuted">Sıralama (Yerleştirme)</span>
        <span className="font-mono font-semibold text-textPrimary">
          {sonuc.siralamaYerlestirme != null ? <AnimatedRanking value={sonuc.siralamaYerlestirme} /> : "diploma notu gir"}
        </span>
      </div>
    </div>
  );
}

const PUAN_LABELS: Record<(typeof PUAN_TURU_ORDER)[number], string> = {
  TYT: "TYT",
  SAY: "Sayısal",
  EA: "Eşit Ağırlık",
  SOZ: "Sözel",
  DIL: "Dil",
};

interface SubjectRowProps {
  s: BatterySubject;
  dogru: string;
  yanlis: string;
  net: number;
  onDogruChange: (v: string) => void;
  onYanlisChange: (v: string) => void;
}

// Üst seviyede tanımlı — NetHesaplamaPage'in içinde tanımlanırsa her
// render'da yeni bir bileşen tipi sayılıp inputlar odağını kaybediyor ve
// sayfa yukarı zıplıyordu (React'in bilinen bir tuzağı).
function SubjectRow({ s, dogru, yanlis, net, onDogruChange, onYanlisChange }: SubjectRowProps) {
  return (
    <div className="flex items-end justify-between gap-2.5 border-b border-border py-2.5 last:border-b-0">
      <div className="flex-1">
        <div className="text-[13.5px] font-medium text-textPrimary">{s.label}</div>
        <div className="font-mono text-[10.5px] text-textMuted">{s.total} soru</div>
      </div>
      <TextField label="Doğru" width={56} value={dogru} onChange={onDogruChange} />
      <TextField label="Yanlış" width={56} value={yanlis} onChange={onYanlisChange} />
      <div className="min-w-[54px] text-right">
        <div className="mb-0.5 text-[9px] text-textMuted">NET</div>
        <div className="font-mono text-[15px] font-semibold text-textPrimary">{net.toFixed(2)}</div>
      </div>
    </div>
  );
}

export default function NetHesaplamaPage() {
  const {
    answers,
    setVal,
    netFor,
    diplomaNotuStr,
    setDiplomaNotuStr,
    dahaOnceYerlesti,
    setDahaOnceYerlesti,
    puanSonuclari,
    tytNetTotal,
    aytNetTotal,
    ydtNetTotal,
    downloadImage,
    handleImport,
  } = useNetHesaplama();

  const sonucRef = useRef<HTMLDivElement>(null);
  const [showResults, setShowResults] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(false);

  useEffect(() => {
    if (showResults) sonucRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showResults]);

  function revealResults() {
    setShowResults(true);
    setResultsLoading(true);
    window.setTimeout(() => setResultsLoading(false), 300);
  }

  function renderRow(s: BatterySubject) {
    return (
      <SubjectRow
        key={s.key}
        s={s}
        dogru={answers[s.key]?.dogru ?? ""}
        yanlis={answers[s.key]?.yanlis ?? ""}
        net={netFor(s).net}
        onDogruChange={(v) => setVal(s.key, "dogru", v)}
        onYanlisChange={(v) => setVal(s.key, "yanlis", v)}
      />
    );
  }

  return (
    <div>
      <Card className="mb-3.5">
        <div className="font-mono text-[11px] uppercase tracking-[1.5px] text-accent">En güncel veri — 2026 YKS</div>
        <div className="mt-2.5 text-[13px] text-textSecondary">
          Her ders için doğru ve yanlış sayını gir, net otomatik hesaplanır. <span className="font-mono text-textPrimary">net = doğru − yanlış / 4</span>
        </div>
      </Card>

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">TYT</div>
        {TYT_BATTERY.map(renderRow)}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">AYT</div>
        {AYT_BATTERY.map(renderRow)}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">YDT</div>
        {YDT_BATTERY.map(renderRow)}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">Diploma Notu / OBP</div>
        <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
          Girersen Yerleştirme Puanı ve buna karşılık gelen sıralama da hesaplanır. Boş bırakırsan sadece OBP'siz Sınav Puanı ve
          sıralaması gösterilir.
        </div>
        <div className="flex flex-wrap items-end gap-3.5">
          <TextField label="Diploma Notu (0-100)" width={140} value={diplomaNotuStr} onChange={setDiplomaNotuStr} />
          <label className="flex items-center gap-2 pb-2.5 text-[12.5px] text-textSecondary">
            <input type="checkbox" checked={dahaOnceYerlesti} onChange={(e) => setDahaOnceYerlesti(e.target.checked)} />
            Daha önce bir programa yerleştim
          </label>
        </div>
      </Card>

      <div className="mb-3.5 flex flex-col items-center gap-2">
        <CalculateButton onDone={revealResults} />
        {!showResults && <div className="text-[11.5px] text-textMuted">Sonuçlarını görmek için Hesapla'ya bas.</div>}
      </div>

      <AnimatePresence>
        {showResults && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <Card ref={sonucRef} className="mb-3.5">
              <div className="mb-1 text-[13px] font-semibold text-textPrimary">Hesaplanan Puanlarınız</div>
              <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
                Her ders önce kendi gerçek ortalama/standart sapmasına göre standart puana çevrilir, ÖSYM'nin gerçek ağırlık
                katsayılarıyla toplanır. Sıralama, bu puanın ÖSYM'nin yayınladığı gerçek 2026 dağılım tablosunda binary search +
                linear interpolation ile aranmasıyla bulunur — normal dağılım/Z-skor varsayımı kullanılmaz.
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PUAN_TURU_ORDER.map((puanTuru) => {
                  const sonuc = puanSonuclari[puanTuru];
                  return (
                    <div key={puanTuru} className="rounded-lg border border-borderStrong p-3">
                      <div className="mb-2 text-[12.5px] font-semibold text-textPrimary">{PUAN_LABELS[puanTuru]}</div>
                      {!sonuc ? (
                        <div className="text-[11.5px] text-textMuted">Bu puan türü için gerekli dersleri doldur.</div>
                      ) : resultsLoading ? (
                        <PuanKartiSkeleton />
                      ) : (
                        <PuanKartiSonucGorunum sonuc={sonuc} />
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="mb-3.5">
              <div className="flex justify-around text-center">
                <div>
                  <div className="text-[11px] text-textSecondary">TYT net</div>
                  <div className="font-mono text-lg font-semibold text-textPrimary">
                    {resultsLoading ? "—" : <AnimatedNumber value={tytNetTotal} />}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-textSecondary">AYT net</div>
                  <div className="font-mono text-lg font-semibold text-textPrimary">
                    {resultsLoading ? "—" : <AnimatedNumber value={aytNetTotal} />}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-textSecondary">YDT net</div>
                  <div className="font-mono text-lg font-semibold text-textPrimary">
                    {resultsLoading ? "—" : <AnimatedNumber value={ydtNetTotal} />}
                  </div>
                </div>
              </div>
            </Card>

            <div className="mb-2.5 flex gap-2.5">
              <Button variant="ghost" className="flex-1" onClick={downloadImage}>
                Sonucu Görsel Olarak İndir
              </Button>
              <Button variant="solid" className="flex-1" onClick={handleImport}>
                Koç Programı'na Aktar
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
