import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import type { GunOzeti, IlerlemeOzeti, YaklasanDeneme, HaftaGunTuruOzeti } from "@/utils/programIstatistikleri";
import type { CalismaSerisi, ProgramUyarisi } from "@/utils/programBildirimleri";
import type { ProgramDurumuOzeti } from "@/features/dashboard/useDashboard";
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

function fmtTarih(iso: string): string {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" });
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
  programDurumu: ProgramDurumuOzeti | null;
  haftaGunTuruOzeti: HaftaGunTuruOzeti | null;
}

const HIZLI_ISLEMLER = [
  { to: "/koc-programi", label: "Koç Programı", emoji: "📘" },
  { to: "/program-gecmisi", label: "Program Geçmişim", emoji: "📚" },
  { to: "/hedeflerim", label: "Hedeflerim", emoji: "🎯" },
  { to: "/net-hesaplama", label: "Net Takibi", emoji: "🧮" },
  { to: "/net-gecmisi", label: "Deneme Sonuçları", emoji: "📝" },
];

/** Ortak kart başlığı stili — FAZ 8.0 kural 3: "kart başlıkları aynı stile sahip olsun". */
function KartBasligi({ children }: { children: ReactNode }) {
  return <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">{children}</div>;
}

/** Ortak progress bar stili — FAZ 8.0 kural 3: "progress bar tasarımları aynı olsun". */
function ProgressBar({ yuzde }: { yuzde: number }) {
  return (
    <div className="h-2 overflow-hidden rounded bg-border">
      <div className="h-full rounded bg-accent transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(100, yuzde))}%` }} />
    </div>
  );
}

