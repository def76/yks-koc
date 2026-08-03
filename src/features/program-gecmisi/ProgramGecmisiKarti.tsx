import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TRACKS } from "@/constants/tracks";
import { haftalikIlerleme, tamamlananGorevSayisi, bekleyenGorevSayisi, toplamGorevSayisi, toplamDakika } from "@/utils/programIstatistikleri";
import { programAdiUret } from "@/utils/programGecmisiYardimci";
import type { ProgramAgaci } from "@/services/studyProgramService";

interface ProgramGecmisiKartiProps {
  agac: ProgramAgaci;
  islemSuruyor: boolean;
  onAc: () => void;
  onArsivle: () => void;
  onSil: () => void;
  onKopyala: () => void;
  onDetay: () => void;
  onAdDegistir: (yeniAd: string) => void;
  /** FAZ 7.4 — "Karşılaştır" modu açıkken kart üstünde bir seçim kutusu gösterilir; kapalıyken hiçbiri render edilmez. */
  karsilastirmaModuAcik: boolean;
  secili: boolean;
  /** En fazla 2 program seçilebilir — 2 dolu ve bu kart seçili değilken disabled olur (üçüncüyü engellemek için). */
  seciimDevreDisi: boolean;
  onSecimDegistir: () => void;
}

function fmtTarih(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

/** `updated_at` DB'de her satırda otomatik dolu (bkz. migrations/0013) — "gerçekten
 * güncellendi" ayrımı saniye farkına bakılarak yapılıyor, yeni bir alan eklenmiyor. */
function guncellenmisMi(program: ProgramAgaci["program"]) {
  return new Date(program.updated_at).getTime() - new Date(program.created_at).getTime() > 1000;
}

/**
 * FAZ 6.2 — Program Geçmişi'nde tek bir `study_programs` satırını özetleyen kart.
 * Tamamen SUNUM — istatistikler `programIstatistikleri.ts`'in (FAZ 5.0) mevcut saf
 * fonksiyonlarıyla hesaplanır, yeni bir hesap algoritması YAZILMAZ.
 */
export function ProgramGecmisiKarti({
  agac,
  islemSuruyor,
  onAc,
  onArsivle,
  onSil,
  onKopyala,
  onDetay,
  onAdDegistir,
  karsilastirmaModuAcik,
  secili,
  seciimDevreDisi,
  onSecimDegistir,
}: ProgramGecmisiKartiProps) {
  const { program, days, tasks } = agac;
  const aktif = program.durum === "aktif";
  const ilerleme = haftalikIlerleme(tasks);
  const haftalikDenemeSayisi = days.filter((d) => d.gun_turu === "deneme").length;
  const programAdi = programAdiUret(program.track, program.name);

  const [duzenleniyor, setDuzenleniyor] = useState(false);
  const [taslakAd, setTaslakAd] = useState(programAdi);

  function duzenlemeyiAc() {
    setTaslakAd(program.name ?? "");
    setDuzenleniyor(true);
  }

  function kaydet() {
    onAdDegistir(taslakAd);
    setDuzenleniyor(false);
  }

  return (
    <Card className={`min-w-0 ${secili ? "ring-2 ring-accent" : ""}`}>
      {karsilastirmaModuAcik && (
        <label className="mb-2.5 flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-textSecondary">
          <input type="checkbox" checked={secili} disabled={seciimDevreDisi} onChange={onSecimDegistir} />
          Karşılaştırmak için seç {seciimDevreDisi && "(en fazla 2)"}
        </label>
      )}

      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${
            aktif ? "bg-accent text-accentText" : "bg-cardRaised text-textSecondary"
          }`}
        >
          {aktif ? "🟢 Aktif" : "📦 Arşiv"}
        </span>
        <div className="flex items-center gap-1.5">
          {program.notes?.trim() && (
            <span className="rounded-full bg-cardRaised px-2 py-1 text-[9.5px] font-semibold text-textMuted" title={program.notes}>
              📝 Not mevcut
            </span>
          )}
          <span className="text-[10.5px] text-textMuted">{TRACKS[program.track].label}</span>
        </div>
      </div>

      {duzenleniyor ? (
        <div className="mb-2 flex items-center gap-1.5">
          <input
            type="text"
            autoFocus
            value={taslakAd}
            onChange={(e) => setTaslakAd(e.target.value)}
            placeholder={programAdi}
            className="min-w-0 flex-1 rounded border border-borderStrong bg-cardRaised px-2 py-1 text-[12.5px] text-textPrimary"
          />
          <button
            type="button"
            onClick={kaydet}
            disabled={islemSuruyor}
            className="shrink-0 rounded-full bg-accent px-2 py-1 text-[10px] font-semibold text-accentText disabled:opacity-40"
          >
            Kaydet
          </button>
          <button
            type="button"
            onClick={() => setDuzenleniyor(false)}
            className="shrink-0 rounded-full border border-borderStrong px-2 py-1 text-[10px] font-semibold text-textSecondary"
          >
            İptal
          </button>
        </div>
      ) : (
        <div className="mb-2 flex items-center gap-1.5">
          <div className="min-w-0 flex-1 truncate text-[13.5px] font-semibold text-textPrimary">{programAdi}</div>
          <button
            type="button"
            onClick={duzenlemeyiAc}
            title="Program adını değiştir"
            className="shrink-0 rounded px-1 text-textMuted hover:bg-cardRaised hover:text-textPrimary"
          >
            ✏️
          </button>
        </div>
      )}

      <div className="mb-2.5 space-y-1 text-[12px] text-textSecondary">
        <div>
          Oluşturulma: <span className="font-medium text-textPrimary">{fmtTarih(program.created_at)}</span>
        </div>
        {guncellenmisMi(program) && (
          <div>
            Son güncelleme: <span className="font-medium text-textPrimary">{fmtTarih(program.updated_at)}</span>
          </div>
        )}
        <div>
          Sınav tarihi: <span className="font-medium text-textPrimary">{fmtTarih(program.exam_date)}</span>
        </div>
        <div>
          Günlük çalışma: <span className="font-medium text-textPrimary">{program.daily_hours} saat</span>
        </div>
        <div>
          Haftalık deneme: <span className="font-medium text-textPrimary">{haftalikDenemeSayisi}</span>
        </div>
        <div>
          Toplam çalışma süresi: <span className="font-medium text-textPrimary">{fmtSure(toplamDakika(tasks))}</span>
        </div>
        <div>
          Toplam gün: <span className="font-medium text-textPrimary">{days.length}</span>
        </div>
      </div>

      <div className="mb-1 flex items-center justify-between text-[11px] text-textMuted">
        <span>Tamamlanma</span>
        <span className="font-mono font-semibold text-textPrimary">%{ilerleme.yuzde.toFixed(0)}</span>
      </div>
      <div className="mb-2.5 h-2 overflow-hidden rounded bg-border">
        <div className="h-full rounded bg-accent" style={{ width: `${ilerleme.yuzde}%` }} />
      </div>

      <div className="mb-3.5 grid grid-cols-3 gap-1.5 text-center text-[10.5px] text-textMuted">
        <div>
          <div className="font-mono text-[13px] font-semibold text-textPrimary">{toplamGorevSayisi(tasks)}</div>
          Toplam görev
        </div>
        <div>
          <div className="font-mono text-[13px] font-semibold text-positive">{tamamlananGorevSayisi(tasks)}</div>
          Tamamlanan
        </div>
        <div>
          <div className="font-mono text-[13px] font-semibold text-textPrimary">{bekleyenGorevSayisi(tasks)}</div>
          Kalan
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {!aktif && (
          <Button variant="accent" className="!px-3 !py-1.5 !text-[11px]" onClick={onAc} disabled={islemSuruyor}>
            Aç
          </Button>
        )}
        {aktif && (
          <Button variant="ghost" className="!px-3 !py-1.5 !text-[11px]" onClick={onArsivle} disabled={islemSuruyor}>
            Arşivle
          </Button>
        )}
        <Button variant="ghost" className="!px-3 !py-1.5 !text-[11px]" onClick={onDetay} disabled={islemSuruyor}>
          🔍 Detayları Gör
        </Button>
        <Button variant="ghost" className="!px-3 !py-1.5 !text-[11px]" onClick={onKopyala} disabled={islemSuruyor}>
          📄 Kopyala
        </Button>
        <Button variant="ghost" className="!px-3 !py-1.5 !text-[11px] !border-negative !text-negative" onClick={onSil} disabled={islemSuruyor}>
          🗑️ Sil
        </Button>
      </div>
    </Card>
  );
}
