import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { TRACKS, type DersKonuSeciciDersi } from "@/constants/tracks";
import type { HaftalikGorev } from "@/utils/weeklyProgram";
import type { HaftalikGunKimlikli } from "@/utils/programPersistence";
import { downloadIcs } from "@/utils/icsExport";
import type { DersDurumu } from "@/utils/dersKilidi";
import { GOREV_TURU_ETIKETI, MANUEL_GOREV_TURLERI, gorevTasinabilirMi, gunButceUyarisi, manuelGorevGecerliMi, type ManuelGorevTuru } from "@/utils/programEditor";
import { estimateTopicDuration } from "@/utils/topicDurations";
import type { TopicRef, TrackKey } from "@/types/track";
import type { TopicStatusDb } from "@/supabase/types";
import type { KonuOzeti } from "@/utils/programOzeti";
import { SURE_SABITLERI } from "@/constants/sureConfig";

interface PlanItem {
  key: string;
  section: "TYT" | "AYT";
  label: string;
  daysAllocated: number;
  topics: TopicRef[];
  remainingTopics: TopicRef[];
  yanlisTopics: TopicRef[];
  doneCount: number;
  doneRatio: number;
  remainingSeconds: number;
  durum: DersDurumu;
  bitisGunu: number;
}

interface ProgramStepProps {
  isim: string;
  track: TrackKey;
  dailyHours: number;
  setDailyHours: (v: number) => void;
  /** FAZ 7.1 — "Program Adı" inputu; boş bırakılırsa `handleProgramOlustur` `name: null` yollar (otomatik isim). */
  programAdi: string;
  setProgramAdi: (v: string) => void;
  examDateStr: string;
  examDateGecmiste: boolean;
  programGenerated: boolean;
  setProgramGenerated: (v: boolean) => void;
  /** FAZ 4.2: useKocProgramiState.ts'te TEK yerde hesaplanır (DB'den yüklenmiş bir aktif
   * program varsa onu, yoksa canlı hesaplananı taşır) — burada tekrar üretilmez. FAZ 4.3:
   * her görev artık taskId/durum da taşıyor (DB'den gelmiyorsa ikisi de null). */
  haftalikProgram: HaftalikGunKimlikli[];
  /** "Program oluştur" butonunun asıl handler'ı — ekranda gösterme + (giriş yapılmışsa) DB'ye kaydetme. */
  onProgramOlustur: () => void;
  /** DB'ye kaydetme başarısız olursa gösterilecek mesaj — null ise hata yok (bkz. useKocProgramiState.handleProgramOlustur). */
  programOlusturmaHatasi: string | null;
  /** FAZ 4.3 — bir görev checkbox'ı değiştiğinde çağrılır (taskId null ise checkbox zaten disabled). */
  onGorevDurumDegistir: (taskId: string) => void;
  /** FAZ 4.4 — "Bugünü Bitirdim"/"Bugünü Yapamadım" butonlarının handler'ları; ikisi de
   * DB'de bugüne karşılık gelen bir gün yoksa (ör. program hiç kaydedilmemiş) no-op'tur. */
  onBugunuBitirdim: () => void;
  onBugunuYapamadim: () => void;
  /** İşlem sürerken iki buton da kilitlenir (çift tıklama/yarış durumunu önler). */
  gunAksiyonuSurüyor: boolean;
  /** FAZ 6.1 — manuel görev düzenleme (taşı/sil/ekle/süre). Tamamı `taskId`/`dayId` `null`
   * olduğunda (canlı, henüz kaydedilmemiş program) no-op — ilgili kontroller disabled olur. */
  onGorevTasi: (taskId: string, hedefDayId: string) => void;
  onGorevSil: (taskId: string) => void;
  onGorevEkle: (
    dayId: string,
    girdi: { label: string; dakika: number; tur: ManuelGorevTuru; section?: "TYT" | "AYT" | null; subjectKey?: string | null; topic?: string | null }
  ) => void;
  onGorevSuresiDuzenle: (taskId: string, yeniDakika: number) => void;
  gorevAksiyonuSurüyor: boolean;
  plan: PlanItem[];
  /** FAZ 7.0 — `plan`'dan (topics/remainingTopics/doneCount) türetilmiş, salt toplama
   * dayalı özet — "Program Oluştur"tan önce boş-program kontrolü, sonra bilgi kartı için. */
  konuOzeti: KonuOzeti;
  /** true ise seçilen derslerde tamamlanacak yeni konu kalmamış demektir — buton yerine
   * tebrik mesajı gösterilir, `onProgramOlustur` HİÇ çağrılmaz (boş program oluşmasın). */
  uygunKonuKalmadiMi: boolean;
  /** FAZ: "Görev ekle" formundaki Ders/Konu seçicisi — `plan`'dan BAĞIMSIZ, Matematik/Geometri
   * burada ayrı ders olarak görünür (bkz. constants/tracks.ts `dersKonuSeciciDersleriUret`). */
  dersKonuSecicileri: DersKonuSeciciDersi[];
  priorityKeys: Set<string>;
  weeklyDenemeSayisi: number;
  weeklyDenemeSayisiHesaplanan: number;
  denemeGerekce: string;
  onReduceDeneme: () => void;
  siraliUyari: string | null;
  konuOrani: number;
  okulaGidiyor: boolean;
  setOkulaGidiyor: (v: boolean) => void;
  isYanlis: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => boolean;
  toggleYanlis: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => void;
  yanlisGorevleri: HaftalikGorev[];
  getStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => TopicStatusDb;
  cycleStatus: (examSection: "TYT" | "AYT", subjectKey: string, topic: string) => void;
  hasTargets: boolean;
  onBack: () => void;
  onRestart: () => void;
  /** Aktif (DB'ye kaydedilmiş) programı kalıcı olarak siler — canlı/kaydedilmemiş programda no-op. */
  onProgramSil: () => void;
  programSiliniyor: boolean;
}

