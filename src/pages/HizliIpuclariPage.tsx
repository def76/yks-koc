import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { QUICK_TIPS } from "@/constants/quickTips";
import { TYT_TOPIC_DAGILIMI } from "@/constants/tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "@/constants/aytDagilim";
import { konuToplam } from "@/utils/topics";
import type { TopicDagilimMap } from "@/types/topics";

// QUICK_TIPS'teki ders adlarını gerçek konu-dağılımı anahtarlarına eşler.
// Bazı kartlar (Fen Bilimleri, Sosyal Bilimler, Edebiyat/Sosyal) birden
// fazla ham dersi birleştirir — bu, sınavın kendisinin net girişini nasıl
// gruplandırdığıyla aynı mantık (bkz. constants/tracks.ts).
const TYT_SUBJECT_KEYS: Record<string, string[]> = {
  Türkçe: ["turkce"],
  Matematik: ["matematik", "geometri"],
  "Fen Bilimleri": ["fizik", "kimya", "biyoloji"],
  "Sosyal Bilimler": ["tarih", "cografya", "felsefe", "din"],
};
const AYT_SUBJECT_KEYS: Record<string, string[]> = {
  Matematik: ["matematik", "geometri"],
  Fizik: ["fizik"],
  Kimya: ["kimya"],
  Biyoloji: ["biyoloji"],
  "Edebiyat / Sosyal": ["edebiyat", "tarih", "cografya", "felsefe", "din"],
};

function topKonularWithCount(dagilim: TopicDagilimMap, keys: string[], limit = 5) {
  const all = keys.flatMap((k) => dagilim[k]?.konular ?? []);
  return [...all]
    .sort((a, b) => konuToplam(b) - konuToplam(a))
    .slice(0, limit)
    .map((k) => ({ konu: k.konu, toplam: konuToplam(k) }));
}

export default function HizliIpuclariPage() {
  return (
    <div>
      <Card className="mb-3.5">
        <div className="text-[12.5px] leading-relaxed text-textSecondary">
          Az konuyla çok soru getiren, kısa sürede net yükselten başlıklar. Her dersin altındaki "en çok soru gelen konular" listesi,
          gerçek yıllara göre soru dağılımı verisinden hesaplanıyor — sınav yaklaştıysa önce oradan çalış.
        </div>
      </Card>
      {Object.entries(QUICK_TIPS).map(([section, subjects]) => {
        const dagilim = section === "TYT" ? TYT_TOPIC_DAGILIMI : AYT_TOPIC_DAGILIMI;
        const keyMap = section === "TYT" ? TYT_SUBJECT_KEYS : AYT_SUBJECT_KEYS;
        return (
          <div key={section} className="mb-3.5">
            <div className="mb-2 font-mono text-[11px] uppercase tracking-[1.5px] text-textMuted">{section}</div>
            {subjects.map((s) => {
              const topKonular = topKonularWithCount(dagilim, keyMap[s.subject] ?? []);
              const maxToplam = Math.max(1, ...topKonular.map((k) => k.toplam));
              return (
                <Card key={s.subject} className="mb-2.5">
                  <div className="mb-2 text-[13.5px] font-semibold text-textPrimary">{s.subject}</div>
                  {s.tips.map((t, i) => (
                    <div key={i} className="mb-1.5 flex gap-2 text-[12.5px] leading-relaxed text-textSecondary">
                      <span className="text-textPrimary">—</span>
                      <span>{t}</span>
                    </div>
                  ))}

                  {topKonular.length > 0 && (
                    <div className="mt-3 border-t border-border pt-3">
                      <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[1px] text-textMuted">En çok soru gelen konular</div>
                      {topKonular.map((k) => (
                        <div key={k.konu} className="mb-1.5">
                          <div className="mb-0.5 flex justify-between gap-2.5 text-[12px]">
                            <span className="text-textPrimary">{k.konu}</span>
                            <span className="shrink-0 font-mono text-textSecondary">{k.toplam}</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded bg-border">
                            <div className="h-full rounded bg-accent" style={{ width: `${(k.toplam / maxToplam) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        );
      })}
      <Link to="/konu-dagilimi" className="text-[12.5px] font-semibold text-accent">
        Tüm konu dağılımını ve durumunu gör →
      </Link>
    </div>
  );
}
