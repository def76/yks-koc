import { useEffect, useRef, useState } from "react";
import { TRACKS } from "@/constants/tracks";
import { programGunGruplariUret, programAdiUret } from "@/utils/programGecmisiYardimci";
import { programPdfIndir } from "@/utils/programPdfExport";
import type { ProgramAgaci } from "@/services/studyProgramService";

const NOT_DEBOUNCE_MS = 500;

interface ProgramDetayModalProps {
  agac: ProgramAgaci;
  onKapat: () => void;
  /** FAZ 7.2 — 500ms debounce sonrası çağrılır (bkz. aşağıdaki `useEffect`). */
  onNotlarKaydet: (notes: string) => void;
}

function fmtTarih(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });
}

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

/**
 * FAZ 6.2.1 — Program Geçmişi kartındaki "Detayları Gör"in açtığı modal. Yeni bir Supabase
 * sorgusu YAPMAZ — sadece `agac.days`/`agac.tasks` (zaten `useProgramGecmisi.getAllPrograms`
 * ile belleğe çekilmiş) üzerinde `programGunGruplariUret` ile gruplar. PDF/yazdır da AYNI
 * gruplanmış veriyi okur.
 */
export function ProgramDetayModal({ agac, onKapat, onNotlarKaydet }: ProgramDetayModalProps) {
  const { program, days, tasks } = agac;
  const gunGruplari = programGunGruplariUret(days, tasks);
  const [acikGunId, setAcikGunId] = useState<string | null>(gunGruplari[0]?.dayId ?? null);
  const haftalikDenemeSayisi = days.filter((d) => d.gun_turu === "deneme").length;
  const programAdi = programAdiUret(program.track, program.name);

  // FAZ 7.2 — textarea kendi local state'ini tutar (her tuş vuruşunda parent'a yazmıyoruz),
  // sadece program DEĞİŞTİĞİNDE (id farklıysa) DB'deki değere sıfırlanır — `onNotlarKaydet`
  // sonrası `useProgramGecmisi.yeniden()` `agac`'ı tazeleyip aynı `notes` ile geri getirdiğinde
  // kullanıcının o an yazdığı metnin üzerine binmemesi için.
  const [notlar, setNotlar] = useState(program.notes ?? "");
  const gosterilenProgramId = useRef(program.id);
  const ilkYuklemeMi = useRef(true);
  if (gosterilenProgramId.current !== program.id) {
    gosterilenProgramId.current = program.id;
    ilkYuklemeMi.current = true;
    setNotlar(program.notes ?? "");
  }

  useEffect(() => {
    if (ilkYuklemeMi.current) {
      ilkYuklemeMi.current = false;
      return;
    }
    const zamanlayici = setTimeout(() => onNotlarKaydet(notlar), NOT_DEBOUNCE_MS);
    return () => clearTimeout(zamanlayici);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notlar]);

  function pdfIndir() {
    programPdfIndir(
      {
        programAdi,
        olusturulmaTarihi: program.created_at,
        sinavTarihi: program.exam_date,
        gunlukSaat: program.daily_hours,
        haftalikDenemeSayisi,
        durum: program.durum === "aktif" ? "Aktif" : "Arşiv",
      },
      gunGruplari,
      `${programAdi.replace(/\s+/g, "-")}.pdf`
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-0 sm:p-6 print:static print:bg-transparent print:p-0" onClick={onKapat}>
      <div
        className="flex h-full w-full flex-col overflow-hidden bg-card sm:h-auto sm:max-h-[85vh] sm:w-full sm:max-w-[640px] sm:rounded-card sm:border sm:border-borderStrong print:h-auto print:max-h-none print:w-auto print:border-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3.5 print:hidden">
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-textPrimary">{programAdi}</div>
            <div className="text-[11px] text-textMuted">{TRACKS[program.track].label}</div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={pdfIndir}
              className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
            >
              📄 PDF İndir
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
            >
              🖨️ Yazdır
            </button>
            <button
              type="button"
              onClick={onKapat}
              className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
            >
              ✕
            </button>
          </div>
        </div>

        <div id="print-alani" className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5 print:overflow-visible">
          <div className="mb-3 hidden print:block">
            <div className="text-[18px] font-bold">{programAdi}</div>
            <div className="mt-1 text-[11px] leading-relaxed">
              Oluşturulma: {fmtTarih(program.created_at)} · Sınav: {fmtTarih(program.exam_date)} · Günlük: {program.daily_hours} saat · Haftalık
              deneme: {haftalikDenemeSayisi} · Durum: {program.durum === "aktif" ? "Aktif" : "Arşiv"}
            </div>
          </div>

          <div className="mb-3.5 print:hidden">
            <label className="text-[12px] font-semibold text-textPrimary">📝 Program Notları</label>
            <textarea
              value={notlar}
              onChange={(e) => setNotlar(e.target.value)}
              placeholder="Bu programla ilgili kendine not bırak…"
              rows={3}
              className="mt-1.5 block w-full resize-y rounded-lg border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 text-[12.5px] text-textPrimary"
            />
          </div>

          <div className="space-y-2">
            {gunGruplari.map((gun) => {
              const acik = acikGunId === gun.dayId;
              return (
                <div key={gun.dayId} className="rounded-lg border border-border print:border-0 print:break-inside-avoid">
                  <button
                    type="button"
                    onClick={() => setAcikGunId(acik ? null : gun.dayId)}
                    className="flex w-full items-center justify-between px-3 py-2.5 text-left print:hidden"
                  >
                    <span className="text-[13px] font-semibold text-textPrimary">
                      {gun.gun}
                      {gun.haftaSonu && <span className="ml-1 text-[9.5px] font-normal text-textMuted">hafta sonu</span>}
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] text-textMuted">
                      {fmtSure(gun.toplamDakika)} <span className="text-[9px]">{acik ? "▲" : "▼"}</span>
                    </span>
                  </button>
                  <div className="hidden px-3 py-1.5 text-[13px] font-semibold text-textPrimary print:block">{gun.gun}</div>

                  <div className={`px-3 pb-3 print:block print:px-0 print:pb-2 ${acik ? "" : "hidden print:block"}`}>
                    {gun.gorevler.length === 0 ? (
                      <div className="text-[11.5px] text-textMuted">Bu güne görev eklenmedi.</div>
                    ) : (
                      <ul className="space-y-1.5 text-[11.5px] text-textSecondary">
                        {gun.gorevler.map((gv) => (
                          <li key={gv.id} className="flex items-center justify-between gap-2">
                            <span className="min-w-0 flex-1 truncate text-textPrimary">
                              {gv.label}
                              {gv.topic && <span className="text-textMuted"> — {gv.topic}</span>}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-textMuted">{fmtSure(gv.dakika)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-2 border-t border-border pt-1.5 text-right font-mono text-[10.5px] font-semibold text-textPrimary">
                      Toplam: {fmtSure(gun.toplamDakika)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
