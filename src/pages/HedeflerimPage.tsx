import { useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { CircularProgress } from "@/components/ui/CircularProgress";
import { useHedefler } from "@/features/hedefler/useHedefler";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useKocProgramiState } from "@/features/koc-programi/useKocProgramiState";
import { ProgramIlerlemesi } from "@/features/hedefler/ProgramIlerlemesi";
import { pickHedefDegisimMesaji } from "@/utils/motivationEngine";
import { TYT_SUBJECTS, TRACKS } from "@/constants/tracks";

const TYT_MAX_NET = 120;
const AYT_MAX_NET = 80;

const SUBJECT_OPTIONS = (() => {
  const map = new Map<string, string>();
  map.set("genel", "Genel");
  TYT_SUBJECTS.forEach((s) => map.set(s.key, s.label));
  Object.values(TRACKS).forEach((t) => t.subjects.forEach((s) => map.set(s.key, s.label)));
  return [...map.entries()];
})();

function Stepper({ value, onChange }: { value: number; onChange: (delta: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => onChange(-1)}
        className="flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-borderStrong text-xs font-bold text-textPrimary"
      >
        −
      </button>
      <span className="w-8 text-center font-mono text-[13px] font-semibold text-textPrimary">{value}</span>
      <button
        type="button"
        onClick={() => onChange(1)}
        className="flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] border-borderStrong text-xs font-bold text-textPrimary"
      >
        +
      </button>
    </div>
  );
}

const HEAT_BLOCKS = 5;

function numOrNull(v: string | undefined): number | null {
  return v === undefined || v === "" ? null : Number(v);
}

/** Hedef nete göre kaç blok yeşil (ulaşıldı), bir blok sarı (yaklaşılan kısım), kalanı kırmızı (geri kalan). */
function heatBarBlocks(net: number | null, target: number | null): string[] {
  if (net === null || target === null || target <= 0) {
    return Array(HEAT_BLOCKS).fill("⬜");
  }
  const scaled = Math.min(HEAT_BLOCKS, Math.max(0, net / target) * HEAT_BLOCKS);
  const filled = Math.floor(scaled + 1e-9);
  const hasPartial = filled < HEAT_BLOCKS && scaled - filled > 0.05;
  return Array.from({ length: HEAT_BLOCKS }, (_, i) => (i < filled ? "🟩" : i === filled && hasPartial ? "🟨" : "🟥"));
}

function HeatRow({ label, net, target }: { label: string; net: number | null; target: number | null }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2 last:border-b-0">
      <div className="text-[13px] font-medium text-textPrimary">{label}</div>
      <div className="flex items-center gap-2">
        <span className="text-sm leading-none">{heatBarBlocks(net, target).join("")}</span>
        <span className="w-16 text-right font-mono text-[11px] text-textMuted">
          {net !== null && target !== null ? `${net.toFixed(1)}/${target.toFixed(1)}` : "—"}
        </span>
      </div>
    </div>
  );
}

interface NetHedefSatiriProps {
  label: string;
  hedef: number;
  suAn: number;
  editable: boolean;
  onHedefChange: (delta: number) => void;
  onSuAnChange: (delta: number) => void;
}

function NetHedefSatiri({ label, hedef, suAn, editable, onHedefChange, onSuAnChange }: NetHedefSatiriProps) {
  if (!editable) {
    return (
      <div className="flex items-center justify-between border-b border-border py-2.5 last:border-b-0">
        <div className="text-[13px] font-semibold text-textPrimary">{label}</div>
        <div className="font-mono text-[13px] text-textSecondary">
          {suAn.toFixed(2)} / {hedef.toFixed(2)} net
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-border py-2.5 last:border-b-0">
      <div className="mb-1.5 text-[13px] font-semibold text-textPrimary">{label}</div>
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] text-textSecondary">Şu an</span>
        <Stepper value={suAn} onChange={onSuAnChange} />
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span className="text-[11.5px] text-textSecondary">Hedef</span>
        <Stepper value={hedef} onChange={onHedefChange} />
      </div>
    </div>
  );
}

