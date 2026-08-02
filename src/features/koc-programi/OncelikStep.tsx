import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TYT_ALT_DERS_HARITASI } from "@/constants/tracks";
import type { DersDurumEntry, DersDurumTipi } from "@/features/koc-programi/useKocProgramiState";

interface SubjectGap {
  key: string;
  label: string;
  section: "TYT" | "AYT";
  ratio: number;
  netAcigi: number;
  mevcutNet: number;
  hedefNet: number;
  total: number;
  zorluk: number;
  agirlik: number;
  tahminiPuanKazanci: number;
  tahminiHafta: number;
}

interface PlanDers {
  key: string;
  label: string;
  section: "TYT" | "AYT";
  topics: { topic: string; subjectKey: string }[];
}

interface OncelikStepProps {
  priority: SubjectGap[];
  strong: SubjectGap[];
  hasTargets: boolean;
  onBack: () => void;
  onNext: () => void;
  dersler: PlanDers[];
  oncelikYolu: "sade" | "detayli" | null;
  setOncelikYolu: (yol: "sade" | "detayli") => void;
  detayliDurumlar: Record<string, DersDurumEntry>;
  setDersDurumu: (section: "TYT" | "AYT", subjectKey: string, durum: DersDurumTipi) => void;
  toggleEksikKonu: (section: "TYT" | "AYT", subjectKey: string, topic: string) => void;
}

function fmt(n: number) {
  return Number(n.toFixed(1)).toString();
}

function dersId(section: "TYT" | "AYT", subjectKey: string) {
  return `${section}:${subjectKey}`;
}

/**
 * TYT "Fen Bilimleri"/"Sosyal Bilimler" gibi birleşik dersleri, SADECE bu checklist
 * görünümünde (net/skor'a dokunmadan) kendi granüler alt-derslerine (Fizik/Kimya/
 * Biyoloji, Tarih/Coğrafya/Felsefe/Din) açar — bkz. constants/tracks.ts'teki
 * TYT_ALT_DERS_HARITASI. Alt-ders tanımı yoksa (Türkçe, Matematik, tüm AYT dersleri)
 * ders olduğu gibi tek kart olarak kalır.
 */
function kartlariGenislet(d: PlanDers): PlanDers[] {
  const altDersler = d.section === "TYT" ? TYT_ALT_DERS_HARITASI[d.key] : undefined;
  if (!altDersler) return [d];
  return altDersler.map((alt) => ({ key: alt.key, label: alt.label, section: d.section, topics: alt.topics }));
}

/** Bir bölümün (TYT/AYT) küçük harf başlığı — kartları ders türüne göre gruplamak için. */
function SectionBasligi({ section }: { section: "TYT" | "AYT" }) {
  return <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wide text-textMuted">{section}</div>;
}

/** "Neden?" açıklaması, öncelik skorunun bileşenlerinden (zorluk, ağırlık, net açığı) otomatik üretilir — elle yazılmaz. */
function buildGerekce(s: SubjectGap): string {
  const zorlukIfade =
    s.zorluk <= 0.8
      ? "müfredatı görece kısa olduğu için net kazanmak ucuz"
      : s.zorluk >= 1.3
        ? "zor bir ders olsa da net başına puan katkısı yüksek"
        : "orta zorlukta ama net açığı büyük";
  return `${s.label} önce, çünkü ${zorlukIfade} ve ${s.total} soruda ${fmt(s.netAcigi)} net açığın var (1 net ~${s.agirlik.toFixed(2)} puan getiriyor) — en hızlı kazanç burada.`;
}

