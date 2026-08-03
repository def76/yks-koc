import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { CircularProgress } from "@/components/ui/CircularProgress";
import { useDashboard } from "@/features/dashboard/useDashboard";
import { ProgramOzetKartlari } from "@/features/dashboard/ProgramOzetKartlari";
import { GunlukBildirimKarti } from "@/features/dashboard/GunlukBildirimKarti";

export function Dashboard() {
  const {
    loaded,
    isim,
    hedefPct,
    soru,
    sureLabel,
    streak,
    ortalamaNet,
    hedefNetler,
    simulasyon,
    gorevler,
    motivasyonMesaji,
    netlerGirilmemis,
    completeTask,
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
  } = useDashboard();

  if (!loaded) {
    return <Card className="text-center text-[13px] text-textMuted">Yükleniyor…</Card>;
  }

  return (
    <div>
      <div className="mb-4 font-sora text-[22px] font-bold text-textPrimary">Merhaba {isim} 👋</div>

      <GunlukBildirimKarti bildirim={gunlukBildirim} />

      <Card className="mb-3.5 border-accent bg-cardRaised text-center text-[13px] font-medium leading-relaxed text-textPrimary">
        {motivasyonMesaji}
      </Card>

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
      />

      <Card className="mb-3.5 flex flex-col items-center">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[1px] text-textPrimary">🎯 Bugünkü Hedef</div>
        <CircularProgress pct={hedefPct} label="" size={120} />
      </Card>

      <div className="mb-3.5 grid grid-cols-2 gap-2.5">
        <Card className="text-center">
          <div className="text-[20px]">📚</div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-textPrimary">
            {soru.gerceklesen} / {soru.hedef}
          </div>
          <div className="text-[11px] text-textSecondary">Soru</div>
        </Card>
        <Card className="text-center">
          <div className="text-[20px]">⏰</div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-textPrimary">{sureLabel}</div>
          <div className="text-[11px] text-textSecondary">Bugün</div>
        </Card>
        <Card className="text-center">
          <div className="text-[20px]">🔥</div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-textPrimary">{streak} Gün</div>
          <div className="text-[11px] text-textSecondary">Seri</div>
        </Card>
        <Card className="text-center">
          <div className="text-[20px]">📈</div>
          <div className="mt-1 font-mono text-[15px] font-semibold text-textPrimary">{ortalamaNet.toFixed(2)}</div>
          <div className="text-[11px] text-textSecondary">Ortalama Net</div>
        </Card>
      </div>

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

      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Bugünkü Görevler</div>
        <div className="space-y-1.5">
          {gorevler.map((g) => (
            <button
              key={g.key}
              type="button"
              disabled={g.done}
              onClick={() => completeTask(g)}
              className={`flex w-full items-center gap-2.5 rounded-lg border border-borderStrong px-3 py-2.5 text-left text-[13px] transition-colors ${
                g.done ? "text-textMuted line-through" : "text-textPrimary hover:bg-cardRaised"
              }`}
            >
              <span>{g.done ? "☑" : "⬜"}</span>
              <span>{g.label}</span>
            </button>
          ))}
        </div>
        {netlerGirilmemis && (
          <div className="mt-3 text-[11.5px] leading-relaxed text-textMuted">
            Sana özel bir öncelikli ders görevi için{" "}
            <Link to="/koc-programi" className="font-semibold text-accent">
              Koç Programı'nda netlerini gir
            </Link>
            .
          </div>
        )}
      </Card>
    </div>
  );
}
