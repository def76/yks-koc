import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TopicStatusPill } from "@/components/ui/TopicStatusPill";
import { TRACKS } from "@/constants/tracks";
import { buildWeeklyProgram } from "@/utils/weeklyProgram";
import type { MonthsLeft, TopicRef, TrackKey } from "@/types/track";
import type { TopicStatusDb } from "@/supabase/types";

interface PlanItem {
  key: string;
  section: "TYT" | "AYT";
  label: string;
  daysAllocated: number;
  topics: TopicRef[];
  remainingTopics: TopicRef[];
}

interface ProgramStepProps {
  isim: string;
  track: TrackKey;
  dailyHours: number;
  setDailyHours: (v: number) => void;
  monthsLeft: MonthsLeft;
  setMonthsLeft: (v: MonthsLeft) => void;
  programGenerated: boolean;
  setProgramGenerated: (v: boolean) => void;
  plan: PlanItem[];
  priorityKeys: Set<string>;
  weeklyDenemeSayisi: number;
  getStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => TopicStatusDb;
  cycleStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => void;
  hasTargets: boolean;
  onBack: () => void;
  onRestart: () => void;
}

const GUN_ROZET: Record<string, string> = { deneme: "DENEME", tekrar: "TEKRAR" };

export function ProgramStep({
  isim,
  track,
  dailyHours,
  setDailyHours,
  monthsLeft,
  setMonthsLeft,
  programGenerated,
  setProgramGenerated,
  plan,
  priorityKeys,
  weeklyDenemeSayisi,
  getStatus,
  cycleStatus,
  hasTargets,
  onBack,
  onRestart,
}: ProgramStepProps) {
  const haftalikProgram = buildWeeklyProgram(plan, weeklyDenemeSayisi);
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
        <select
          value={monthsLeft}
          onChange={(e) => setMonthsLeft(e.target.value as MonthsLeft)}
          className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-sm text-textPrimary"
        >
          <option value="<3">3 aydan az</option>
          <option value="3-6">3-6 ay</option>
          <option value="6-9">6-9 ay</option>
          <option value="9+">9 aydan fazla</option>
        </select>

        <Button variant="solid" onClick={() => setProgramGenerated(true)} className="mt-4 w-full">
          Program oluştur
        </Button>
      </Card>

      {programGenerated && (
        <>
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
            <div className="mt-2.5 text-[11px] text-textMuted">
              Deneme sayısı sınava kalan süreye göre artar; şu an "{monthsLeft === "<3" ? "3 aydan az" : monthsLeft === "9+" ? "9 aydan fazla" : monthsLeft} kaldı" ayarına göre {weeklyDenemeSayisi}.
            </div>
          </Card>

          <div id="print-alani">
            <div className="mb-3 hidden print:block">
              <div className="text-[18px] font-bold">{isim} — Haftalık YKS Programı</div>
              <div className="text-[11px]">
                {TRACKS[track].label} · Günde {dailyHours} saat · Haftada {weeklyDenemeSayisi} deneme · {new Date().toLocaleDateString("tr-TR")}
              </div>
            </div>

            <Card className="mb-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[13px] font-semibold text-textPrimary">📅 Haftalık Program</div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="print:hidden rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
                >
                  🖨️ Yazdır / PDF indir
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {haftalikProgram.map((g) => (
                  <div
                    key={g.gun}
                    className={`rounded-lg border p-3 ${
                      g.tur === "deneme" ? "border-accent" : g.tur === "tekrar" ? "border-positive" : "border-borderStrong"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-textPrimary">{g.gun}</span>
                      {GUN_ROZET[g.tur] && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white ${g.tur === "deneme" ? "bg-accent" : "bg-positive"}`}
                        >
                          {GUN_ROZET[g.tur]}
                        </span>
                      )}
                    </div>
                    <ul className="space-y-0.5 text-[11.5px] text-textSecondary">
                      {g.gorevler.map((gv) => (
                        <li key={gv}>• {gv}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <div className="mb-3 text-[13px] font-semibold text-textPrimary">Konu bitirme planı</div>
            {plan.map((s) => {
              const doneCount = s.topics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) === "tamamlandi").length;
              return (
                <div key={s.key} className="border-b border-border py-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sm font-medium text-textPrimary">
                      {s.label}
                      {priorityKeys.has(s.key) && (
                        <span className="ml-2 rounded bg-textPrimary px-1.5 py-0.5 font-mono text-[10px] text-bg">ÖNCELİK</span>
                      )}
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-textPrimary">{s.daysAllocated} günde bitir</span>
                  </div>
                  <div className="mb-1.5 mt-2 text-[11px] text-textMuted">
                    {doneCount}/{s.topics.length} konu tamamlandı
                  </div>
                  {s.remainingTopics.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {s.remainingTopics.map((t) => (
                        <TopicStatusPill
                          key={t.subjectKey + t.topic}
                          topic={t.topic}
                          status={getStatus(s.section, t.subjectKey, t.topic)}
                          onClick={() => cycleStatus(s.section, t.subjectKey, t.topic)}
                        />
                      ))}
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