export default function HedeflerimPage() {
  const { loaded, dailyProgress, weeklyProgress, streak, addSession, setGoal, dailyTargets, weeklyTargets, isLoggedIn } = useHedefler();
  const { profile, updateSetting } = useProfileSettings();
  const { tytNet, aytNet, tyt, ayt, tytTarget, aytTarget, aytSubjects, track, dbProgram } = useKocProgramiState();
  const netAktarimiAktif = isLoggedIn ? (profile?.net_aktarimi_aktif ?? true) : true;
  const [subjectKey, setSubjectKey] = useState("genel");
  const [dakika, setDakika] = useState("");
  const [soru, setSoru] = useState("");
  const [hedefMesaj, setHedefMesaj] = useState<string | null>(null);
  const [localTytHedef, setLocalTytHedef] = useState(0);
  const [localAytHedef, setLocalAytHedef] = useState(0);
  const [localTytSimdi, setLocalTytSimdi] = useState(0);
  const [localAytSimdi, setLocalAytSimdi] = useState(0);

  const tytHedefNet = isLoggedIn ? (profile?.tyt_hedef_net ?? 0) : localTytHedef;
  const aytHedefNet = isLoggedIn ? (profile?.ayt_hedef_net ?? 0) : localAytHedef;
  const tytSimdiNet = netAktarimiAktif ? tytNet : isLoggedIn ? (profile?.tyt_simdi_net ?? 0) : localTytSimdi;
  const aytSimdiNet = netAktarimiAktif ? aytNet : isLoggedIn ? (profile?.ayt_simdi_net ?? 0) : localAytSimdi;

  const tytHeatRows = TYT_SUBJECTS.map((s) => ({ label: s.label, net: numOrNull(tyt[s.key]), target: numOrNull(tytTarget[s.key]) }));
  const aytHeatRows = aytSubjects.map((s) => ({ label: s.label, net: numOrNull(ayt[s.key]), target: numOrNull(aytTarget[s.key]) }));
  const isiHaritasiVarMi = [...tytHeatRows, ...aytHeatRows].some((r) => r.net !== null && r.target !== null);

  function handleAdd() {
    const dk = Number(dakika) || 0;
    const sr = Number(soru) || 0;
    if (dk <= 0 && sr <= 0) return;
    addSession(subjectKey, dk, sr);
    setDakika("");
    setSoru("");
  }

  function adjustHedef(field: "tyt_hedef_net" | "ayt_hedef_net", current: number, delta: number) {
    const max = field === "tyt_hedef_net" ? TYT_MAX_NET : AYT_MAX_NET;
    const next = Math.min(max, Math.max(0, current + delta));
    if (isLoggedIn) updateSetting({ [field]: next });
    else if (field === "tyt_hedef_net") setLocalTytHedef(next);
    else setLocalAytHedef(next);
    setHedefMesaj(pickHedefDegisimMesaji(delta > 0 ? "arttir" : "azalt"));
  }

  function adjustSimdi(field: "tyt_simdi_net" | "ayt_simdi_net", current: number, delta: number) {
    const max = field === "tyt_simdi_net" ? TYT_MAX_NET : AYT_MAX_NET;
    const next = Math.min(max, Math.max(0, current + delta));
    if (isLoggedIn) updateSetting({ [field]: next });
    else if (field === "tyt_simdi_net") setLocalTytSimdi(next);
    else setLocalAytSimdi(next);
  }

  if (!loaded) {
    return <Card className="text-center text-[13px] text-textMuted">Yükleniyor…</Card>;
  }

  return (
    <div>
      {!isLoggedIn && (
        <Card className="mb-3.5 text-xs leading-relaxed text-textSecondary">
          Hedef belirleme ve günlük kayıt girişsiz de çalışır, ama haftalık toplamların günler arasında kalıcı olması için giriş yapman
          gerekir.
        </Card>
      )}

      <ProgramIlerlemesi dbProgram={dbProgram} />

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">TYT / AYT Net Hedefi</div>
        <div className="mb-2.5 text-[11.5px] leading-relaxed text-textSecondary">
          {netAktarimiAktif ? (
            <>
              Şu an ve hedef netlerin{" "}
              <Link to="/koc-programi" className="font-semibold text-accent">
                Koç Programı
              </Link>
              'ndaki verilerden aktarılıyor. Bunun yerine burada bağımsız bir hedef belirlemek istersen Koç Programı'nda "aktarım" kutusunu
              kapat.
            </>
          ) : (
            "Şu anki netini ve hedefini buradan bağımsız olarak ayarla — Koç Programı'ndaki netlerden etkilenmez."
          )}
        </div>
        <NetHedefSatiri
          label="TYT"
          hedef={tytHedefNet}
          suAn={tytSimdiNet}
          editable={!netAktarimiAktif}
          onHedefChange={(delta) => adjustHedef("tyt_hedef_net", tytHedefNet, delta)}
          onSuAnChange={(delta) => adjustSimdi("tyt_simdi_net", tytSimdiNet, delta)}
        />
        <NetHedefSatiri
          label="AYT"
          hedef={aytHedefNet}
          suAn={aytSimdiNet}
          editable={!netAktarimiAktif}
          onHedefChange={(delta) => adjustHedef("ayt_hedef_net", aytHedefNet, delta)}
          onSuAnChange={(delta) => adjustSimdi("ayt_simdi_net", aytSimdiNet, delta)}
        />
        {hedefMesaj && !netAktarimiAktif && <div className="mt-2.5 text-[12px] leading-relaxed text-accent">{hedefMesaj}</div>}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-1 text-[13px] font-semibold text-textPrimary">📊 Konu Isı Haritası</div>
        <div className="mb-2.5 text-[11.5px] leading-relaxed text-textSecondary">
          Hangi dersin hedef netin gerisinde kaldığı renklerden hemen belli olsun — 🟩 hedefe ulaşıldı, 🟨 yaklaşıldı, 🟥 geride.
        </div>
        {isiHaritasiVarMi ? (
          <>
            <div className="mb-1 mt-2 text-[11.5px] font-semibold uppercase tracking-wide text-textMuted">TYT</div>
            {tytHeatRows.map((r) => (
              <HeatRow key={r.label} {...r} />
            ))}
            <div className="mb-1 mt-3 text-[11.5px] font-semibold uppercase tracking-wide text-textMuted">AYT — {TRACKS[track].label}</div>
            {aytHeatRows.map((r) => (
              <HeatRow key={r.label} {...r} />
            ))}
          </>
        ) : (
          <div className="text-[12.5px] text-textMuted">
            Isı haritası için{" "}
            <Link to="/koc-programi" className="font-semibold text-accent">
              Koç Programı
            </Link>
            'nda ders bazında net ve hedef net gir.
          </div>
        )}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">Bugün</div>
        <div className="flex justify-center gap-8">
          <CircularProgress
            pct={dailyProgress.sureDk.pct}
            label="Süre"
            sublabel={`${dailyProgress.sureDk.gerceklesen}/${dailyProgress.sureDk.hedef} dk`}
          />
          <CircularProgress pct={dailyProgress.soru.pct} label="Soru" sublabel={`${dailyProgress.soru.gerceklesen}/${dailyProgress.soru.hedef}`} />
        </div>
        {streak > 0 && (
          <div className="mt-4 text-center text-[12.5px] text-textSecondary">
            🔥 <span className="font-semibold text-textPrimary">{streak} gündür</span> seriyi sürdürüyorsun
          </div>
        )}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">Bu hafta</div>
        {[
          { label: "Süre (dk)", p: weeklyProgress.sureDk },
          { label: "Soru", p: weeklyProgress.soru },
        ].map(({ label, p }) => (
          <div key={label} className="mb-3 last:mb-0">
            <div className="mb-1 flex justify-between text-[12.5px]">
              <span className="text-textSecondary">{label}</span>
              <span className="font-mono text-textPrimary">
                {p.gerceklesen}/{p.hedef}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded bg-border">
              <div className="h-full rounded bg-accent" style={{ width: `${Math.min(100, p.pct)}%` }} />
            </div>
          </div>
        ))}
      </Card>

      <Card className="mb-3.5">
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">Oturum ekle</div>
        <label className="text-xs font-medium text-textSecondary">Ders</label>
        <select
          value={subjectKey}
          onChange={(e) => setSubjectKey(e.target.value)}
          className="mt-1.5 mb-3 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-sm text-textPrimary"
        >
          {SUBJECT_OPTIONS.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <div className="flex gap-3">
          <TextField label="Dakika" value={dakika} onChange={setDakika} width={100} />
          <TextField label="Soru sayısı" value={soru} onChange={setSoru} width={100} />
        </div>
        <Button variant="solid" className="mt-4 w-full" onClick={handleAdd}>
          Ekle
        </Button>
      </Card>

      <Card>
        <div className="mb-3 text-[13px] font-semibold text-textPrimary">Hedeflerimi düzenle</div>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Günlük süre (dk)"
            value={dailyTargets.sure_dakika}
            onChange={(v) => setGoal("daily", "sure_dakika", Number(v) || 0)}
            width={110}
          />
          <TextField
            label="Günlük soru"
            value={dailyTargets.soru_sayisi}
            onChange={(v) => setGoal("daily", "soru_sayisi", Number(v) || 0)}
            width={110}
          />
          <TextField
            label="Haftalık süre (dk)"
            value={weeklyTargets.sure_dakika}
            onChange={(v) => setGoal("weekly", "sure_dakika", Number(v) || 0)}
            width={110}
          />
          <TextField
            label="Haftalık soru"
            value={weeklyTargets.soru_sayisi}
            onChange={(v) => setGoal("weekly", "soru_sayisi", Number(v) || 0)}
            width={110}
          />
        </div>
      </Card>
    </div>
  );
}
