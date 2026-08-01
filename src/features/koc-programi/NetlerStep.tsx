import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { CalculateButton } from "@/components/ui/CalculateButton";
import { NetInputRow } from "@/components/ui/NetInputRow";
import { HedefBolumSecici, type HedefBolumSecimi } from "@/features/koc-programi/HedefBolumSecici";
import { TRACKS, TYT_SUBJECTS } from "@/constants/tracks";
import type { TrackKey, NetEntrySubject, NetMap } from "@/types/track";

interface NetlerStepProps {
  track: TrackKey;
  setTrack: (t: TrackKey) => void;
  aytSubjects: NetEntrySubject[];
  tyt: NetMap;
  setTyt: (updater: (p: NetMap) => NetMap) => void;
  ayt: NetMap;
  setAyt: (updater: (p: NetMap) => NetMap) => void;
  tytTarget: NetMap;
  setTytTarget: (updater: (p: NetMap) => NetMap) => void;
  aytTarget: NetMap;
  setAytTarget: (updater: (p: NetMap) => NetMap) => void;
  allFilled: boolean;
  netAktarimiAktif: boolean;
  setNetAktarimiAktif: (v: boolean) => void;
  onResetNetler: () => void;
  onNext: () => void;
  tytNet: number;
  tytTotal: number;
  aytNet: number;
  aytTotal: number;
  hedefBolum: { universite: string; program: string; basariSirasi: number } | null;
  hedefUyari: string | null;
  onSelectHedefBolum: (secim: HedefBolumSecimi) => void;
}

function fmt(n: number) {
  return Number(n.toFixed(2)).toString();
}

export function NetlerStep({
  track,
  setTrack,
  aytSubjects,
  tyt,
  setTyt,
  ayt,
  setAyt,
  tytTarget,
  setTytTarget,
  aytTarget,
  setAytTarget,
  allFilled,
  netAktarimiAktif,
  setNetAktarimiAktif,
  onResetNetler,
  onNext,
  tytNet,
  tytTotal,
  aytNet,
  aytTotal,
  hedefBolum,
  hedefUyari,
  onSelectHedefBolum,
}: NetlerStepProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <Card className="relative">
      <button
        type="button"
        onClick={() => setConfirmingReset(true)}
        title="Kayıtlı netleri sil"
        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-negative text-xs font-bold text-white shadow"
      >
        ✕
      </button>

      {confirmingReset && (
        <div className="mb-3.5 rounded-lg border border-negative p-3">
          <div className="mb-2.5 text-[12.5px] text-textPrimary">
            Kayıtlı şu anki net ve hedef netlerini silmek istediğine emin misin? Bu işlem geri alınamaz.
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="flex-1 rounded-full border-[1.5px] border-borderStrong px-3 py-1.5 text-xs font-semibold text-textPrimary"
            >
              Hayır
            </button>
            <button
              type="button"
              onClick={() => {
                onResetNetler();
                setConfirmingReset(false);
              }}
              style={{ backgroundColor: "var(--color-negative)" }}
              className="flex-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white"
            >
              Evet
            </button>
          </div>
        </div>
      )}

      <HedefBolumSecici track={track} onSelect={onSelectHedefBolum} secili={hedefBolum} uyari={hedefUyari} />

      <div className="mb-3.5">
        <label className="text-[13px] font-medium text-textSecondary">AYT alanın</label>
        <select
          value={track}
          onChange={(e) => setTrack(e.target.value as TrackKey)}
          className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2.5 text-sm text-textPrimary"
        >
          {Object.entries(TRACKS).map(([key, t]) => (
            <option key={key} value={key}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <label className="mb-1.5 flex cursor-pointer items-center gap-2 text-[12.5px] text-textSecondary">
        <input type="checkbox" checked={netAktarimiAktif} onChange={(e) => setNetAktarimiAktif(e.target.checked)} />
        Hedef net ve şu anki netlerim Hedeflerim/Dashboard'a buradaki verilerden aktarılsın mı?
      </label>

      <div className="mb-1 mt-4 text-[13px] font-semibold text-textPrimary">TYT</div>
      {TYT_SUBJECTS.map((s) => (
        <NetInputRow
          key={s.key}
          label={s.label}
          total={s.total}
          value={tyt[s.key] ?? ""}
          onChange={(v) => setTyt((p) => ({ ...p, [s.key]: String(v) }))}
          targetValue={tytTarget[s.key] ?? ""}
          onTargetChange={(v) => setTytTarget((p) => ({ ...p, [s.key]: String(v) }))}
          showTarget
        />
      ))}

      <div className="mb-1 mt-4 text-[13px] font-semibold text-textPrimary">AYT — {TRACKS[track].label}</div>
      {aytSubjects.map((s) => (
        <NetInputRow
          key={s.key}
          label={s.label}
          total={s.total}
          value={ayt[s.key] ?? ""}
          onChange={(v) => setAyt((p) => ({ ...p, [s.key]: String(v) }))}
          targetValue={aytTarget[s.key] ?? ""}
          onTargetChange={(v) => setAytTarget((p) => ({ ...p, [s.key]: String(v) }))}
          showTarget
        />
      ))}

      <div className="mt-4 flex justify-center gap-6 border-t border-border pt-3.5 font-mono text-[13px] font-semibold text-textPrimary">
        <div>
          TYT: {fmt(tytNet)}/{tytTotal}
        </div>
        <div>
          AYT: {fmt(aytNet)}/{aytTotal}
        </div>
      </div>

      <div className="mb-1.5 mt-4 text-center text-[11px] text-textMuted">2026 ÖSYM verilerine göre hesaplanır.</div>
      <CalculateButton label="Sıralama tahminini gör" disabled={!allFilled} onDone={onNext} className="w-full" />
    </Card>
  );
}
