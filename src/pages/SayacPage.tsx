import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { useCountdown } from "@/hooks/useCountdown";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { EXAM_SESSIONS } from "@/constants/examSessions";

const DEFAULT_EXAM_DATE = "2027-06-19";

export default function SayacPage() {
  const { profile, updateSetting, isLoggedIn } = useProfileSettings();
  const [localExamDate, setLocalExamDate] = useState(DEFAULT_EXAM_DATE);
  const examDate = isLoggedIn ? profile?.exam_date ?? DEFAULT_EXAM_DATE : localExamDate;

  function handleExamDateChange(value: string) {
    if (isLoggedIn) updateSetting({ exam_date: value });
    else setLocalExamDate(value);
  }

  const { gun, saat, dakika, saniye } = useCountdown(examDate);
  const units: [string, number][] = [
    ["gün", gun],
    ["saat", saat],
    ["dakika", dakika],
    ["saniye", saniye],
  ];

  return (
    <div>
      <Card className="mb-4 text-center">
        <div className="mb-2.5 text-xs text-textSecondary">Sınava kalan süre</div>
        <div className="flex justify-center gap-3.5">
          {units.map(([label, val]) => (
            <div key={label}>
              <div className="font-sora text-[30px] font-semibold text-textPrimary">{String(val).padStart(2, "0")}</div>
              <div className="text-[10px] uppercase tracking-wide text-textMuted">{label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mb-4">
        <label className="text-xs font-medium text-textSecondary">Sınav tarihini ayarla</label>
        <input
          type="date"
          value={examDate}
          onChange={(e) => handleExamDateChange(e.target.value)}
          className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 font-mono text-sm text-textPrimary"
        />
        <div className="mt-2 text-[11px] leading-relaxed text-textMuted">
          Kesin oturum tarihleri ÖSYM tarafından açıklandığında burayı güncelle; şimdilik tahmini bir tarih girildi.
        </div>
      </Card>

      <Card>
        <div className="mb-2.5 text-sm font-semibold text-textPrimary">Sınav Oturumları</div>
        {EXAM_SESSIONS.map((s) => (
          <div key={s.label} className="flex justify-between border-b border-border py-2 text-sm">
            <span className="text-textPrimary">{s.label}</span>
            <span className="font-mono text-textSecondary">{s.date}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}
