import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useDenemeAnalizi, type DenemeGosterim } from "@/features/deneme-analiz/useDenemeAnalizi";
import { TYT_SUBJECTS } from "@/constants/tracks";
import { AYT_BATTERY, YDT_BATTERY } from "@/features/net-hesaplama/useNetHesaplama";
import type { TrackKey } from "@/types/track";

const AYT_TUM_DERSLER = [...AYT_BATTERY, ...YDT_BATTERY];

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
  onSubmit: (denemeAdi: string, enteredOn: string, dogruYanlis: Record<string, { dogru: number; yanlis: number }>) => void;
}

// Üst seviyede tanımlı — sayfa içinde tanımlanırsa her render'da yeniden
// monte olup inputların odağını kaybettiriyor (bilinen React tuzağı).
function DenemeForm({ title, subjects, onSubmit }: DenemeFormProps) {
  const [denemeAdi, setDenemeAdi] = useState("");
  const [enteredOn, setEnteredOn] = useState(bugun());
  const [answers, setAnswers] = useState<Record<string, DogruYanlis>>({});

  function setVal(key: string, field: "dogru" | "yanlis", val: string) {
    const subject = subjects.find((s) => s.key === key);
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

  function handleSubmit() {
    const dogruYanlis: Record<string, { dogru: number; yanlis: number }> = {};
    subjects.forEach((s) => {
      const a = answers[s.key] || {};
      dogruYanlis[s.key] = { dogru: Number(a.dogru) || 0, yanlis: Number(a.yanlis) || 0 };
    });
    onSubmit(denemeAdi, enteredOn, dogruYanlis);
    setDenemeAdi("");
    setEnteredOn(bugun());
    setAnswers({});
  }

  return (
    <Card className="mb-3.5">
      <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">{title}</div>
      <div className="flex flex-wrap gap-2.5">
        <TextField label="Deneme adı (opsiyonel)" type="text" mono={false} value={denemeAdi} onChange={setDenemeAdi} width={260} />
        <TextField label="Deneme tarihi" type="date" mono={false} value={enteredOn} onChange={setEnteredOn} width={150} />
      </div>
      <div className="mt-3">
        {subjects.map((s) => (
          <div key={s.key} className="flex items-end justify-between gap-2.5 border-b border-border py-2 last:border-b-0">
            <div className="flex-1">
              <div className="text-[13px] font-medium text-textPrimary">{s.label}</div>
              <div className="font-mono text-[10px] text-textMuted">{s.total} soru</div>
            </div>
            <TextField label="Doğru" width={56} value={answers[s.key]?.dogru ?? ""} onChange={(v) => setVal(s.key, "dogru", v)} />
            <TextField label="Yanlış" width={56} value={answers[s.key]?.yanlis ?? ""} onChange={(v) => setVal(s.key, "yanlis", v)} />
          </div>
        ))}
      </div>
      <Button variant="solid" className="mt-4 w-full" onClick={handleSubmit}>
        Denemeyi Kaydet
      </Button>
    </Card>
  );
}

interface DenemeKartiProps {
  g: DenemeGosterim;
  onDelete: (id: number) => void;
}

// Üst seviyede tanımlı — aynı remount tuzağını önlemek için.
function DenemeKarti({ g, onDelete }: DenemeKartiProps) {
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
      <div className="mb-1.5 text-[12px] text-textSecondary">
        Net: <span className="font-mono font-semibold text-textPrimary">{g.netToplam.toFixed(2)}</span>
      </div>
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
      {g.eksikTytUyarisi && <div className="mt-1.5 text-[11px] text-textMuted">Sayısal/EA/Sözel sıralaması için bir TYT denemesi de gir.</div>}
    </div>
  );
}

export default function NetGecmisiPage() {
  const { user } = useAuth();
  const { profile } = useProfileSettings();
  const { loading, gosterimler, addDeneme, deleteDeneme } = useDenemeAnalizi();
  const track = (profile?.track as TrackKey) ?? "sayisal";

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
      <Card className="mb-3.5 text-[12.5px] leading-relaxed text-textSecondary">
        Her yeni deneme sonucunu ayrı ayrı kaydet — geçmiş denemelerin ve her birinin verdiği tahmini puan/sıralama burada birikir.
        AYT denemesinde tüm dersleri (Sayısal, Eşit Ağırlık, Sözel, Dil) doldurursan hepsinin sıralaması aynı anda hesaplanır; puan
        türleri (DİL hariç) en son girdiğin TYT denemesiyle birleştirilerek hesaplanır.
      </Card>

      <DenemeForm
        title="Yeni TYT Denemesi Ekle"
        subjects={TYT_SUBJECTS}
        onSubmit={(adi, tarih, dy) => addDeneme("TYT", track, adi, tarih, dy)}
      />
      <DenemeForm
        title="Yeni AYT Denemesi Ekle"
        subjects={AYT_TUM_DERSLER}
        onSubmit={(adi, tarih, dy) => addDeneme("AYT", track, adi, tarih, dy)}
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
              <DenemeKarti key={g.id} g={g} onDelete={deleteDeneme} />
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
