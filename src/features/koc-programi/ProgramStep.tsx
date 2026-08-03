import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TopicStatusPill } from "@/components/ui/TopicStatusPill";
import { TRACKS } from "@/constants/tracks";
import { buildMonthlyProgram, type HaftalikGorev } from "@/utils/weeklyProgram";
import type { HaftalikGunKimlikli } from "@/utils/programPersistence";
import { downloadIcs } from "@/utils/icsExport";
import { estimateTopicDuration, estimateTopicFrekans } from "@/utils/topicDurations";
import type { DersDurumu } from "@/utils/dersKilidi";
import type { TopicRef, TrackKey } from "@/types/track";
import type { TopicStatusDb } from "@/supabase/types";

interface PlanItem {
  key: string;
  section: "TYT" | "AYT";
  label: string;
  daysAllocated: number;
  topics: TopicRef[];
  remainingTopics: TopicRef[];
  yanlisTopics: TopicRef[];
  doneCount: number;
  doneRatio: number;
  remainingSeconds: number;
  durum: DersDurumu;
  bitisGunu: number;
}

interface ProgramStepProps {
  isim: string;
  track: TrackKey;
  dailyHours: number;
  setDailyHours: (v: number) => void;
  examDateStr: string;
  examDateGecmiste: boolean;
  programGenerated: boolean;
  setProgramGenerated: (v: boolean) => void;
  /** FAZ 4.2: useKocProgramiState.ts'te TEK yerde hesaplanır (DB'den yüklenmiş bir aktif
   * program varsa onu, yoksa canlı hesaplananı taşır) — burada tekrar üretilmez. FAZ 4.3:
   * her görev artık taskId/durum da taşıyor (DB'den gelmiyorsa ikisi de null). */
  haftalikProgram: HaftalikGunKimlikli[];
  /** "Program oluştur" butonunun asıl handler'ı — ekranda gösterme + (giriş yapılmışsa) DB'ye kaydetme. */
  onProgramOlustur: () => void;
  /** FAZ 4.3 — bir görev checkbox'ı değiştiğinde çağrılır (taskId null ise checkbox zaten disabled). */
  onGorevDurumDegistir: (taskId: string) => void;
  /** FAZ 4.4 — "Bugünü Bitirdim"/"Bugünü Yapamadım" butonlarının handler'ları; ikisi de
   * DB'de bugüne karşılık gelen bir gün yoksa (ör. program hiç kaydedilmemiş) no-op'tur. */
  onBugunuBitirdim: () => void;
  onBugunuYapamadim: () => void;
  /** İşlem sürerken iki buton da kilitlenir (çift tıklama/yarış durumunu önler). */
  gunAksiyonuSurüyor: boolean;
  plan: PlanItem[];
  priorityKeys: Set<string>;
  weeklyDenemeSayisi: number;
  weeklyDenemeSayisiHesaplanan: number;
  denemeGerekce: string;
  onReduceDeneme: () => void;
  siraliUyari: string | null;
  konuOrani: number;
  okulaGidiyor: boolean;
  setOkulaGidiyor: (v: boolean) => void;
  isYanlis: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => boolean;
  toggleYanlis: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => void;
  yanlisGorevleri: HaftalikGorev[];
  getStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => TopicStatusDb;
  cycleStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => void;
  hasTargets: boolean;
  onBack: () => void;
  onRestart: () => void;
}

const GUN_ROZET: Record<string, string> = { deneme: "DENEME", tekrar: "TEKRAR" };

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