function DurumSecenegi({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border-[1.5px] px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ${
        active ? "border-textPrimary bg-textPrimary text-bg" : "border-borderStrong bg-transparent text-textPrimary"
      }`}
    >
      {label}
    </button>
  );
}

function DersDetayliKart({
  ders,
  entry,
  onSetDurum,
  onToggleTopic,
}: {
  ders: PlanDers;
  entry: DersDurumEntry | undefined;
  onSetDurum: (durum: DersDurumTipi) => void;
  onToggleTopic: (topic: string) => void;
}) {
  const [konulariAc, setKonulariAc] = useState(false);
  const durum = entry?.durum;
  const eksikKonuIdler = entry?.eksikKonuIdler ?? [];

  return (
    <div className="mb-2 rounded-lg border border-borderStrong px-2.5 py-2.5">
      <div className="mb-2 text-[13.5px] font-medium text-textPrimary">{ders.label}</div>
      <div className="flex flex-wrap gap-1.5">
        <DurumSecenegi label="Hiç başlamadım" active={durum === "hic-baslamadim"} onClick={() => onSetDurum("hic-baslamadim")} />
        <DurumSecenegi
          label="Başladım, eksiklerim var"
          active={durum === "eksik-var"}
          onClick={() => {
            // Zaten seçiliyse (ör. daha önce "Tamam" ile kapatılmış), tekrar tıklamak
            // checklist'i yeniden açar — kullanıcı işaretlerini düzenlemek için ayrı
            // bir yol daha (bkz. "Düzenle" linki de aynı işi yapıyor).
            if (durum === "eksik-var") setKonulariAc(true);
            else onSetDurum("eksik-var");
          }}
        />
        <DurumSecenegi label="Bitirdim" active={durum === "bitirdim"} onClick={() => onSetDurum("bitirdim")} />
      </div>
      {durum === "eksik-var" && (
        <div className="mt-2">
          {!konulariAc &&
            (eksikKonuIdler.length === 0 ? (
              <Button variant="ghost" className="px-3 py-1.5 text-[12px]" onClick={() => setKonulariAc(true)}>
                Lütfen eksik olduğun konuları işaretle
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-[12px] text-textSecondary">
                <span>{eksikKonuIdler.length} konu işaretlendi</span>
                <button
                  type="button"
                  onClick={() => setKonulariAc(true)}
                  className="font-semibold text-textPrimary underline underline-offset-2"
                >
                  Düzenle
                </button>
              </div>
            ))}
          {konulariAc && (
            <div>
              <div className="mt-1.5 max-h-56 overflow-y-auto rounded-lg bg-cardRaised px-2.5 py-2">
                {ders.topics.map((t) => (
                  <label
                    key={t.topic}
                    className="flex cursor-pointer items-center gap-2 py-1 text-[12.5px] text-textSecondary"
                  >
                    <input
                      type="checkbox"
                      checked={eksikKonuIdler.includes(t.topic)}
                      onChange={() => onToggleTopic(t.topic)}
                    />
                    {t.topic}
                  </label>
                ))}
              </div>
              <Button variant="solid" className="mt-2 px-3 py-1.5 text-[12px]" onClick={() => setKonulariAc(false)}>
                Tamam
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function OncelikStep({
  priority,
  strong,
  onBack,
  onNext,
  dersler,
  oncelikYolu,
  setOncelikYolu,
  detayliDurumlar,
  setDersDurumu,
  toggleEksikKonu,
}: OncelikStepProps) {
  const [acikNeden, setAcikNeden] = useState<Set<string>>(new Set());

  function toggleNeden(key: string) {
    setAcikNeden((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  if (oncelikYolu === null) {
    return (
      <div>
        <Card>
          <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Nasıl bir öncelik planı istersin?</div>
          <div className="mb-3.5 text-[12.5px] leading-relaxed text-textMuted">
            Ders ders hangi konularda eksiğin olduğunu işaretlemek ister misin, yoksa bunu bizim otomatik hesaplamamızı mı tercih edersin?
          </div>
          <div className="flex flex-col gap-2">
            <Button variant="solid" onClick={() => setOncelikYolu("detayli")}>
              Detaylı program istiyorum
            </Button>
            <Button variant="ghost" onClick={() => setOncelikYolu("sade")}>
              Uğraşmak istemiyorum
            </Button>
          </div>
        </Card>
        <div className="mt-4 flex gap-2.5">
          <Button variant="ghost" onClick={onBack}>
            Geri
          </Button>
        </div>
      </div>
    );
  }

  if (oncelikYolu === "detayli") {
    return (
      <div>
        <Card>
          <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Derslerini işaretle</div>
          {(["TYT", "AYT"] as const).map((section) => {
            const grup = dersler.filter((d) => d.section === section);
            if (grup.length === 0) return null;
            return (
              <div key={section} className="mb-3 last:mb-0">
                <SectionBasligi section={section} />
                {grup
                  .flatMap((d) => kartlariGenislet(d))
                  .map((d) => {
                    const id = dersId(d.section, d.key);
                    return (
                      <DersDetayliKart
                        key={id}
                        ders={d}
                        entry={detayliDurumlar[id]}
                        onSetDurum={(durum) => setDersDurumu(d.section, d.key, durum)}
                        onToggleTopic={(topic) => toggleEksikKonu(d.section, d.key, topic)}
                      />
                    );
                  })}
              </div>
            );
          })}
        </Card>
        <div className="mt-4 flex gap-2.5">
          <Button variant="ghost" onClick={onBack}>
            Geri
          </Button>
          <Button variant="solid" className="flex-1" onClick={onNext}>
            Çalışma programını oluştur
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 text-[11.5px] leading-relaxed text-textMuted">
        Detaylı program istiyorsan, Detaylı Program seçeneğinden konularını doldurabilirsin.
      </div>
      <Card className="mb-3">
        <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Önce bunlara odaklan</div>
        {(["TYT", "AYT"] as const).map((section) => {
          const grup = priority.filter((s) => s.section === section);
          if (grup.length === 0) return null;
          return (
            <div key={section} className="mb-2 last:mb-0">
              <SectionBasligi section={section} />
              {grup.map((s) => (
                <div key={s.key} className="mb-1.5 rounded-lg bg-textPrimary px-2.5 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-medium text-bg">
                      {s.label}
                      {s.netAcigi > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleNeden(s.key)}
                          title="Neden?"
                          className="flex h-4 w-4 items-center justify-center rounded-full border border-bg text-[9px] font-bold leading-none text-bg opacity-60 hover:opacity-100"
                        >
                          i
                        </button>
                      )}
                    </span>
                    <span className="font-mono text-xs font-semibold text-bg">
                      {s.netAcigi > 0 ? `+${fmt(s.netAcigi)} net` : "Hedefe ulaştın"}
                    </span>
                  </div>
                  {s.netAcigi > 0 && (
                    <div className="mt-1 font-mono text-[10.5px] text-bg opacity-70">
                      ~{fmt(s.tahminiPuanKazanci)} puan · ~{s.tahminiHafta} hafta
                    </div>
                  )}
                  {acikNeden.has(s.key) && s.netAcigi > 0 && (
                    <div className="mt-1.5 border-l-2 border-bg py-0.5 pl-2 text-[11px] leading-relaxed text-bg opacity-80">
                      {buildGerekce(s)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </Card>
      <Card>
        <div className="mb-2.5 text-[13px] font-semibold text-textSecondary">İyi durumdasın</div>
        {strong.length === 0 && <div className="text-[12.5px] text-textMuted">Henüz güçlü bir ders yok, önce zayıfları toparlayalım.</div>}
        {(["TYT", "AYT"] as const).map((section) => {
          const grup = strong.filter((s) => s.section === section);
          if (grup.length === 0) return null;
          return (
            <div key={section} className="mb-2 last:mb-0">
              <SectionBasligi section={section} />
              {grup.map((s) => (
                <div key={s.key} className="mb-1.5 flex items-center justify-between rounded-lg border border-borderStrong px-2.5 py-2">
                  <span className="text-[13.5px] font-medium text-textPrimary">{s.label}</span>
                  <span className="font-mono text-xs font-semibold text-textSecondary">
                    {fmt(s.mevcutNet)} / {fmt(s.hedefNet)} net
                  </span>
                </div>
              ))}
            </div>
          );
        })}
      </Card>
      <div className="mt-4 flex gap-2.5">
        <Button variant="ghost" onClick={onBack}>
          Geri
        </Button>
        <Button variant="solid" className="flex-1" onClick={onNext}>
          Çalışma programını oluştur
        </Button>
      </div>
    </div>
  );
}
