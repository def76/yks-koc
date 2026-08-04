import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { GOREV_TURU_ETIKETI, MANUEL_GOREV_TURLERI, manuelGorevGecerliMi, type ManuelGorevTuru } from "@/utils/programEditor";
import { manuelProgramToplamDakikasi, taslakGununToplamDakikasi, type ManuelTaslakGun } from "@/utils/manuelProgramOlusturucu";
import { estimateTopicDuration } from "@/utils/topicDurations";
import { downloadIcs } from "@/utils/icsExport";
import type { DersKonuSeciciDersi } from "@/constants/tracks";

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

interface ManuelGorevGirdisi {
  label: string;
  dakika: number;
  tur: ManuelGorevTuru;
  section?: "TYT" | "AYT" | null;
  subjectKey?: string | null;
  topic?: string | null;
}

interface ManuelProgramOlusturProps {
  gunler: ManuelTaslakGun[];
  /** Ders/konu seçici için — `useKocProgramiState.planList`, netler doldurulmasa bile HER ZAMAN
   * dolu (TYT_SUBJECTS + track dersleri) — manuel mod adım 1'i (netler) hiç görmez. */
  dersler: DersKonuSeciciDersi[];
  onGorevEkle: (gunIndex: number, girdi: ManuelGorevGirdisi) => void;
  onGorevSil: (gunIndex: number, gorevIndex: number) => void;
  onKaydet: () => void;
  /** DB'ye kaydetme başarısız olursa gösterilecek mesaj — null ise hata yok. */
  programOlusturmaHatasi: string | null;
  onGeri: () => void;
  kaydediliyor: boolean;
  /** FAZ 7.1 — "Program Adı" inputu; ProgramStep.tsx'teki akıllı moddakiyle AYNI state (bkz. useKocProgramiState.programAdi). */
  programAdi: string;
  setProgramAdi: (v: string) => void;
}

/**
 * FAZ 6.3 — "Kendi Programımı Oluştur" ekranı: boş bir haftayı gün gün elle kurma. Tamamen
 * SUNUM + hafif form state (açık form + alanları) — gerçek taslak mutasyonu (`onGorevEkle`/
 * `onGorevSil`) ve kayıt (`onKaydet`) hook'ta. Ders/konu seçimi OPSİYONEL (bkz. FAZ 6.3 kural
 * 2) — sadece serbest başlık yazıp geçilebilir; ProgramStep.tsx'teki "Görev ekle" formuyla
 * AYNI ders/konu seçici mantığı burada da kullanılıyor (kod tekrarı yerine aynı desen).
 */
