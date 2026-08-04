import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";
import type { ProgramAgaci } from "@/services/studyProgramService";
import { bekleyenGorevSayisi, dersBazliIlerleme, haftalikIlerleme, tamamlananGorevSayisi } from "@/utils/programIstatistikleri";
import { programSureBilgisi } from "@/utils/dashboardIstatistikleri";
import { calismaSerisiHesapla } from "@/utils/programBildirimleri";

/** konular.json subject_key → görüntü etiketi. TYT + tüm track'lerin AYT dersleri birleşik. */
const DERS_ETIKET_HARITASI: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  TYT_SUBJECTS.forEach((s) => (map[s.key] = s.label));
  Object.values(TRACKS).forEach((t) => t.subjects.forEach((s) => (map[s.key] = s.label)));
  return map;
})();

function fmtDakika(dakika: number): string {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

function fmtTarih(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR");
}

interface ProgramIlerlemesiProps {
  dbProgram: ProgramAgaci | null;
}

/**
 * FAZ 5.0 — Hedeflerim'e eklenen "Program Durumu" + "Ders Bazlı İlerleme" bölümü.
 * Sadece SUNUM: tüm hesaplar `programIstatistikleri.ts`'ten (saf fonksiyonlar) geliyor,
 * burada tekrar hesaplanmıyor. Yeni bir DB sorgusu yok — `dbProgram`, çağıran tarafın
 * zaten (useKocProgramiState üzerinden) sahip olduğu veri.
 */
export function ProgramIlerlemesi({ dbProgram }: ProgramIlerlemesiProps) {
  if (!dbProgram) {
    return (
      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">📘 Program Durumu</div>
        <div className="text-[12px] leading-relaxed text-textMuted">
          Henüz bir çalışma programın yok.{" "}
          <Link to="/koc-programi" className="font-semibold text-accent">
            Koç Programı'nda oluştur
          </Link>
          .
        </div>
      </Card>
    );
  }

  const { program, days, tasks } = dbProgram;
  const hafta = haftalikIlerleme(tasks);
  const tamamlanan = tamamlananGorevSayisi(tasks);
  const bekleyen = bekleyenGorevSayisi(tasks);
  const dersler = dersBazliIlerleme(tasks);
  const sure = programSureBilgisi(program, days, tasks, new Date());
  const seri = calismaSerisiHesapla(days, new Date());

  return (
    <>
      <Card className="mb-3.5">
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">📘 Program Durumu</div>
        <div className="space-y-2 text-[12.5px]">
          <div className="flex justify-between">
            <span className="text-textSecondary">Durum</span>
            <span className="font-semibold text-positive">Aktif</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Başlangıç tarihi</span>
            <span className="font-mono text-textPrimary">{fmtTarih(program.created_at)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Sınav tarihi</span>
            <span className="font-mono text-textPrimary">{fmtTarih(program.exam_date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Günlük çalışma süresi</span>
            <span className="font-mono text-textPrimary">{program.daily_hours} saat</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Haftalık ilerleme</span>
            <span className="font-mono font-semibold text-accent">%{hafta.yuzde}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Tahmini bitiş tarihi</span>
            <span className="font-mono text-textPrimary">{sure.tahminiBitisTarihi ? fmtTarih(sure.tahminiBitisTarihi) : "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-textSecondary">Sınava kalan gün</span>
            <span className="font-mono font-semibold text-textPrimary">{sure.sinavaKalanGun} gün</span>
          </div>
        </div>
        <div className="my-3 border-t border-border" />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="font-mono text-[13px] font-semibold text-textPrimary">{fmtDakika(sure.toplamDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Toplam süre</div>
          </div>
          <div>
            <div className="font-mono text-[13px] font-semibold text-positive">{fmtDakika(sure.tamamlananDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Tamamlanan</div>
          </div>
          <div>
            <div className="font-mono text-[13px] font-semibold text-textSecondary">{fmtDakika(sure.kalanDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Kalan</div>
          </div>
        </div>
        <div className="my-3 border-t border-border" />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="font-mono text-[15px] font-semibold text-textPrimary">{tasks.length}</div>
            <div className="text-[10.5px] text-textMuted">Toplam görev</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-positive">{tamamlanan}</div>
            <div className="text-[10.5px] text-textMuted">Tamamlanan</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-textSecondary">{bekleyen}</div>
            <div className="text-[10.5px] text-textMuted">Bekleyen</div>
          </div>
        </div>
        <div className="my-3 border-t border-border" />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="font-mono text-[15px] font-semibold text-accent">{seri.guncelSeri}</div>
            <div className="text-[10.5px] text-textMuted">Güncel seri</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-textPrimary">{seri.enUzunSeri}</div>
            <div className="text-[10.5px] text-textMuted">En uzun seri</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-positive">{seri.toplamTamamlananGun}</div>
            <div className="text-[10.5px] text-textMuted">Tamamlanan gün</div>
          </div>
        </div>
      </Card>

      <Card className="mb-3.5">
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">📊 Ders Bazlı İlerleme</div>
        {dersler.length === 0 ? (
          <div className="text-[12px] leading-relaxed text-textMuted">Ders bazlı analiz programın ilerleyen sürümünde aktif olacaktır.</div>
        ) : (
          <div className="space-y-3">
            {dersler.map((d) => (
              <div key={d.subjectKey}>
                <div className="mb-1 flex items-baseline justify-between">
                  <span className="text-[12px] font-semibold text-textPrimary">{DERS_ETIKET_HARITASI[d.subjectKey] ?? d.subjectKey}</span>
                  <span className="font-mono text-[11px] text-textMuted">%{d.yuzde}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${d.yuzde}%` }} />
                </div>
                <div className="mt-1 text-right font-mono text-[10.5px] text-textMuted">
                  {fmtDakika(d.tamamlananDakika)} / {fmtDakika(d.toplamDakika)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
