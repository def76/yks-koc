import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useDenemeAnalizi, type DenemeGosterim, type TytOption } from "@/features/deneme-analiz/useDenemeAnalizi";
import { TYT_SUBJECTS, AYT_ENTRY_SUBJECTS, TRACKS } from "@/constants/tracks";
import { AYT_BATTERY, YDT_BATTERY } from "@/features/net-hesaplama/useNetHesaplama";
import { resolveYanlisGruplari, toplamYanlis } from "@/utils/konuYanlisAnalizi";
import type { TrackKey } from "@/types/track";
import type { ExamSectionDb, TrackKeyDb } from "@/supabase/types";

const AYT_TUM_DERSLER = [...AYT_BATTERY, ...YDT_BATTERY];

const YAYIN_PRESETLERI = ["3D", "Limit", "Bilgi Sarmal", "Apotemi", "Karekök", "Tonguç", "Palme", "Endemik", "Diğer"];

interface DogruYanlis {
  dogru: string;
  yanlis: string;
}

function bugun() {
  return new Date().toISOString().slice(0, 10);
}

interface DenemeFormProps {
  title: string;
  subjects: { key: string; label: string; total: number }[];
  onSubmit: (
    denemeAdi: string,
    yayin: string,
    enteredOn: string,
    dogruYanlis: Record<string, { dogru: number; yanlis: number }>,
    tytEslesId: number | null
  ) => void;
  /** Sadece AYT formunda verilir — dolduğunda "Hangi TYT denemesiyle eşleşsin?" seçicisi gösterilir. */
  tytOptions?: TytOption[];
  defaultTytEslesId?: (enteredOn: string) => number | null;
  /** Verilirse "Tüm dersleri göster" bağlantısıyla `subjects` yerine bu tam liste gösterilebilir. */
  allSubjects?: { key: string; label: string; total: number }[];
}