const GUN_ROZET: Record<string, string> = { deneme: "DENEME", tekrar: "TEKRAR" };

function fmtSure(dakika: number) {
  const saat = Math.floor(dakika / 60);
  const dk = Math.round(dakika % 60);
  if (saat === 0) return `${dk} dk`;
  return `${saat}s ${String(dk).padStart(2, "0")}dk`;
}

export function ProgramStep({
  isim,
  track,
  dailyHours,
  setDailyHours,
  programAdi,
  setProgramAdi,
  examDateStr,
  examDateGecmiste,
  programGenerated,
  setProgramGenerated,
  haftalikProgram,
  onProgramOlustur,
  programOlusturmaHatasi,
  onGorevDurumDegistir,
  onBugunuBitirdim,
  onBugunuYapamadim,
  gunAksiyonuSurüyor,
  onGorevTasi,
  onGorevSil,
  onGorevEkle,
  onGorevSuresiDuzenle,
  gorevAksiyonuSurüyor,
  plan,
  konuOzeti,
  uygunKonuKalmadiMi,
  dersKonuSecicileri,
  priorityKeys,
  weeklyDenemeSayisi,
  weeklyDenemeSayisiHesaplanan,
  denemeGerekce,
  onReduceDeneme,
  siraliUyari,
  konuOrani,
  okulaGidiyor,
  setOkulaGidiyor,
  isYanlis,
  toggleYanlis,
  yanlisGorevleri,
  getStatus,
  cycleStatus,
  hasTargets,
  onBack,
  onRestart,
  onProgramSil,
  programSiliniyor,
}: ProgramStepProps) {
  // FAZ 6.1 — "Görev ekle" mini formunun açık olduğu gün + form alanları (sadece UI state,
  // hesaplama yok — gerçek ekleme `onGorevEkle`/hook'ta). Ders/konu seçimi TAMAMEN OPSİYONEL:
  // kullanıcı isterse sadece "Başlık" yazıp geçebilir (o zaman section/subjectKey/topic null
  // kalır), isterse aşağıdaki "Ders"/"Konu" seçicilerinden birini seçip görevi weeklyProgram.ts'in
  // kendi kullandığı `plan` (bu bileşene zaten prop olarak geliyor, YENİ bir veri kaynağı DEĞİL)
  // üzerinden gerçek bir konuya bağlayabilir.
  const [eklemeAcikGunId, setEklemeAcikGunId] = useState<string | null>(null);
  const [yeniGorevBaslik, setYeniGorevBaslik] = useState("");
  const [yeniGorevSure, setYeniGorevSure] = useState("30");
  const [yeniGorevTur, setYeniGorevTur] = useState<ManuelGorevTuru>("calisma");
  const [yeniGorevDersKey, setYeniGorevDersKey] = useState("");
  const [yeniGorevKonu, setYeniGorevKonu] = useState("");

  const secilenDers = dersKonuSecicileri.find((s) => s.key === yeniGorevDersKey) ?? null;

  function gorevEklemeyiAc(dayId: string) {
    setEklemeAcikGunId(dayId);
    setYeniGorevBaslik("");
    setYeniGorevSure("30");
    setYeniGorevTur("calisma");
    setYeniGorevDersKey("");
    setYeniGorevKonu("");
  }

  function dersSecildi(dersKey: string) {
    setYeniGorevDersKey(dersKey);
    setYeniGorevKonu("");
  }

  function konuSecildi(konu: string) {
    setYeniGorevKonu(konu);
    if (!konu || !secilenDers) return;
    setYeniGorevBaslik(`${secilenDers.label} — ${konu}`);
    const subjectKey = secilenDers.topics.find((t) => t.topic === konu)?.subjectKey;
    if (subjectKey) {
      // Konunun gerçek tahmini TOPLAM süresi (bkz. utils/topicDurations.ts, konu bitirme
      // planında KULLANILAN aynı fonksiyon — burada tekrar hesaplanmıyor).
      const { toplamSaniye } = estimateTopicDuration(secilenDers.section, subjectKey, konu);
      // Bu konu için haftanın diğer günlerinde ZATEN eklenmiş manuel görevlerin dakikası
      // düşülür — aynı konuyu birden fazla güne bölerek eklerken her seferinde TOPLAM
      // süre değil, KALAN süre önerilir (haftalikProgram zaten elde olan prop, yeni bir
      // hesap/sorgu yok).
      const oncedenEklenenDakika = haftalikProgram
        .flatMap((g) => g.gorevler)
        .filter((gv) => gv.subjectKey === subjectKey && gv.topic === konu)
        .reduce((sum, gv) => sum + gv.dakika, 0);
      const kalanDakika = Math.round(toplamSaniye / 60) - oncedenEklenenDakika;
      setYeniGorevSure(String(Math.max(1, kalanDakika)));
    }
  }

  function gorevEkleGonder(dayId: string) {
    const dakika = Number(yeniGorevSure) || 0;
    if (!manuelGorevGecerliMi({ label: yeniGorevBaslik, dakika })) return;
    const konuSecili = secilenDers && yeniGorevKonu;
    onGorevEkle(dayId, {
      label: yeniGorevBaslik.trim(),
      dakika,
      tur: yeniGorevTur,
      section: konuSecili ? secilenDers.section : null,
      subjectKey: konuSecili ? secilenDers.topics.find((t) => t.topic === yeniGorevKonu)?.subjectKey ?? null : null,
      topic: konuSecili ? yeniGorevKonu : null,
    });
    setEklemeAcikGunId(null);
  }

  return (
    <div>
      <Card className="mb-3.5">
        <label className="text-[13px] font-medium text-textSecondary">Program Adı (opsiyonel)</label>
        <input
          type="text"
          value={programAdi}
          onChange={(e) => setProgramAdi(e.target.value)}
          placeholder="ör. TYT Kampı, 2027 YKS"
          disabled={programGenerated}
          className="mt-1.5 block w-full rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 text-[13.5px] text-textPrimary disabled:opacity-60"
        />
        <div className="mt-1 text-[11px] text-textMuted">Boş bırakırsan otomatik bir isim (ör. "{TRACKS[track].label} Programı") verilir.</div>

        <label className="mt-3.5 block text-[13px] font-medium text-textSecondary">Günde kaç saat çalışabilirsin?</label>
        <input
          type="number"
          min="1"
          max="14"
          value={dailyHours}
          onChange={(e) => setDailyHours(Math.max(1, Math.min(14, Number(e.target.value) || 1)))}
          className="mt-1.5 block w-[100px] rounded-input border-[1.5px] border-borderStrong bg-cardRaised px-2.5 py-2 font-mono text-[15px] text-textPrimary"
        />

        <label className="mt-3.5 block text-[13px] font-medium text-textSecondary">Sınava ne kadar kaldı?</label>
        {examDateGecmiste ? (
          <div className="mt-1.5 text-[13px] leading-relaxed text-negative">
            Bu tarih geçmişte kalmış — program 1 günlük süreye göre hesaplanıyor.
          </div>
        ) : (
          <div className="mt-1.5 font-sora text-[19px] font-bold text-accent">
            {Math.ceil((new Date(`${examDateStr}T00:00:00`).getTime() - Date.now()) / (24 * 60 * 60 * 1000))} gün kaldı
          </div>
        )}

        <label className="mt-3.5 flex cursor-pointer items-center gap-2 text-[12.5px] text-textSecondary">
          <input type="checkbox" checked={okulaGidiyor} onChange={(e) => setOkulaGidiyor(e.target.checked)} />
          Okula/derse gidiyor musun?
        </label>
        {okulaGidiyor && (
          <div className="mt-1.5 text-[11px] leading-relaxed text-textMuted">
            Hafta içi bütçen günde {(dailyHours * SURE_SABITLERI.haftaIciKatsayisi).toFixed(1)} saate düşer, hafta sonu{" "}
            {(dailyHours * SURE_SABITLERI.haftaSonuKatsayisi).toFixed(1)} saate çıkar — haftalık toplam süre değişmez, sadece dağılım
            değişir; tam süreli denemeler sadece hafta sonuna yerleştirilir.
          </div>
        )}

        {uygunKonuKalmadiMi ? (
          <div className="mt-4 rounded-lg border-[1.5px] border-positive bg-cardRaised px-3.5 py-3 text-center text-[13px] font-medium leading-relaxed text-positive">
            🎉 Tebrikler! Seçtiğin derslerde tamamlanacak yeni konu bulunamadı.
          </div>
        ) : (
          <Button variant="accent" onClick={onProgramOlustur} className="mt-4 w-full">
            Program oluştur →
          </Button>
        )}

        {programOlusturmaHatasi && (
          <div className="mt-2.5 rounded-lg border-[1.5px] border-negative bg-cardRaised px-3.5 py-2.5 text-center text-[12.5px] font-medium leading-relaxed text-negative">
            ⚠️ {programOlusturmaHatasi}
          </div>
        )}
      </Card>

      {programGenerated && !uygunKonuKalmadiMi && konuOzeti.toplamKonu > 0 && (
        <Card className="mb-3.5">
          <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">📋 Program Özeti</div>
          <div className="grid grid-cols-2 gap-2 text-center text-[11px] text-textMuted sm:grid-cols-4">
            <div>
              <div className="font-mono text-[16px] font-semibold text-textPrimary">{konuOzeti.toplamKonu}</div>
              Toplam Konu
            </div>
            <div>
              <div className="font-mono text-[16px] font-semibold text-positive">{konuOzeti.tamamlanan}</div>
              Daha Önce Tamamlanan
            </div>
            <div>
              <div className="font-mono text-[16px] font-semibold text-accent">{konuOzeti.yeniEklenen}</div>
              Yeni Programa Eklenen
            </div>
            <div>
              <div className="font-mono text-[16px] font-semibold text-textPrimary">{konuOzeti.atlanan}</div>
              Atlanan
            </div>
          </div>
        </Card>
      )}

      {programGenerated && (
        <>
          <Card className="mb-3.5">
            <div className="mb-2.5 text-[13px] font-semibold text-textPrimary">Bugün</div>
            <div className="flex gap-2">
              <Button variant="accent" className="flex-1" disabled={gunAksiyonuSurüyor} onClick={onBugunuBitirdim}>
                ✅ Bugünü Bitirdim
              </Button>
              <Button variant="ghost" className="flex-1" disabled={gunAksiyonuSurüyor} onClick={onBugunuYapamadim}>
                ❌ Bugünü Yapamadım
              </Button>
            </div>
            <div className="mt-2 text-[11px] leading-relaxed text-textMuted">
              "Bugünü Yapamadım" haftanın kalan günlerini yeniden dengeler — geçmiş günlere dokunmaz, yarına kopyalama yapmaz.
            </div>
          </Card>

          <div id="print-alani">
            <div className="mb-3 hidden print:block">
              <div className="text-[18px] font-bold">{isim} — Haftalık YKS Programı</div>
              <div className="text-[11px]">
                {TRACKS[track].label} · Günde {dailyHours} saat · Haftada {weeklyDenemeSayisi} deneme · {new Date().toLocaleDateString("tr-TR")}
              </div>
            </div>

            <Card className="mb-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[13px] font-semibold text-textPrimary">📅 Haftalık Program</div>
                <div className="print:hidden flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadIcs(haftalikProgram)}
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
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {haftalikProgram.map((g) => {
                  const butceUyarisi = gunButceUyarisi(g.toplamDakika, g.butceDakika);
                  const digerGunler = haftalikProgram.filter((d) => d.dayId && d.dayId !== g.dayId);
                  return (
                  <div
                    key={g.gun}
                    className={`min-w-0 overflow-hidden rounded-lg border p-3 ${
                      g.tur === "deneme" ? "border-accent" : g.tur === "tekrar" ? "border-positive" : "border-borderStrong"
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[12.5px] font-semibold text-textPrimary">
                        {g.gun}
                        {g.haftaSonu && <span className="ml-1 text-[9.5px] font-normal text-textMuted">hafta sonu</span>}
                      </span>
                      {GUN_ROZET[g.tur] && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold text-white ${g.tur === "deneme" ? "bg-accent" : "bg-positive"}`}
                        >
                          {GUN_ROZET[g.tur]}
                        </span>
                      )}
                    </div>

                    {g.asimVarMi && (
                      <div className="mb-2 rounded-md bg-[var(--color-accent-glow-soft)] p-2 text-[10.5px] leading-snug text-textPrimary">
                        Bu gün {fmtSure(g.toplamDakika)} gerektiriyor ama bütçen {fmtSure(g.butceDakika)}.
                        {g.tur === "deneme" && weeklyDenemeSayisi > 0 && (
                          <button
                            type="button"
                            onClick={onReduceDeneme}
                            className="ml-1.5 rounded-full border-[1.5px] border-accent px-2 py-0.5 font-semibold text-accent hover:bg-cardRaised"
                          >
                            Deneme sayısını azaltayım mı?
                          </button>
                        )}
                      </div>
                    )}

                    {butceUyarisi && (
                      <div className="mb-2 rounded-md bg-[var(--color-accent-glow-soft)] p-2 text-[10.5px] font-semibold leading-snug text-textPrimary">
                        {butceUyarisi}
                      </div>
                    )}

                    <ul className="space-y-2.5 text-[11.5px] text-textSecondary">
                      {g.gorevler.map((gv, gorevIdx) => {
                        const tasinamaz = gv.durum === "tamamlandi";
                        return (
                        <li key={gv.taskId ?? `${g.gun}-${gorevIdx}-${gv.label}`} className="flex flex-col gap-1.5 border-b border-border pb-2 last:border-b-0 last:pb-0">
                          <label className={`flex items-start gap-1.5 ${gv.taskId ? "cursor-pointer" : "cursor-default opacity-70"}`}>
                            <input
                              type="checkbox"
                              checked={gv.durum === "tamamlandi"}
                              disabled={!gv.taskId}
                              onChange={() => gv.taskId && onGorevDurumDegistir(gv.taskId)}
                              className="mt-0.5 shrink-0"
                            />
                            <span className={gv.durum === "tamamlandi" ? "line-through text-textMuted" : ""}>
                              {gv.label}
                              {gv.tur && <span className="ml-1 text-[9.5px] text-textMuted">({GOREV_TURU_ETIKETI[gv.tur as ManuelGorevTuru] ?? gv.tur})</span>}
                            </span>
                          </label>
                          <div className="flex items-center gap-1.5 pl-5">
                            <input
                              type="number"
                              min={1}
                              step={5}
                              defaultValue={gv.dakika}
                              key={`${gv.taskId}-${gv.dakika}`}
                              disabled={!gv.taskId || gorevAksiyonuSurüyor}
                              onBlur={(e) => {
                                const yeni = Math.max(1, Number(e.target.value) || gv.dakika);
                                if (gv.taskId && yeni !== gv.dakika) onGorevSuresiDuzenle(gv.taskId, yeni);
                              }}
                              className="w-14 shrink-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-right font-mono text-[10.5px] text-textPrimary disabled:opacity-40"
                            />
                            <span className="shrink-0 text-[10px] text-textMuted">dk</span>
                            <select
                              value=""
                              disabled={!gv.taskId || tasinamaz || gorevAksiyonuSurüyor || digerGunler.length === 0}
                              onChange={(e) => {
                                if (e.target.value && gv.taskId) onGorevTasi(gv.taskId, e.target.value);
                              }}
                              title={tasinamaz ? "Tamamlanan görev taşınamaz" : "Başka güne taşı"}
                              className="min-w-0 flex-1 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-[10px] text-textSecondary disabled:opacity-40"
                            >
                              <option value="">Taşı...</option>
                              {digerGunler.map((d) => (
                                <option key={d.dayId} value={d.dayId!}>
                                  {d.gun}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!gv.taskId || gorevAksiyonuSurüyor}
                              onClick={() => gv.taskId && onGorevSil(gv.taskId)}
                              title="Görevi sil"
                              className="shrink-0 rounded px-1.5 py-1 text-negative hover:bg-cardRaised disabled:opacity-30"
                            >
                              🗑️
                            </button>
                          </div>
                        </li>
                        );
                      })}
                    </ul>

                    {eklemeAcikGunId === g.dayId ? (
                      <div className="mt-2 w-full min-w-0 space-y-1.5 overflow-hidden rounded-lg border border-borderStrong p-2">
                        <select
                          value={yeniGorevDersKey}
                          onChange={(e) => dersSecildi(e.target.value)}
                          className="block w-full min-w-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-[11px] text-textPrimary"
                        >
                          <option value="">Ders seç (opsiyonel)</option>
                          {dersKonuSecicileri.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.section} · {s.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={yeniGorevKonu}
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
                          placeholder="Başlık"
                          value={yeniGorevBaslik}
                          onChange={(e) => setYeniGorevBaslik(e.target.value)}
                          className="block w-full min-w-0 rounded border border-borderStrong bg-cardRaised px-2 py-1 text-[11.5px] text-textPrimary"
                        />
                        <div className="flex min-w-0 gap-1.5">
                          <input
                            type="number"
                            min={1}
                            step={5}
                            value={yeniGorevSure}
                            onChange={(e) => setYeniGorevSure(e.target.value)}
                            className="w-16 shrink-0 rounded border border-borderStrong bg-cardRaised px-1.5 py-1 text-right font-mono text-[11px] text-textPrimary"
                          />
                          <select
                            value={yeniGorevTur}
                            onChange={(e) => setYeniGorevTur(e.target.value as ManuelGorevTuru)}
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
                            disabled={gorevAksiyonuSurüyor || !manuelGorevGecerliMi({ label: yeniGorevBaslik, dakika: Number(yeniGorevSure) || 0 })}
                            onClick={() => g.dayId && gorevEkleGonder(g.dayId)}
                            className="flex-1 rounded-full bg-accent py-1 text-[10.5px] font-semibold text-accentText disabled:opacity-40"
                          >
                            Ekle
                          </button>
                          <button
                            type="button"
                            onClick={() => setEklemeAcikGunId(null)}
                            className="flex-1 rounded-full border border-borderStrong py-1 text-[10.5px] font-semibold text-textSecondary"
                          >
                            Vazgeç
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!g.dayId}
                        title={g.dayId ? undefined : "Programı kaydetmeden görev eklenemez"}
                        onClick={() => g.dayId && gorevEklemeyiAc(g.dayId)}
                        className="mt-2 w-full rounded-full border-[1.5px] border-dashed border-borderStrong py-1 text-[10.5px] font-semibold text-textSecondary hover:bg-cardRaised disabled:opacity-40"
                      >
                        + Görev ekle
                      </button>
                    )}

                    <div className="mt-1.5 border-t border-border pt-1.5 text-right font-mono text-[11px] font-semibold text-textPrimary">
                      Toplam: {fmtSure(g.toplamDakika)}
                    </div>
                  </div>
                  );
                })}
              </div>
            </Card>
          </div>

        </>
      )}

      <div className="mt-4 flex gap-2.5">
        <Button variant="ghost" onClick={onBack}>
          Geri
        </Button>
        <Button variant="solid" className="flex-1" onClick={onRestart}>
          Netleri güncelle
        </Button>
      </div>

      {haftalikProgram.some((g) => g.dayId) && (
        <Button variant="danger" className="mt-3 w-full !py-2 !text-[12px]" disabled={programSiliniyor} onClick={onProgramSil}>
          {programSiliniyor ? "Siliniyor…" : "🗑️ Programı Sil"}
        </Button>
      )}
    </div>
  );
}