/**
 * FAZ 5.0/8.0 — Dashboard'daki "canlı program" bölümü. Tamamen SUNUM katmanı: hiçbir hesap
 * yapmıyor, hiçbir DB çağrısı yapmıyor — tüm veriyi `useDashboard`'un (dolayısıyla
 * `programIstatistikleri.ts`/`dashboardIstatistikleri.ts`'in) zaten hesapladığı hazır özet
 * olarak alıyor. FAZ 8.0'da Dashboard'u "ana kontrol paneline" dönüştürmek için Program
 * Durumu (E), Bu Hafta Özeti (F), 4'lü istatistik kartları (G) ve Hızlı İşlemler (K)
 * eklendi/genişletildi — hepsi zaten var olan prop'lardan, yeni bir Supabase sorgusu yok.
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
  programDurumu,
  haftaGunTuruOzeti,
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

      {/* C) Bugünkü Program */}
      <Card className="mb-3.5">
        <div className="mb-2 flex items-center justify-between">
          <KartBasligi>📘 Bugünkü Program</KartBasligi>
          <span className="font-mono text-[11px] capitalize text-textMuted">{bugunTarihi}</span>
        </div>
        <div className="mb-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="text-center">
            <div className="font-mono text-[14px] font-semibold text-positive">{gunOzeti.tamamlananGorevSayisi}</div>
            <div className="text-[10px] text-textMuted">Tamamlanan görev</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-[14px] font-semibold text-textPrimary">{gunOzeti.bekleyenGorevSayisi}</div>
            <div className="text-[10px] text-textMuted">Kalan görev</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-[14px] font-semibold text-textPrimary">{fmtDakika(gunOzeti.toplamDakika)}</div>
            <div className="text-[10px] text-textMuted">Toplam dakika</div>
          </div>
          <div className="text-center">
            <div className="font-mono text-[14px] font-semibold text-textPrimary">{fmtDakika(gunOzeti.kalanDakika)}</div>
            <div className="text-[10px] text-textMuted">Kalan dakika</div>
          </div>
        </div>
        <div className="mb-2.5">
          <ProgressBar yuzde={gunOzeti.tamamlanmaYuzdesi} />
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

      {/* D) Haftalık İlerleme + Bugünkü Durum */}
      <div className="mb-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Card>
          <KartBasligi>📈 Haftalık İlerleme</KartBasligi>
          {haftaOzeti && (
            <>
              <div className="mb-1.5">
                <ProgressBar yuzde={haftaOzeti.yuzde} />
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
          <KartBasligi>Bugünkü Durum</KartBasligi>
          <div className="text-[22px]">{bugununDurumu ? DURUM_EMOJI[bugununDurumu] : "—"}</div>
          <div className="mt-1 text-[12px] text-textSecondary">{bugununDurumu ? DURUM_ETIKETI[bugununDurumu] : "Bilinmiyor"}</div>
        </Card>
      </div>

      {/* E) Program Durumu */}
      {programDurumu && (
        <Card className="mb-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <KartBasligi>🗂️ Program Durumu</KartBasligi>
            <span className="truncate text-[12px] font-semibold text-textPrimary">{programDurumu.programAdi}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12px] text-textSecondary sm:grid-cols-4">
            <div>
              Oluşturulma
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{fmtTarih(programDurumu.olusturulmaTarihi)}</div>
            </div>
            <div>
              Günlük çalışma
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{programDurumu.gunlukCalismaSaati} saat</div>
            </div>
            <div>
              Haftalık deneme
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{programDurumu.haftalikDenemeSayisi}</div>
            </div>
            <div>
              Toplam çalışma süresi
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{fmtDakika(programDurumu.toplamCalismaDakika)}</div>
            </div>
            <div>
              Toplam görev
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{programDurumu.toplamGorev}</div>
            </div>
            <div>
              Tamamlanan görev
              <div className="font-mono text-[12.5px] font-semibold text-positive">{programDurumu.tamamlananGorev}</div>
            </div>
            <div>
              Bekleyen görev
              <div className="font-mono text-[12.5px] font-semibold text-textPrimary">{programDurumu.bekleyenGorev}</div>
            </div>
          </div>
        </Card>
      )}

      {/* F) Bu Hafta Özeti + G) 4'lü istatistik kartları */}
      <div className="mb-3.5 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
        {haftaGunTuruOzeti && (
          <Card>
            <KartBasligi>🗓️ Bu Hafta Özeti</KartBasligi>
            <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">
              <div>
                <div className="font-mono text-[15px] font-semibold text-textPrimary">{haftaGunTuruOzeti.calismaGunSayisi}</div>
                <div className="text-[10px] text-textMuted">Çalışma günü</div>
              </div>
              <div>
                <div className="font-mono text-[15px] font-semibold text-textPrimary">{haftaGunTuruOzeti.denemeGunSayisi}</div>
                <div className="text-[10px] text-textMuted">Deneme günü</div>
              </div>
              <div>
                <div className="font-mono text-[15px] font-semibold text-textPrimary">{haftaGunTuruOzeti.tekrarGunSayisi}</div>
                <div className="text-[10px] text-textMuted">Tekrar günü</div>
              </div>
              {haftaGunTuruOzeti.dinlenmeGunSayisi > 0 && (
                <div>
                  <div className="font-mono text-[15px] font-semibold text-textPrimary">{haftaGunTuruOzeti.dinlenmeGunSayisi}</div>
                  <div className="text-[10px] text-textMuted">Dinlenme günü</div>
                </div>
              )}
            </div>
            <div className="mt-2.5 border-t border-border pt-2 text-center font-mono text-[11px] text-textMuted">
              Toplam planlanan: {fmtDakika(haftaGunTuruOzeti.planlananDakika)}
            </div>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <Card className="text-center">
            <div className="text-[10.5px] font-semibold text-textMuted">Günlük %</div>
            <div className="mt-1 font-mono text-[19px] font-bold text-accent">%{gunOzeti.tamamlanmaYuzdesi.toFixed(0)}</div>
          </Card>
          <Card className="text-center">
            <div className="text-[10.5px] font-semibold text-textMuted">Haftalık %</div>
            <div className="mt-1 font-mono text-[19px] font-bold text-accent">%{(haftaOzeti?.yuzde ?? 0).toFixed(0)}</div>
          </Card>
          <Card className="text-center">
            <div className="text-[10.5px] font-semibold text-textMuted">Tamamlanan Dakika</div>
            <div className="mt-1 font-mono text-[15px] font-bold text-positive">{fmtDakika(haftaOzeti?.tamamlananDakika ?? 0)}</div>
          </Card>
          <Card className="text-center">
            <div className="text-[10.5px] font-semibold text-textMuted">Kalan Dakika</div>
            <div className="mt-1 font-mono text-[15px] font-bold text-textPrimary">{fmtDakika(haftaOzeti?.kalanDakika ?? 0)}</div>
          </Card>
        </div>
      </div>

      {/* H) Yaklaşan Denemeler */}
      {yaklasanDenemeler.length > 0 && (
        <Card className="mb-3.5">
          <KartBasligi>📝 Yaklaşan Denemeler</KartBasligi>
          <ul className="space-y-1 text-[12.5px] text-textSecondary">
            {yaklasanDenemeler.map((d) => (
              <li key={d.dayId}>• {d.gunKaldi === 0 ? "Bugün Deneme Günü" : `${d.gunKaldi} gün sonra Deneme Günü`}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* I) Program Uyarıları */}
      {programUyarilari.length > 0 && (
        <Card className="mb-3.5">
          <KartBasligi>🔔 Program Uyarıları</KartBasligi>
          <ul className="space-y-1.5 text-[12.5px] text-textSecondary">
            {programUyarilari.map((u) => (
              <li key={u.id}>• {u.mesaj}</li>
            ))}
          </ul>
        </Card>
      )}

      {/* J) Çalışma Serisi */}
      <Card className="mb-3.5 py-[26px]">
        <KartBasligi>🔥 Çalışma Serisi</KartBasligi>
        {calismaSerisi ? (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="font-mono text-[24px] font-bold text-accent">{calismaSerisi.guncelSeri}</div>
              <div className="text-[11px] text-textMuted">Güncel seri</div>
            </div>
            <div>
              <div className="font-mono text-[24px] font-bold text-textPrimary">{calismaSerisi.enUzunSeri}</div>
              <div className="text-[11px] text-textMuted">En uzun seri</div>
            </div>
            <div>
              <div className="font-mono text-[24px] font-bold text-positive">{calismaSerisi.toplamTamamlananGun}</div>
              <div className="text-[11px] text-textMuted">Tamamlanan gün</div>
            </div>
          </div>
        ) : (
          <div className="text-[11.5px] text-textMuted">Çalışma serin, program günlerini tamamladıkça burada birikecek.</div>
        )}
      </Card>

      {/* K) Hızlı İşlemler */}
      <Card className="mb-3.5">
        <KartBasligi>⚡ Hızlı İşlemler</KartBasligi>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {HIZLI_ISLEMLER.map((a) => (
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
