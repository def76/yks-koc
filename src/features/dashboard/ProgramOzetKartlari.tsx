import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { GunOzeti, IlerlemeOzeti, YaklasanDeneme } from "@/utils/programIstatistikleri";
import type { CalismaSerisi, ProgramUyarisi } from "@/utils/programBildirimleri";
import type { StudyDurumDb } from "@/supabase/types";

const DURUM_ETIKETI: Record<StudyDurumDb, string> = {
  bekliyor: "Bekliyor",
  devam_ediyor: "Devam ediyor",
  tamamlandi: "Tamamlandı",
  atlanildi: "Atlandı",
};

const DURUM_EMOJI: Record<StudyDurumDb, string> = {
  bekliyor: "⏳",
  devam_ediyor: "🔄",
  tamamlandi: "✅",
  atlanildi: "❌",
};

function fmtDakika(dakika: number): string {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

interface HaftaGorevSayilari {
  toplam: number;
  tamamlanan: number;
  bekleyen: number;
}

interface ProgramOzetKartlariProps {
  programVarMi: boolean;
  bugunTarihi: string;
  gunOzeti: GunOzeti;
  bugununDurumu: StudyDurumDb | null;
  haftaOzeti: IlerlemeOzeti | null;
  haftaGorevSayilari: HaftaGorevSayilari | null;
  yaklasanDenemeler: YaklasanDeneme[];
  programMotivasyonMesaji: string;
  calismaSerisi: CalismaSerisi | null;
  programUyarilari: ProgramUyarisi[];
}

const HIZLI_AKSIYONLAR = [
  { to: "/koc-programi", label: "Programa Git", emoji: "📘" },
  { to: "/hedeflerim", label: "Hedeflerim", emoji: "🎯" },
  { to: "/net-hesaplama", label: "Net Takibi", emoji: "🧮" },
  { to: "/net-gecmisi", label: "Deneme Sonuçları", emoji: "📝" },
];

/**
 * FAZ 5.0 — Dashboard'daki "canlı program" bölümü. Tamamen SUNUM katmanı: hiçbir hesap
 * yapmıyor, hiçbir DB çağrısı yapmıyor — tüm veriyi `useDashboard`'un (dolayısıyla
 * `programIstatistikleri.ts`'in) zaten hesapladığı hazır özet olarak alıyor.
 */
export function ProgramOzetKartlari({
  programVarMi,
  bugunTarihi,
  gunOzeti,
  bugununDurumu,
  haftaOzeti,
  haftaGorevSayilari,
  yaklasanDenemeler,
  programMotivasyonMesaji,
  calismaSerisi,
  programUyarilari,
}: ProgramOzetKartlariProps) {
  if (!programVarMi) {
    return (
      <Card className="mb-3.5 text-center">
        <div className="mb-2 text-[13px] font-semibold text-textPrimary">📘 Henüz bir çalışma programın yok</div>
        <div className="mb-3 text-[12px] leading-relaxed text-textSecondary">
          Koç Programı'nda netlerini gir, önceliklerini belirle ve sana özel haftalık bir program oluştur.
        </div>
        <Link to="/koc-programi">
          <Button variant="accent">Program Oluştur →</Button>
        </Link>
      </Card>
    );
  }

  return (
    <>
      <Card className="mb-3.5 border-accent bg-cardRaised text-center text-[12.5px] font-medium leading-relaxed text-textPrimary">
        {programMotivasyonMesaji}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[13px] font-semibold text-textPrimary">📘 Bugünkü Program</div>
          <span className="font-mono text-[11px] capitalize text-textMuted">{bugunTarihi}</span>
        </div>
        <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-textSecondary">
          <span>
            <span className="font-mono font-semibold text-textPrimary">{gunOzeti.tamamlananGorevSayisi}</span> /{" "}
            <span className="font-mono font-semibold text-textPrimary">{gunOzeti.gorevSayisi}</span> görev tamamlandı
          </span>
          <span>
            <span className="font-mono font-semibold text-textPrimary">{fmtDakika(gunOzeti.kalanDakika)}</span> kaldı
          </span>
        </div>
        <div className="mb-2.5 h-2 overflow-hidden rounded bg-border">
          <div className="h-full rounded bg-accent" style={{ width: `${gunOzeti.tamamlanmaYuzdesi}%` }} />
        </div>
        {gunOzeti.ilkBesGorev.length > 0 ? (
          <ul className="mb-3 space-y-1 text-[12.5px]">
            {gunOzeti.ilkBesGorev.map((g) => (
              <li key={g.id} className={g.durum === "tamamlandi" ? "text-textMuted line-through" : "text-textSecondary"}>
                {g.durum === "tamamlandi" ? "✅" : "•"} {g.label}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mb-3 text-[12px] text-textMuted">Bugün için planlanmış görev yok.</div>
        )}
        <Link to="/koc-programi">
          <Button variant="ghost" className="w-full">
            Programa Git →
          </Button>
        </Link>
      </Card>

      <div className="mb-3.5 grid grid-cols-2 gap-2.5">
        <Card>
          <div className="mb-1.5 text-[12px] font-semibold text-textPrimary">Haftalık İlerleme</div>
          {haftaOzeti && (
            <>
              <div className="mb-1.5 h-2 overflow-hidden rounded bg-border">
                <div className="h-full rounded bg-accent" style={{ width: `${haftaOzeti.yuzde}%` }} />
              </div>
              <div className="font-mono text-[11px] text-textMuted">
                %{haftaOzeti.yuzde} · {fmtDakika(haftaOzeti.tamamlananDakika)} / {fmtDakika(haftaOzeti.toplamDakika)}
              </div>
              <div className="mt-0.5 font-mono text-[10.5px] text-textMuted">{fmtDakika(haftaOzeti.kalanDakika)} kaldı</div>
              {haftaGorevSayilari && (
                <div className="mt-1.5 border-t border-border pt-1.5 font-mono text-[10.5px] text-textMuted">
                  {haftaGorevSayilari.tamamlanan} tamamlandı · {haftaGorevSayilari.bekleyen} bekliyor · {haftaGorevSayilari.toplam} toplam görev
                </div>
              )}
            </>
          )}
        </Card>
        <Card className="text-center">
          <div className="mb-1.5 text-[12px] font-semibold text-textPrimary">Bugünkü Durum</div>
          <div className="text-[22px]">{bugununDurumu ? DURUM_EMOJI[bugununDurumu] : "—"}</div>
          <div className="mt-1 text-[12px] text-textSecondary">{bugununDurumu ? DURUM_ETIKETI[bugununDurumu] : "Bilinmiyor"}</div>
        </Card>
      </div>

      <Card className="mb-3.5">
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">📊 Günlük Özet</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="font-mono text-[15px] font-semibold text-textPrimary">{gunOzeti.gorevSayisi}</div>
            <div className="text-[10.5px] text-textMuted">Toplam görev</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-positive">{gunOzeti.tamamlananGorevSayisi}</div>
            <div className="text-[10.5px] text-textMuted">Tamamlanan</div>
          </div>
          <div>
            <div className="font-mono text-[15px] font-semibold text-textSecondary">{gunOzeti.bekleyenGorevSayisi}</div>
            <div className="text-[10.5px] text-textMuted">Bekleyen</div>
          </div>
        </div>
        <div className="my-2.5 border-t border-border" />
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <div className="font-mono text-[13px] font-semibold text-textPrimary">{fmtDakika(gunOzeti.toplamDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Toplam süre</div>
          </div>
          <div>
            <div className="font-mono text-[13px] font-semibold text-positive">{fmtDakika(gunOzeti.tamamlananDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Tamamlanan</div>
          </div>
          <div>
            <div className="font-mono text-[13px] font-semibold text-textSecondary">{fmtDakika(gunOzeti.kalanDakika)}</div>
            <div className="text-[10.5px] text-textMuted">Kalan</div>
          </div>
        </div>
      </Card>

      {programUyarilari.length > 0 && (
        <Card className="mb-3.5">
          <div className="mb-2 text-[13px] font-semibold text-textPrimary">🔔 Program Uyarıları</div>
          <ul className="space-y-1.5 text-[12.5px] text-textSecondary">
            {programUyarilari.map((u) => (
              <li key={u.id}>• {u.mesaj}</li>
            ))}
          </ul>
        </Card>
      )}

      {yaklasanDenemeler.length > 0 && (
        <Card className="mb-3.5">
          <div className="mb-2 text-[13px] font-semibold text-textPrimary">📝 Yaklaşan Denemeler</div>
          <ul className="space-y-1 text-[12.5px] text-textSecondary">
            {yaklasanDenemeler.map((d) => (
              <li key={d.dayId}>• {d.gunKaldi === 0 ? "Bugün Deneme Günü" : `${d.gunKaldi} gün sonra Deneme Günü`}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mb-3.5">
        <div className="mb-2.5 text-[12px] font-semibold text-textPrimary">🔥 Çalışma Serisi</div>
        {calismaSerisi ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="font-mono text-[17px] font-semibold text-accent">{calismaSerisi.guncelSeri}</div>
              <div className="text-[10.5px] text-textMuted">Güncel seri</div>
            </div>
            <div>
              <div className="font-mono text-[17px] font-semibold text-textPrimary">{calismaSerisi.enUzunSeri}</div>
              <div className="text-[10.5px] text-textMuted">En uzun seri</div>
            </div>
            <div>
              <div className="font-mono text-[17px] font-semibold text-positive">{calismaSerisi.toplamTamamlananGun}</div>
              <div className="text-[10.5px] text-textMuted">Tamamlanan gün</div>
            </div>
          </div>
        ) : (
          <div className="text-[11.5px] text-textMuted">Çalışma serin, program günlerini tamamladıkça burada birikecek.</div>
        )}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">⚡ Hızlı Aksiyonlar</div>
        <div className="grid grid-cols-2 gap-2">
          {HIZLI_AKSIYONLAR.map((a) => (
            <Link key={a.to} to={a.to}>
              <Button variant="ghost" className="w-full !px-2 text-[12px]">
                {a.emoji} {a.label}
              </Button>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
