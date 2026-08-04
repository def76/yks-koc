import { Card } from "@/components/ui/Card";
import { useCountdown } from "@/hooks/useCountdown";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { EXAM_SESSIONS, EXAM_CALENDAR_INFO, DEFAULT_EXAM_DATE } from "@/constants/examSessions";

function formatTarih(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00`);
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long" });
}

export default function SayacPage() {
  const { profile } = useProfileSettings();
  const examDate = profile?.exam_date ?? DEFAULT_EXAM_DATE;
  const examYear = new Date(`${examDate}T00:00:00`).getFullYear();

  const { gun, saat, dakika, saniye } = useCountdown(examDate);
  const units: [string, number][] = [
    ["gün", gun],
    ["saat", saat],
    ["dakika", dakika],
    ["saniye", saniye],
  ];

  return (
    <div>
      <div className="mb-6 text-center font-sora text-[28px] font-extrabold text-textPrimary">YKS {examYear} Ne Zaman?</div>

      <div className="mb-8 flex justify-center gap-3">
        {units.map(([label, val]) => (
          <div
            key={label}
            className="w-[76px] rounded-lg border-[1.5px] py-3.5 text-center"
            style={{ borderColor: "var(--color-accent-glow)" }}
          >
            <div className="font-sora text-[26px] font-extrabold leading-none text-textPrimary">{String(val).padStart(2, "0")}</div>
            <div className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-wide text-textMuted">{label}</div>
          </div>
        ))}
      </div>

      <div className="mb-3 text-center text-[15px] font-bold text-textPrimary">{examYear} YKS Sınav Takvimi (Tahmini)</div>

      <div className="mb-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {EXAM_SESSIONS.map((s) => (
          <Card key={s.key}>
            <span
              className="inline-block rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-accent"
              style={{ backgroundColor: "var(--color-accent-glow-soft)" }}
            >
              {s.no}. Oturum
            </span>
            <div className="mb-2.5 mt-1.5 font-sora text-[16px] font-bold text-textPrimary">
              {s.label} {examYear}
            </div>
            <div className="space-y-1.5 text-[12px] text-textSecondary">
              <div className="flex items-center gap-1.5">
                📅 <span>{formatTarih(s.date)}</span>
              </div>
              <div className="flex items-center gap-1.5">
                🕐 <span>{s.time}</span>
              </div>
              <div className="flex items-center gap-1.5">
                ⏳ <span>{s.durationMin} Dakika</span>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mb-3.5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {EXAM_CALENDAR_INFO.map((info) => (
            <div key={info.title}>
              <div className="mb-0.5 text-[12px] font-semibold text-textPrimary">{info.title}</div>
              <div className="mb-1 text-[13.5px] font-bold text-accent">
                {info.period} <span className="text-[10.5px] font-medium text-textMuted">(Tahmini)</span>
              </div>
              <div className="text-[11px] leading-relaxed text-textMuted">
                {info.desc}
                {info.link && (
                  <>
                    {" "}
                    (
                    <a href={info.link.href} target="_blank" rel="noreferrer" className="text-accent underline">
                      {info.link.label}
                    </a>
                    )
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
