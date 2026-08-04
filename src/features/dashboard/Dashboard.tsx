import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { useDashboard } from "@/features/dashboard/useDashboard";
import { DashboardHero } from "@/features/dashboard/DashboardHero";
import { ProgramOzetKartlari } from "@/features/dashboard/ProgramOzetKartlari";
import { GunlukBildirimKarti } from "@/features/dashboard/GunlukBildirimKarti";

export function Dashboard() {
  const {
    loaded,
    isim,
    hedefNetler,
    simulasyon,
    programVarMi,
    bugunTarihi,
    gunOzeti,
    bugununDurumu,
    haftaOzeti,
    haftaGorevSayilari,
    yaklasanDenemeler,
    programMotivasyonMesaji,
    gunlukBildirim,
    calismaSerisi,
    programUyarilari,
    karsilama,
    programAdi,
    sinavaKalanGun,
    gunlukCalismaHedefiSaat,
    haftaGunTuruOzeti,
    programDurumu,
  } = useDashboard();

  if (!loaded) {
    return <Card className="text-center text-[13px] text-textMuted">Yükleniyor…</Card>;
  }

  return (
    <div>
      {/* A) Karşılama Bölümü */}
      <DashboardHero
        karsilama={karsilama}
        isim={isim}
        programAdi={programAdi}
        sinavaKalanGun={sinavaKalanGun}
        gunlukCalismaHedefiSaat={gunlukCalismaHedefiSaat}
      />

      {/* B) Günlük Bildirim */}
      <GunlukBildirimKarti bildirim={gunlukBildirim} />

      {/* C-K) Bugünkü Program / Haftalık İlerleme / Program Durumu / Bu Hafta Özeti /
          istatistikler / Yaklaşan Denemeler / Program Uyarıları / Çalışma Serisi / Hızlı İşlemler */}
      <ProgramOzetKartlari
        programVarMi={programVarMi}
        bugunTarihi={bugunTarihi}
        gunOzeti={gunOzeti}
        bugununDurumu={bugununDurumu}
        haftaOzeti={haftaOzeti}
        haftaGorevSayilari={haftaGorevSayilari}
        yaklasanDenemeler={yaklasanDenemeler}
        programMotivasyonMesaji={programMotivasyonMesaji}
        calismaSerisi={calismaSerisi}
        programUyarilari={programUyarilari}
        programDurumu={programDurumu}
        haftaGunTuruOzeti={haftaGunTuruOzeti}
      />

      <Card className="mb-3.5">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-[13px] font-semibold text-textPrimary">🎯 Hedefe Kalan Net</div>
          <Link
            to="/hedeflerim"
            className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
          >
            Hedefini düzenlemek ister misin?
          </Link>
        </div>
        {hedefNetler.length === 0 ? (
          <div className="text-[12px] text-textMuted">Henüz bir net hedefi belirlemedin.</div>
        ) : (
          <div className="space-y-3.5">
            {hedefNetler.map((h) => {
              const pct = h.hedef ? Math.min(100, (h.suAn / h.hedef) * 100) : 0;
              return (
                <div key={h.label}>
                  <div className="mb-1 flex items-baseline justify-between">
                    <span className="text-[12px] font-semibold text-textPrimary">{h.label}</span>
                    <span className="text-[12px] text-textSecondary">
                      {h.kalan > 0 ? (
                        <>
                          <span className="font-mono font-semibold text-accent">{h.kalan.toFixed(0)}</span> net kaldı
                        </>
                      ) : (
                        <span className="font-semibold text-positive">Hedefe ulaştın 🎉</span>
                      )}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded bg-border">
                    <div className="h-full rounded bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-1 text-right font-mono text-[10.5px] text-textMuted">
                    {h.suAn.toFixed(0)} / {h.hedef.toFixed(0)} net
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {simulasyon && (
          <div className={hedefNetler.length > 0 ? "mt-4 border-t border-border pt-3.5" : ""}>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-textPrimary">🧪 Bugün Sınava Girsen</div>
            <div className="text-[12.5px] font-medium leading-relaxed text-textPrimary">
              📝 <span className="font-semibold">{simulasyon.tytNet.toFixed(0)} TYT</span> · 🎯{" "}
              <span className="font-semibold">{simulasyon.aytNet.toFixed(0)} AYT</span> ({simulasyon.trackLabel}) netiyle tahmini sıralaman:
            </div>
            <div className="mt-1.5 font-sora text-[22px] font-bold text-textPrimary">🏆 ~{simulasyon.siralama.toLocaleString("tr-TR")}. sıra</div>
          </div>
        )}
      </Card>
    </div>
  );
}