// Üst seviyede tanımlı — sayfa içinde tanımlanırsa her render'da yeniden
// monte olup inputların odağını kaybettiriyor (bilinen React tuzağı).
function DenemeForm({ title, subjects, onSubmit, tytOptions, defaultTytEslesId, allSubjects }: DenemeFormProps) {
  const [denemeAdi, setDenemeAdi] = useState("");
  const [yayin, setYayin] = useState("");
  const [enteredOn, setEnteredOn] = useState(bugun());
  const [answers, setAnswers] = useState<Record<string, DogruYanlis>>({});
  const [tytEslesIdManuel, setTytEslesIdManuel] = useState<number | null | "otomatik">("otomatik");
  const [tumDersler, setTumDersler] = useState(false);

  const otomatikTytEslesId = defaultTytEslesId ? defaultTytEslesId(enteredOn) : null;
  const etkinTytEslesId = tytEslesIdManuel === "otomatik" ? otomatikTytEslesId : tytEslesIdManuel;
  const gosterilenDersler = tumDersler && allSubjects ? allSubjects : subjects;

  function setVal(key: string, field: "dogru" | "yanlis", val: string) {
    const subject = gosterilenDersler.find((s) => s.key === key);
    setAnswers((p) => {
      const current = p[key] || { dogru: "", yanlis: "" };
      let next = val;
      if (subject && val !== "") {
        const num = Math.max(0, Number(val) || 0);
        const otherField = field === "dogru" ? "yanlis" : "dogru";
        const otherNum = Math.max(0, Number(current[otherField]) || 0);
        const maxAllowed = Math.max(0, subject.total - otherNum);
        next = String(Math.min(num, maxAllowed));
      }
      return { ...p, [key]: { ...current, [field]: next } };
    });
  }

  const asimliDersler = new Set(
    gosterilenDersler
      .filter((s) => {
        const a = answers[s.key];
        return (Number(a?.dogru) || 0) + (Number(a?.yanlis) || 0) > s.total;
      })
      .map((s) => s.key)
  );
  const herhangiBirDersDolduruldu = gosterilenDersler.some((s) => {
    const a = answers[s.key];
    return (a?.dogru ?? "") !== "" || (a?.yanlis ?? "") !== "";
  });
  const kaydetKilitli = asimliDersler.size > 0 || !herhangiBirDersDolduruldu;

  function handleSubmit() {
    if (kaydetKilitli) return;
    const dogruYanlis: Record<string, { dogru: number; yanlis: number }> = {};
    gosterilenDersler.forEach((s) => {
      const a = answers[s.key] || {};
      dogruYanlis[s.key] = { dogru: Number(a.dogru) || 0, yanlis: Number(a.yanlis) || 0 };
    });
    onSubmit(denemeAdi, yayin, enteredOn, dogruYanlis, tytOptions ? etkinTytEslesId : null);
    setDenemeAdi("");
    setYayin("");
    setEnteredOn(bugun());
    setAnswers({});
    setTytEslesIdManuel("otomatik");
    setTumDersler(false);
  }

  return (
    <Card className="mb-3.5">
      <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">{title}</div>
      <div className="flex flex-wrap gap-2.5">
        <TextField label="Deneme adı (opsiyonel)" type="text" mono={false} value={denemeAdi} onChange={setDenemeAdi} width={260} />
        <div>
          <label className="text-xs font-medium text-textSecondary">Yayın (opsiyonel)</label>
          <input
            list="yayin-presetleri"
            value={yayin}
            onChange={(e) => setYayin(e.target.value)}
            placeholder="Ör. Tonguç"
            style={{ width: 150 }}
            className="mt-1 block rounded-[7px] border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 font-sans text-sm text-textPrimary outline-none transition-all duration-200 hover:border-accent hover:shadow-input-hover focus:border-accent focus:shadow-input-focus"
          />
        </div>
        <TextField label="Deneme tarihi" type="date" mono={false} value={enteredOn} onChange={setEnteredOn} width={150} />
      </div>
      {tytOptions && (
        <div className="mt-2.5">
          <label className="text-xs font-medium text-textSecondary">Hangi TYT denemesiyle eşleşsin?</label>
          {tytOptions.length === 0 ? (
            <div className="mt-1 text-[11.5px] text-textMuted">Henüz TYT denemen yok — önce bir TYT denemesi ekle.</div>
          ) : (
            <select
              value={etkinTytEslesId ?? ""}
              onChange={(e) => setTytEslesIdManuel(e.target.value === "" ? null : Number(e.target.value))}
              className="mt-1 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 text-[13px] text-textPrimary"
            >
              {tytOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.enteredOn} {t.denemeAdi ? `— ${t.denemeAdi}` : ""}
                  {t.id === otomatikTytEslesId ? " (önerilen)" : ""}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      <div className="mt-3">
        {gosterilenDersler.map((s) => {
          const dogru = Number(answers[s.key]?.dogru) || 0;
          const yanlis = Number(answers[s.key]?.yanlis) || 0;
          const bos = s.total - dogru - yanlis;
          const asimVar = asimliDersler.has(s.key);
          return (
            <div key={s.key} className="flex items-end justify-between gap-2.5 border-b border-border py-2 last:border-b-0">
              <div className="flex-1">
                <div className="text-[13px] font-medium text-textPrimary">{s.label}</div>
                <div className="font-mono text-[10px] text-textMuted">
                  {s.total} soru{(answers[s.key]?.dogru || answers[s.key]?.yanlis) && ` · Boş: ${bos}`}
                </div>
                {asimVar && <div className="mt-0.5 text-[10px] text-negative">Doğru + yanlış {s.total}'i aşamaz</div>}
              </div>
              <TextField
                label="Doğru"
                width={56}
                value={answers[s.key]?.dogru ?? ""}
                onChange={(v) => setVal(s.key, "dogru", v)}
                error={asimVar}
              />
              <TextField
                label="Yanlış"
                width={56}
                value={answers[s.key]?.yanlis ?? ""}
                onChange={(v) => setVal(s.key, "yanlis", v)}
                error={asimVar}
              />
            </div>
          );
        })}
      </div>
      {allSubjects && (
        <button
          type="button"
          onClick={() => setTumDersler((v) => !v)}
          className="mt-2.5 text-[11.5px] font-semibold text-accent hover:underline"
        >
          {tumDersler ? "Sadece alanıma göre dersleri göster" : "Tüm dersleri göster"}
        </button>
      )}
      <Button
        variant="solid"
        className="mt-4 w-full"
        onClick={handleSubmit}
        disabled={kaydetKilitli}
        title={asimliDersler.size > 0 ? "Bir dersin doğru+yanlışı soru sayısını aşıyor" : !herhangiBirDersDolduruldu ? "En az bir ders doldurulmalı" : undefined}
      >
        Denemeyi Kaydet
      </Button>
    </Card>
  );
}

interface KonuYanlisAdimiProps {
  examSection: ExamSectionDb;
  track: TrackKey | null;
  yanlisSayilari: Record<string, number>;
  onSave: (konuYanlislari: Record<string, Record<string, number>>) => void;
  onSkip: () => void;
}

// Üst seviyede tanımlı — aynı remount tuzağını önlemek için.
function KonuYanlisAdimi({ examSection, track, yanlisSayilari, onSave, onSkip }: KonuYanlisAdimiProps) {
  const gruplar = resolveYanlisGruplari(examSection, track, yanlisSayilari);
  const toplam = toplamYanlis(yanlisSayilari);
  const [sayaclar, setSayaclar] = useState<Record<string, Record<string, number>>>({});

  function arttir(grupLabel: string, konu: string) {
    setSayaclar((p) => {
      const grup = { ...(p[grupLabel] ?? {}) };
      grup[konu] = (grup[konu] ?? 0) + 1;
      return { ...p, [grupLabel]: grup };
    });
  }

  const isaretliToplam = Object.values(sayaclar).reduce((t, g) => t + Object.values(g).reduce((a, b) => a + b, 0), 0);

  return (
    <Card className="mb-3.5" style={{ borderColor: "var(--color-accent)", borderWidth: 2 }}>
      <div className="mb-1 text-[13px] font-semibold text-textPrimary">{toplam} yanlışın var. Hangi konulardan?</div>
      <div className="mb-3 text-[11px] leading-relaxed text-textMuted">
        Yanlış yaptığın konulara bastıkça sayaç artar (bir konudan birden fazla yanlış olabilir). Toplamın {toplam}'a eşit olması
        gerekmiyor — istersen sadece bazılarını işaretleyip geç.
      </div>
      {gruplar.length === 0 && <div className="text-[12.5px] text-textMuted">Yanlışın olan ders bulunamadı.</div>}
      {gruplar.map((g) => (
        <div key={g.key} className="mb-3 last:mb-0">
          <div className="mb-1.5 text-[12.5px] font-medium text-textPrimary">
            {g.label} <span className="font-normal text-textMuted">({g.yanlisSayisi} yanlış)</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {g.topics.map((t) => {
              const sayi = sayaclar[g.label]?.[t.topic] ?? 0;
              return (
                <button
                  key={t.subjectKey + t.topic}
                  type="button"
                  onClick={() => arttir(g.label, t.topic)}
                  className={`rounded-full border px-2.5 py-[5px] text-[11.5px] font-sans ${
                    sayi > 0 ? "border-negative bg-negative text-white" : "border-borderStrong bg-transparent text-textSecondary hover:bg-cardRaised"
                  }`}
                >
                  {t.topic}
                  {sayi > 0 ? ` (${sayi})` : ""}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-4 flex gap-2.5">
        <Button variant="ghost" className="flex-1" onClick={onSkip}>
          Şimdilik geç
        </Button>
        <Button variant="solid" className="flex-1" onClick={() => onSave(sayaclar)}>
          Kaydet {isaretliToplam > 0 ? `(${isaretliToplam})` : ""}
        </Button>
      </div>
    </Card>
  );
}

interface DenemeKartiProps {
  g: DenemeGosterim;
  onDelete: (id: number) => void;
  onIsaretle: (g: DenemeGosterim) => void;
}

// Üst seviyede tanımlı — aynı remount tuzağını önlemek için.
function DenemeKarti({ g, onDelete, onIsaretle }: DenemeKartiProps) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="rounded-lg border border-negative p-3">
        <div className="mb-2.5 text-[12.5px] text-textPrimary">
          Bu denemeyi silmek istediğine emin misin? Bu, Koç Programı'ndaki hesaplamalarını etkileyebilir.
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="flex-1 rounded-full border-[1.5px] border-borderStrong px-3 py-1.5 text-xs font-semibold text-textPrimary"
          >
            Hayır
          </button>
          <button
            type="button"
            onClick={() => onDelete(g.id)}
            style={{ backgroundColor: "var(--color-negative)" }}
            className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white"
          >
            Evet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative rounded-lg border border-borderStrong p-3">
      <button
        type="button"
        onClick={() => setConfirming(true)}
        title="Denemeyi sil"
        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-negative text-xs font-bold text-white shadow"
      >
        ✕
      </button>
      <div className="mb-1.5 flex items-baseline justify-between pr-4">
        <div className="text-[13px] font-semibold text-textPrimary">
          {g.examSection} {g.denemeAdi ? `— ${g.denemeAdi}` : ""}
        </div>
        <div className="font-mono text-[10.5px] text-textMuted">{g.enteredOn}</div>
      </div>
      <div className="mb-1.5 flex items-center justify-between text-[12px] text-textSecondary">
        <span>
          Net: <span className="font-mono font-semibold text-textPrimary">{g.netToplam.toFixed(2)}</span>
        </span>
        {g.yayin && <span className="rounded-full border border-borderStrong px-2 py-0.5 text-[10.5px] text-textMuted">{g.yayin}</span>}
      </div>
      {g.eslesenTyt && (
        <div className="mb-1.5 flex items-center justify-between gap-2 rounded-md border border-border bg-cardRaised px-2 py-1.5 text-[11px] text-textSecondary">
          <span>
            🔗 Eşleşen TYT: {g.eslesenTyt.enteredOn} {g.eslesenTyt.denemeAdi ? `— ${g.eslesenTyt.denemeAdi}` : ""} · net{" "}
            {g.eslesenTyt.netToplam.toFixed(2)}
          </span>
          <button type="button" onClick={() => onDelete(g.eslesenTyt!.id)} className="shrink-0 text-negative hover:underline">
            TYT'yi kaldır
          </button>
        </div>
      )}
      {g.sonuclar.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {g.sonuclar.map((s) => (
            <div key={s.puanTuru} className="rounded-md border border-border px-2 py-1.5 text-[11.5px]">
              <div className="font-semibold text-textPrimary">{s.label}</div>
              <div className="font-mono text-textSecondary">
                {s.hamPuan.toFixed(2)} puan · ~{s.siralama.toLocaleString("tr-TR")}. sıra
              </div>
            </div>
          ))}
        </div>
      )}
      {g.eksikTytUyarisi && (
        <div className="mt-1.5 text-[11px] text-textMuted">Bu denemenin TYT'si girilmemiş, sıralama tahmini eksik.</div>
      )}
      {g.yanlislarIsaretlenmedi && (
        <div className="mt-1.5 flex items-center justify-between gap-2 rounded-md bg-[var(--color-accent-glow-soft)] px-2 py-1.5 text-[11px] text-textPrimary">
          <span>⚠️ Yanlışları işaretlenmedi</span>
          <button type="button" onClick={() => onIsaretle(g)} className="shrink-0 font-semibold text-accent hover:underline">
            Şimdi işaretle
          </button>
        </div>
      )}
    </div>
  );
}

interface PendingYanlis {
  rowId: number;
  examSection: ExamSectionDb;
  track: TrackKeyDb | null;
  yanlisSayilari: Record<string, number>;
}

function dogruYanlisToplamlari(dy: Record<string, { dogru: number; yanlis: number }>) {
  const yanlisSayilari: Record<string, number> = {};
  let toplam = 0;
  for (const [k, v] of Object.entries(dy)) {
    yanlisSayilari[k] = v.yanlis;
    toplam += v.yanlis;
  }
  return { yanlisSayilari, toplam };
}

export default function NetGecmisiPage() {
  const { user } = useAuth();
  const { profile } = useProfileSettings();
  const { loading, gosterimler, addDeneme, saveKonuYanlislari, deleteDeneme, tytOptions, defaultTytEslesId } = useDenemeAnalizi();
  const track = (profile?.track as TrackKey) ?? "sayisal";
  const [pending, setPending] = useState<PendingYanlis | null>(null);

  async function handleTytSubmit(adi: string, yayin: string, tarih: string, dy: Record<string, { dogru: number; yanlis: number }>) {
    const id = await addDeneme("TYT", track, adi, yayin, tarih, dy);
    const { yanlisSayilari, toplam } = dogruYanlisToplamlari(dy);
    if (id != null && toplam > 0) setPending({ rowId: id, examSection: "TYT", track, yanlisSayilari });
  }

  async function handleAytSubmit(
    adi: string,
    yayin: string,
    tarih: string,
    dy: Record<string, { dogru: number; yanlis: number }>,
    tytEslesId: number | null
  ) {
    const id = await addDeneme("AYT", track, adi, yayin, tarih, dy, tytEslesId);
    const { yanlisSayilari, toplam } = dogruYanlisToplamlari(dy);
    if (id != null && toplam > 0) setPending({ rowId: id, examSection: "AYT", track, yanlisSayilari });
  }

  if (!user) {
    return (
      <Card className="text-center">
        <div className="mb-2 text-sm font-semibold text-textPrimary">Deneme Analiz Merkezi giriş gerektirir</div>
        <div className="mb-4 text-[12.5px] leading-relaxed text-textSecondary">
          Deneme sonuçlarının kalıcı olması ve zaman içindeki gelişimini görebilmen için bir hesaba ihtiyaç var.
        </div>
        <Link to="/hesabim" className="text-[13px] font-semibold text-accent">
          Hesabım sayfasına git →
        </Link>
      </Card>
    );
  }

  return (
    <div>
      <datalist id="yayin-presetleri">
        {YAYIN_PRESETLERI.map((y) => (
          <option key={y} value={y} />
        ))}
      </datalist>

      <Card className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">
        Her yeni deneme sonucunu ayrı ayrı kaydet — geçmiş denemelerin ve her birinin verdiği tahmini puan/sıralama burada birikir. AYT
        formu Hesabım'da seçili alanına ({TRACKS[track].label}) göre ilgili dersleri gösterir; başka bir puan türü de hesaplamak
        istersen "Tüm dersleri göster" ile açabilirsin. Puan türleri (DİL hariç) seçtiğin (veya aynı tarihli/en son) TYT denemesiyle
        birleştirilerek hesaplanır ve tek bir oturum kartında gösterilir.
      </Card>

      {pending && (
        <KonuYanlisAdimi
          examSection={pending.examSection}
          track={(pending.track as TrackKey) ?? track}
          yanlisSayilari={pending.yanlisSayilari}
          onSave={(konuYanlislari) => {
            saveKonuYanlislari(pending.rowId, konuYanlislari);
            setPending(null);
          }}
          onSkip={() => setPending(null)}
        />
      )}

      <DenemeForm title="Yeni TYT Denemesi Ekle" subjects={TYT_SUBJECTS} onSubmit={handleTytSubmit} />
      <DenemeForm
        title="Yeni AYT Denemesi Ekle"
        subjects={AYT_ENTRY_SUBJECTS[track]}
        allSubjects={AYT_TUM_DERSLER}
        tytOptions={tytOptions}
        defaultTytEslesId={defaultTytEslesId}
        onSubmit={handleAytSubmit}
      />

      {loading && <Card className="text-center text-[13px] text-textMuted">Yükleniyor…</Card>}

      {!loading && gosterimler.length === 0 && (
        <Card className="text-center text-[13px] text-textMuted">Henüz deneme kaydın yok — yukarıdan ilk denemeni ekle.</Card>
      )}

      {!loading && gosterimler.length > 0 && (
        <Card>
          <div className="mb-3 text-[13px] font-semibold text-textPrimary">Deneme Geçmişin</div>
          <div className="space-y-2.5">
            {gosterimler.map((g) => (
              <DenemeKarti
                key={g.key}
                g={g}
                onDelete={deleteDeneme}
                onIsaretle={(gosterim) =>
                  setPending({
                    rowId: gosterim.id,
                    examSection: gosterim.examSection,
                    track: gosterim.track,
                    yanlisSayilari: gosterim.yanlisSayilari,
                  })
                }
              />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