export function ProgramStep({
  isim,
  track,
  dailyHours,
  setDailyHours,
  examDateStr,
  examDateGecmiste,
  programGenerated,
  setProgramGenerated,
  haftalikProgram,
  onProgramOlustur,
  onGorevDurumDegistir,
  onBugunuBitirdim,
  onBugunuYapamadim,
  gunAksiyonuSurüyor,
  plan,
  priorityKeys,
  weeklyDenemeSayisi,
  weeklyDenemeSayisiHesaplanan,
  denemeGerekce,
  onReduceDeneme,
  siraliUyari,
  konuOrani,
  okulaGidiyor,
  setOkulaGidiyor,
  isYanlis,
  toggleYanlis,
  yanlisGorevleri,
  getStatus,
  cycleStatus,
  hasTargets,
  onBack,
  onRestart,
}: ProgramStepProps) {
  const [programTuru, setProgramTuru] = useState<"haftalik" | "aylik">("haftalik");
  // Aylık görünüm bu fazın kapsamı dışında (henüz kalıcı hale getirilmiyor, bkz. FAZ 4.2
  // raporu) — hâlâ canlı hesaplanıyor, bu yüzden bu adapter satırı burada kalıyor.
  const planWithRemainingMinutes = plan.map((s) => ({ ...s, remainingMinutes: s.remainingSeconds / 60 }));
  const aylikProgram = buildMonthlyProgram(planWithRemainingMinutes, weeklyDenemeSayisi, dailyHours, okulaGidiyor, yanlisGorevleri);

  function fmtSaat(saniye: number) {
    const saat = saniye / 3600;
    if (saat < 1) return `${Math.round(saniye / 60)} dk`;
    return `~${saat.toFixed(1)} saat`;
  }

  function frekansMetni(frekans: number | null): string | null {
    if (frekans == null) return null;
    if (frekans < 0.5) return "Yılda nadiren soru geliyor";
    const alt = Math.floor(frekans);
    const ust = Math.ceil(frekans);
    return alt === ust ? `Yılda ort. ~${alt} soru` : `Yılda ort. ~${alt}-${ust} soru`;
  }
  const [manualUnlock, setManualUnlock] = useState<Set<string>>(new Set());

  function simdiCalis(key: string) {
    setManualUnlock((prev) => new Set(prev).add(key));
  }

  return (
    <div>
      <Card className="mb-3.5">
        <label className="text-[13px] font-medium text-textSecondary">Günde kaç saat çalışabilirsin?</label>
        <input
          type="number"
          min="1"
          max="14"
          value={dailyHours}
          onChange={(e) => setDailyHours(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
          className="mt-1.5 block w-[100px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 font-mono text-[15px] text-textPrimary"
        />

        <label className="mt-3.5 block text-[13px] font-medium text-textSecondary">Sınava ne kadar kaldı?</label>
        <div className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-sm text-textPrimary">
          {new Date(`${examDateStr}T00:00:00`).toLocaleDateString("tr-TR")}
        </div>
        {examDateGecmiste ? (
          <div className="mt-1.5 text-[11px] leading-relaxed text-negative">
            Bu tarih geçmişte kalmış — program 1 günlük süreye göre hesaplanıyor.
          </div>
        ) : (
          <div className="mt-1.5 text-[11px] leading-relaxed text-textMuted">
            {Math.ceil((new Date(`${examDateStr}T00:00:00`).getTime() - Date.now()) / (24 * 60 * 60 * 1000))} gün kaldı
          </div>
        )}

        <label className="mt-3.5 flex cursor-pointer items-center gap-2 text-[12.5px] text-textSecondary">
          <input type="checkbox" checked={okulaGidiyor} onChange={(e) => setOkulaGidiyor(e.target.checked)} />
          Okula/derse gidiyor musun?
        </label>
        {okulaGidiyor && (
          <div className="mt-1.5 text-[11px] leading-relaxed text-textMuted">
            Hafta içi bütçen günde {dailyHours} saat, hafta sonu {(dailyHours * 1.75).toFixed(1)} saate çıkarılır; tam süreli denemeler
            sadece hafta sonuna yerleştirilir.
          </div>
        )}

        <Button variant="solid" onClick={onProgramOlustur} className="mt-4 w-full">
          Program oluştur
        </Button>
      </Card>

      {programGenerated && (
        <>
          <Card className="mb-3.5">
            <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Bugün</div>
            <div className="flex gap-2">
              <Button variant="solid" className="flex-1" disabled={gunAksiyonuSurüyor} onClick={onBugunuBitirdim}>
                ✅ Bugünü Bitirdim
              </Button>
              <Button variant="ghost" className="flex-1" disabled={gunAksiyonuSurüyor} onClick={onBugunuYapamadim}>
                ❌ Bugünü Yapamadım
              </Button>
            </div>
            <div className="mt-2 text-[11px] leading-relaxed text-textMuted">
              "Bugünü Yapamadım" haftanın kalan günlerini yeniden dengeler — geçmiş günlere dokunmaz, yarına kopyalama yapmaz.
            </div>
          </Card>

          <Card className="mb-3.5">
            <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Sabit görevler</div>
            <div className="mb-2 flex items-center justify-between rounded-lg border border-borderStrong px-2.5 py-2">
              <span className="text-[13px] text-textPrimary">Her gün</span>
              <span className="font-mono text-[12.5px] font-semibold text-textPrimary">30 Paragraf + 20 Problem</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-borderStrong px-2.5 py-2">
              <span className="text-[13px] text-textPrimary">Bu hafta</span>
              <span className="font-mono text-[12.5px] font-semibold text-textPrimary">{weeklyDenemeSayisi} deneme + 1 genel tekrar</span>
            </div>
            <div className="mt-2.5 text-[11px] leading-relaxed text-textMuted">
              {denemeGerekce}
              {weeklyDenemeSayisi !== weeklyDenemeSayisiHesaplanan && ` (elle ${weeklyDenemeSayisi}'e düşürüldü)`}
            </div>
          </Card>

          <div id="print-alani">
            <div className="mb-3 hidden print:block">
              <div className="text-[18px] font-bold">{isim} — Haftalık YKS Programı</div>
              <div className="text-[11px]">
                {TRACKS[track].label} · Günde {dailyHours} saat · Haftada {weeklyDenemeSayisi} deneme · {new Date().toLocaleDateString("tr-TR")}
              </div>
            </div>

            <div className="print:hidden mb-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={() => setProgramTuru("haftalik")}
                className={`rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                  programTuru === "haftalik" ? "border-textPrimary bg-textPrimary text-bg" : "border-borderStrong bg-transparent text-textPrimary"
                }`}
              >
                Haftalık
              </button>
              <button
                type="button"
                onClick={() => setProgramTuru("aylik")}
                className={`rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
                  programTuru === "aylik" ? "border-textPrimary bg-textPrimary text-bg" : "border-borderStrong bg-transparent text-textPrimary"
                }`}
              >
                Aylık
              </button>
            </div>

            <Card className="mb-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[13px] font-semibold text-textPrimary">
                  {programTuru === "haftalik" ? "📅 Haftalık Program" : "🗓️ Aylık Program (4 hafta)"}
                </div>
                {programTuru === "haftalik" && (
                  <div className="print:hidden flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadIcs(haftalikProgram)}
                      className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
                    >
                      🗓️ Takvime Ekle (.ics)
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
                    >
                      🖨️ Yazdır / PDF indir
                    </button>
                  </div>
                )}
              </div>

              {programTuru === "aylik" && (
                <div className="mb-1 text-[11px] leading-relaxed text-textMuted">
                  Her hafta, konu kuyruğu bir önceki haftanın bıraktığı yerden devam ederek hesaplanır — bu yüzden aynı hafta 4 kere
                  tekrarlanmaz, her biri farklı konulara denk gelir.
                </div>
              )}

              {programTuru === "aylik" ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {aylikProgram.map((h) => (
                    <div key={h.haftaNo} className="rounded-lg border border-borderStrong p-3">
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[12.5px] font-semibold text-textPrimary">{h.haftaNo}. hafta</span>
                        <span className="font-mono text-[11px] font-semibold text-textPrimary">{fmtSure(h.toplamDakika)}</span>
                      </div>
                      {h.asimliGunSayisi > 0 && (
                        <div className="mb-1.5 rounded-md bg-[var(--color-accent-glow-soft)] p-2 text-[10.5px] leading-snug text-textPrimary">
                          {h.asimliGunSayisi} günde bütçe aşılıyor.
                        </div>
                      )}
                      {h.oneCikanKonular.length > 0 ? (
                        <ul className="space-y-0.5 text-[11.5px] text-textSecondary">
                          {h.oneCikanKonular.map((k) => (
                            <li key={k}>• {k}</li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[11.5px] text-textMuted">Bu hafta için konu çalışması yok (deneme/tekrar ağırlıklı).</div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {haftalikProgram.map((g) => (
                  <div
                    key={g.gun}
                    className={`rounded-lg border p-3 ${
                      g.tur === "deneme" ? "border-accent" : g.tur === "tekrar" ? "border-positive" : "border-borderStrong"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-textPrimary">
                        {g.gun}
                        {g.haftaSonu && <span className="ml-1 text-[9.5px] font-normal text-textMuted">hafta sonu</span>}
                      </span>
                      {GUN_ROZET[g.tur] && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white ${g.tur === "deneme" ? "bg-accent" : "bg-positive"}`}
                        >
                          {GUN_ROZET[g.tur]}
                        </span>
                      )}
                    </div>

                    {g.asimVarMi && (
                      <div className="mb-2 rounded-md bg-[var(--color-accent-glow-soft)] p-2 text-[10.5px] leading-snug text-textPrimary">
                        Bu gün {fmtSure(g.toplamDakika)} gerektiriyor ama bütçen {fmtSure(g.butceDakika)}.
                        {g.tur === "deneme" && weeklyDenemeSayisi > 0 && (
                          <button
                            type="button"
                            onClick={onReduceDeneme}
                            className="ml-1.5 rounded-full border-[1.5px] border-accent px-2 py-0.5 font-semibold text-accent hover:bg-cardRaised"
                          >
                            Deneme sayısını azaltayım mı?
                          </button>
                        )}
                      </div>
                    )}

                    <ul className="space-y-0.5 text-[11.5px] text-textSecondary">
                      {g.gorevler.map((gv, gorevIdx) => (
                        <li key={gv.taskId ?? `${g.gun}-${gorevIdx}-${gv.label}`} className="flex justify-between gap-2">
                          <label className={`flex items-center gap-1.5 ${gv.taskId ? "cursor-pointer" : "cursor-default opacity-70"}`}>
                            <input
                              type="checkbox"
                              checked={gv.durum === "tamamlandi"}
                              disabled={!gv.taskId}
                              onChange={() => gv.taskId && onGorevDurumDegistir(gv.taskId)}
                            />
                            <span className={gv.durum === "tamamlandi" ? "line-through text-textMuted" : ""}>{gv.label}</span>
                          </label>
                          <span className="shrink-0 font-mono text-textMuted">{fmtSure(gv.dakika)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-1.5 border-t border-border pt-1.5 text-right font-mono text-[11px] font-semibold text-textPrimary">
                      Toplam: {fmtSure(g.toplamDakika)}
                    </div>
                  </div>
                ))}
              </div>
              )}
            </Card>
          </div>

          <Card>
            <div className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-textPrimary">
              <span>Konu bitirme planı</span>
              <span className="font-mono text-[12px]">%{Math.round(konuOrani * 100)}</span>
            </div>
            <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-border">
              <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${Math.round(konuOrani * 100)}%` }} />
            </div>

            {siraliUyari && (
              <div className="mb-3 rounded-md bg-[var(--color-accent-glow-soft)] p-2.5 text-[11.5px] leading-relaxed text-textPrimary">
                ⚠️ {siraliUyari}
              </div>
            )}

            <div className="mb-3 text-[11px] text-textMuted">
              Aynı anda en fazla 2 ders "AKTİF"; bir dersin konularının %80'i bitince sıradaki otomatik açılır.
            </div>

            {plan.map((s, i) => {
              const acik = manualUnlock.has(s.key) || s.durum !== "sirada";
              const oncekiLabel = i > 0 ? plan[i - 1].label : null;

              if (!acik) {
                return (
                  <div key={s.key} className="border-b border-border py-3 opacity-45">
                    <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-border">
                      <div className="h-full rounded-full bg-textMuted" style={{ width: `${Math.round(s.doneRatio * 100)}%` }} />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-textPrimary">{s.label}</span>
                      <span className="rounded bg-borderStrong px-1.5 py-0.5 font-mono text-[10px] text-textSecondary">SIRADA</span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-textMuted">{oncekiLabel ? `${oncekiLabel} bitince açılacak` : "Sırada"}</span>
                      <button
                        type="button"
                        onClick={() => simdiCalis(s.key)}
                        className="shrink-0 rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
                      >
                        Şimdi çalış
                      </button>
                    </div>
                  </div>
                );
              }

              const gosterilenDurum = manualUnlock.has(s.key) && s.durum === "sirada" ? "aktif" : s.durum;

              return (
                <div key={s.key} className="border-b border-border py-3">
                  <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-positive transition-all duration-500" style={{ width: `${Math.round(s.doneRatio * 100)}%` }} />
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-textPrimary">
                      {s.label}
                      {gosterilenDurum === "aktif" && (
                        <span className="ml-2 rounded bg-textPrimary px-1.5 py-0.5 font-mono text-[10px] text-bg">AKTİF</span>
                      )}
                      {priorityKeys.has(s.key) && (
                        <span className="ml-2 rounded border border-borderStrong px-1.5 py-0.5 font-mono text-[10px] text-textSecondary">
                          ÖNCELİK
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-textPrimary">{s.bitisGunu}. günde biter</span>
                  </div>
                  <div className="mb-1.5 mt-2 text-[11px] text-textMuted">
                    {s.doneCount}/{s.topics.length} konu tamamlandı · {s.daysAllocated} gün gerekiyor
                    {s.remainingSeconds > 0 && ` · ${fmtSaat(s.remainingSeconds)} kaldı`}
                  </div>
                  {s.remainingTopics.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {s.remainingTopics.map((t) => {
                        const yanlisMi = isYanlis(s.section, t.subjectKey, t.topic);
                        const sure = estimateTopicDuration(s.section, t.subjectKey, t.topic);
                        const frekansNotu = frekansMetni(estimateTopicFrekans(s.section, t.subjectKey, t.topic));
                        const sureBaslik = `Toplam çalışma süresi: ${fmtSaat(sure.toplamSaniye)}${frekansNotu ? ` · ${frekansNotu}` : ""}`;
                        return (
                          <div
                            key={t.subjectKey + t.topic}
                            className={yanlisMi ? "rounded-full ring-2 ring-negative" : ""}
                            title={yanlisMi ? `Yanlış analizinde işaretlendi — tekrar gerekli · ${sureBaslik}` : sureBaslik}
                          >
                            <TopicStatusPill
                              topic={t.topic}
                              status={getStatus(s.section, t.subjectKey, t.topic)}
                              onClick={() => cycleStatus(s.section, t.subjectKey, t.topic)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11.5px] text-positive">Bu dersteki hedef konular tamamlandı 🎉</div>
                  )}
                </div>
              );
            })}
            <div className="mt-3 text-[11.5px] leading-relaxed text-textMuted">
              Gün sayıları, sınava kalan süreye{hasTargets ? " ve hedef-mevcut net farkına" : " ve net oranına"} göre kabaca dağıtıldı;
              gerçek müfredat başlıklarına göre kalibre edilebilir. Tamamlandı işaretlediğin konular plana tekrar eklenmez.
            </div>
          </Card>

          <Card className="mt-3.5">
            <div className="mb-1 text-[13px] font-semibold text-textPrimary">🔻 Yanlış Analizi</div>
            <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
              Bir denemede yanlış çıkan konuları işaretle — yukarıdaki plana "tekrar gerekli" olarak geri döner ve Pazar tekrar bloğuna
              otomatik eklenir.
            </div>
            {plan.map((s) => (
              <div key={s.key} className="mb-3 last:mb-0">
                <div className="mb-1.5 text-[12.5px] font-medium text-textPrimary">{s.label}</div>
                <div className="flex flex-wrap gap-1.5">
                  {s.topics.map((t) => {
                    const marked = isYanlis(s.section, t.subjectKey, t.topic);
                    return (
                      <button
                        key={t.subjectKey + t.topic}
                        type="button"
                        onClick={() => toggleYanlis(s.section, t.subjectKey, t.topic)}
                        className={`rounded-full border px-2.5 py-[5px] text-[11.5px] font-sans ${
                          marked
                            ? "border-negative bg-negative text-white"
                            : "border-borderStrong bg-transparent text-textSecondary hover:bg-cardRaised"
                        }`}
                      >
                        {t.topic}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </Card>
        </>
      )}

      <div className="mt-4 flex gap-2.5">
        <Button variant="ghost" onClick={onBack}>
          Geri
        </Button>
        <Button variant="solid" className="flex-1" onClick={onRestart}>
          Netleri güncelle
        </Button>
      </div>
    </div>
  );
}