export function ManuelProgramOlustur({
  gunler,
  dersler,
  onGorevEkle,
  onGorevSil,
  onKaydet,
  programOlusturmaHatasi,
  onGeri,
  kaydediliyor,
  programAdi,
  setProgramAdi,
}: ManuelProgramOlusturProps) {
  const [eklemeAcikGunIndex, setEklemeAcikGunIndex] = useState<number | null>(null);
  const [baslik, setBaslik] = useState("");
  const [sure, setSure] = useState("30");
  const [tur, setTur] = useState<ManuelGorevTuru>("calisma");
  const [dersKey, setDersKey] = useState("");
  const [konu, setKonu] = useState("");

  const secilenDers = dersler.find((d) => d.key === dersKey) ?? null;

  function formuAc(gunIndex: number) {
    setEklemeAcikGunIndex(gunIndex);
    setBaslik("");
    setSure("30");
    setTur("calisma");
    setDersKey("");
    setKonu("");
  }

  function dersSecildi(yeniDersKey: string) {
    setDersKey(yeniDersKey);
    setKonu("");
  }

  function konuSecildi(yeniKonu: string) {
    setKonu(yeniKonu);
    if (!yeniKonu || !secilenDers) return;
    setBaslik(`${secilenDers.label} — ${yeniKonu}`);
    const subjectKey = secilenDers.topics.find((t) => t.topic === yeniKonu)?.subjectKey;
    if (subjectKey) {
      const { toplamSaniye } = estimateTopicDuration(secilenDers.section, subjectKey, yeniKonu);
      setSure(String(Math.max(1, Math.round(toplamSaniye / 60))));
    }
  }

  function gonder(gunIndex: number) {
    const dakika = Number(sure) || 0;
    if (!manuelGorevGecerliMi({ label: baslik, dakika })) return;
    const konuSecili = secilenDers && konu;
    onGorevEkle(gunIndex, {
      label: baslik.trim(),
      dakika,
      tur,
      section: konuSecili ? secilenDers.section : null,
      subjectKey: konuSecili ? secilenDers.topics.find((t) => t.topic === konu)?.subjectKey ?? null : null,
      topic: konuSecili ? konu : null,
    });
    setEklemeAcikGunIndex(null);
  }

  const toplam = manuelProgramToplamDakikasi(gunler);

  return (
    <div>
      <div className="mb-4 text-center print:hidden">
        <div className="font-sora text-[20px] font-bold text-textPrimary">✍️ Kendi Programımı Oluştur</div>
        <div className="mt-1 text-[12.5px] text-textSecondary">Her güne istediğin görevi ekle — başlık, süre ve tür tamamen sana ait.</div>
      </div>

      <div className="mb-3.5 print:hidden">
        <label className="text-[13px] font-medium text-textSecondary">Program Adı (opsiyonel)</label>
        <input
          type="text"
          value={programAdi}
          onChange={(e) => setProgramAdi(e.target.value)}
          placeholder="ör. Yaz Kampı, Mezun Senesi Programı"
          className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 text-[13.5px] text-textPrimary"
        />
      </div>

      <div id="print-alani">
        <div className="mb-3 hidden print:block">
          <div className="text-[18px] font-bold">Haftalık Program</div>
          <div className="text-[11px]">{new Date().toLocaleDateString("tr-TR")}</div>
        </div>

        <div className="print:hidden mb-2.5 flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => downloadIcs(gunler.map((g) => ({ gun: g.gunAdi, gorevler: g.gorevler })))}
            className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
          >
            🗓️ Takvime Ekle (.ics)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-full border-[1.5px] border-borderStrong px-2.5 py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
          >
            🖨️ Yazdır / PDF indir
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {gunler.map((g, gunIndex) => (
          <Card key={g.gunAdi + gunIndex} className="min-w-0 overflow-hidden">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-textPrimary">
                {g.gunAdi}
                {g.haftaSonu && <span className="ml-1 text-[9.5px] font-normal text-textMuted">hafta sonu</span>}
              </span>
              <span className="font-mono text-[11px] text-textMuted">{fmtSure(taslakGununToplamDakikasi(g))}</span>
            </div>

            {g.gorevler.length > 0 ? (
              <ul className="mb-2 space-y-1.5 text-[11.5px] text-textSecondary">
                {g.gorevler.map((gv, gorevIndex) => (
                  <li key={gorevIndex} className="flex items-center justify-between gap-1.5">
                    <span className="min-w-0 flex-1 truncate text-textPrimary">
                      {gv.label} <span className="text-[9.5px] text-textMuted">({GOREV_TURU_ETIKETI[gv.tur]})</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-textMuted">{fmtSure(gv.dakika)}</span>
                    <button
                      type="button"
                      onClick={() => onGorevSil(gunIndex, gorevIndex)}
                      title="Görevi sil"
                      className="print:hidden shrink-0 rounded px-1 text-negative hover:bg-cardRaised"
                    >
                      🗑️
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mb-2 text-[11px] text-textMuted">Bu güne henüz görev eklenmedi.</div>
            )}

            {eklemeAcikGunIndex === gunIndex ? (
              <div className="print:hidden space-y-1.5 rounded-lg border border-borderStrong p-2">
                <select
                  value={dersKey}
                  onChange={(e) => dersSecildi(e.target.value)}
                  className="block w-full min-w-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-[11px] text-textPrimary"
                >
                  <option value="">Ders seç (opsiyonel)</option>
                  {dersler.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.section} · {d.label}
                    </option>
                  ))}
                </select>
                <select
                  value={konu}
                  onChange={(e) => konuSecildi(e.target.value)}
                  disabled={!secilenDers}
                  className="block w-full min-w-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-[11px] text-textPrimary disabled:opacity-40"
                >
                  <option value="">Konu seç</option>
                  {secilenDers?.topics.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Başlık (ör. TYT Matematik — Problemler)"
                  value={baslik}
                  onChange={(e) => setBaslik(e.target.value)}
                  className="block w-full min-w-0 rounded border border-borderStrong bg-cardRaised px-2 py-1 text-[11.5px] text-textPrimary"
                />
                <div className="flex min-w-0 gap-1.5">
                  <input
                    type="number"
                    min={1}
                    step={5}
                    value={sure}
                    onChange={(e) => setSure(e.target.value)}
                    className="w-16 shrink-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-right font-mono text-[11px] text-textPrimary"
                  />
                  <select
                    value={tur}
                    onChange={(e) => setTur(e.target.value as ManuelGorevTuru)}
                    className="min-w-0 flex-1 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-[11px] text-textPrimary"
                  >
                    {MANUEL_GOREV_TURLERI.map((t) => (
                      <option key={t} value={t}>
                        {GOREV_TURU_ETIKETI[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={!manuelGorevGecerliMi({ label: baslik, dakika: Number(sure) || 0 })}
                    onClick={() => gonder(gunIndex)}
                    className="flex-1 rounded-full bg-accent py-1 text-[10.5px] font-semibold text-accentText disabled:opacity-40"
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => setEklemeAcikGunIndex(null)}
                    className="flex-1 rounded-full border border-borderStrong py-1 text-[10.5px] font-semibold text-textSecondary"
                  >
                    Vazgeç
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => formuAc(gunIndex)}
                className="print:hidden w-full rounded-full border-[1.5px] border-dashed border-borderStrong py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised"
              >
                + Görev Ekle
              </button>
            )}
          </Card>
          ))}
        </div>

        <Card className="mb-3.5 mt-3.5 text-center">
          <div className="text-[12px] text-textSecondary">
            Haftalık toplam: <span className="font-mono font-semibold text-textPrimary">{fmtSure(toplam)}</span>
          </div>
        </Card>
      </div>

      <div className="print:hidden flex gap-2.5">
        <Button variant="ghost" onClick={onGeri} disabled={kaydediliyor}>
          Geri
        </Button>
        <Button variant="accent" className="flex-1" onClick={onKaydet} disabled={kaydediliyor}>
          {kaydediliyor ? "Kaydediliyor…" : "Program Kaydet"}
        </Button>
      </div>

      {programOlusturmaHatasi && (
        <div className="print:hidden mt-2.5 rounded-lg border-[1.5px] border-negative bg-cardRaised px-3.5 py-2.5 text-center text-[12.5px] font-medium leading-relaxed text-negative">
          ⚠️ {programOlusturmaHatasi}
        </div>
      )}
    </div>
  );
}
