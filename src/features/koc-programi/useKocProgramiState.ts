import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useProfileSettings } from "@/hooks/useProfileSettings";
import { useTopicProgress } from "@/hooks/useTopicProgress";
import { netEntriesService, latestNetsBySubject } from "@/services/netEntriesService";
import { TRACKS, TYT_SUBJECTS, AYT_ENTRY_SUBJECTS, TYT_ALT_DERS_HARITASI, dersKonuSeciciDersleriUret } from "@/constants/tracks";
import { DEFAULT_EXAM_DATE } from "@/constants/examSessions";
import { calculatePlacementScore, calculateRanking, calculateOBP, DAGILIM } from "@/services/puanHesaplama";
import { combineTrackNetler, TRACK_TO_PUAN_TURU } from "@/utils/netCombine";
import { computeOncelikSkoru } from "@/utils/oncelikSkoru";
import { computeWeeklyDenemeSayisi } from "@/utils/denemeSayisi";
import { computeDersKilitleri, toplamSiraliGun } from "@/utils/dersKilidi";
import { computeHedefNetler } from "@/utils/hedefNetHesaplama";
import { estimateTopicSeconds, estimateTopicFrekans } from "@/utils/topicDurations";
import { onkosullarTamamlandiMi, onerilenOnkosullarTamamlandiMi } from "@/utils/onkosulKontrolu";
import { konuOncelikSkorlariHesapla } from "@/utils/konuOncelikSkoru";
import { buildWeeklyProgram } from "@/utils/weeklyProgram";
import { studyProgramService, type ProgramAgaci } from "@/services/studyProgramService";
import { studyGunleriHaftalikGunlereCevir, canliHaftalikGunleriKimlikliCevir } from "@/utils/programPersistence";
import { bugununIndexiniBul, yenidenPlanlamaHesapla } from "@/utils/programReplanner";
import { gorevTasinabilirMi, manuelGorevGecerliMi, siraNumaralariniYenidenHesapla, sonrakiSiraDegeri, type ManuelGorevTuru } from "@/utils/programEditor";
import { bosHaftaOlustur, type ManuelTaslakGun } from "@/utils/manuelProgramOlusturucu";
import { konuOzetiHesapla, tumKonularTamamlandiMi } from "@/utils/programOzeti";
import type { PuanTuru } from "@/services/puanHesaplama/types";
import type { TrackKey, NetMap } from "@/types/track";
import type { StudyDurumDb, StudyTaskRow } from "@/supabase/types";

export type DersDurumTipi = "hic-baslamadim" | "eksik-var" | "bitirdim";
export interface DersDurumEntry {
  durum: DersDurumTipi;
  eksikKonuIdler?: string[];
}

function buildRealNetler(trackKey: TrackKey, tytVals: NetMap, aytVals: NetMap) {
  const n = (v: string | undefined) => (v === "" || v == null ? 0 : Number(v));
  const tytNetler = {
    turkce: n(tytVals.turkce),
    sosyal1: n(tytVals.sosyal1),
    matematik: n(tytVals.matematik),
    fen: n(tytVals.fen),
  };
  const aytNetler: Record<string, number> = {};
  for (const [key, val] of Object.entries(aytVals)) aytNetler[key] = n(val);
  return combineTrackNetler(trackKey, tytNetler, aytNetler);
}

export function useKocProgramiState() {
  const { user } = useAuth();
  const { profile, updateSetting, isLoggedIn } = useProfileSettings();
  const { getStatus, cycleStatus, subjectProgress } = useTopicProgress();
  const location = useLocation();

  const [step, setStep] = useState(1);
  const [maxReached, setMaxReached] = useState(1);
  const [localTrack, setLocalTrack] = useState<TrackKey>("sayisal");
  const [tyt, setTyt] = useState<NetMap>({ turkce: "", sosyal1: "", matematik: "", fen: "" });
  const [ayt, setAyt] = useState<NetMap>({});
  const [tytTarget, setTytTarget] = useState<NetMap>({});
  const [aytTarget, setAytTarget] = useState<NetMap>({});
  const [localDailyHours, setLocalDailyHours] = useState(4);
  const [localExamDateStr, setLocalExamDateStr] = useState(DEFAULT_EXAM_DATE);
  const [localDiplomaNotuStr, setLocalDiplomaNotuStr] = useState("");
  const [localDahaOnceYerlesti, setLocalDahaOnceYerlesti] = useState(false);
  const [localNetAktarimiAktif, setLocalNetAktarimiAktif] = useState(true);
  const [programGenerated, setProgramGenerated] = useState(false);
  const [netsLoaded, setNetsLoaded] = useState(false);
  const [okulaGidiyor, setOkulaGidiyor] = useState(false);
  const [denemeSayisiOverride, setDenemeSayisiOverride] = useState<number | null>(null);
  const [hedefBolum, setHedefBolum] = useState<{ universite: string; program: string; basariSirasi: number } | null>(null);
  const [hedefUyari, setHedefUyari] = useState<string | null>(null);
  // Yanlış analizi: bir denemede yanlış çıkan konuları işaretlemek için — kalıcı bir "tekrar_gerekli"
  // DB durumu eklemek yerine (şema değişikliği gerektirir), sadece oturum içinde tutulan hafif bir
  // işaret kümesi; işaretlenen konu tamamlandı olsa bile plana "tekrar gerekli" olarak geri döner.
  const [yanlisKonular, setYanlisKonular] = useState<Set<string>>(new Set());

  // FAZ 4.2/4.3 — Program Hafızası: kullanıcının DB'deki aktif programı (varsa), HAM
  // `{program, days, tasks}` şeklinde — `tasks` içindeki gerçek `id`/`durum` kaybolmadan
  // (FAZ 4.3'te checkbox'ların hangi study_tasks satırını güncelleyeceğini bilmesi için
  // şart). `dbProgram` dolu olduğu sürece ProgramStep, `buildWeeklyProgram`'ı canlı
  // çalıştırmak yerine BUNU gösterir (bkz. aşağıdaki `haftalikProgram`); `handleProgramOlustur`
  // yeni bir program üretildiğinde bunu bilerek null'a çekip taze canlı hesaplamaya döner,
  // ardından createProgram'ın döndürdüğü sonuçla hemen tekrar doldurur (sayfa yenilemeden
  // checkbox'lar çalışsın diye). `activeProgramId` ayrı bir state DEĞİL — `dbProgram.program.id`'den
  // türetilir, tek doğruluk kaynağı korunur.
  const [dbProgram, setDbProgram] = useState<ProgramAgaci | null>(null);
  const activeProgramId = dbProgram?.program.id ?? null;
  // FAZ 6.3 — "Kendi Programımı Oluştur" modu. "sec" = mod seçim ekranı (varsayılan);
  // "akilli" = mevcut sihirbaz (adım 1-4, HİÇ değişmedi); "manuel" = sıfırdan haftalık
  // taslak kurma ekranı, kaydedilince aynı ProgramStep'i (dbProgram üzerinden) gösterir.
  // Aşağıdaki mount effect'i, zaten aktif bir program bulursa (hangi modda üretilmiş
  // olursa olsun) "akilli" + adım 4'e geçer — böylece dönen kullanıcı mod seçim ekranını
  // hiç görmez, doğrudan programını görür (mevcut davranışla birebir aynı).
  const [programModu, setProgramModu] = useState<"sec" | "akilli" | "manuel">("sec");
  const [manuelGunler, setManuelGunler] = useState<ManuelTaslakGun[]>(() => bosHaftaOlustur(new Date()));
  const [manuelKaydediliyor, setManuelKaydediliyor] = useState(false);
  // FAZ 7.1 — kullanıcının programa verdiği isim (akıllı VE manuel modda AYNI input/state,
  // ikisi de aynı `study_programs.name` kolonuna yazılır). Boş bırakılırsa `name: null`
  // gider, UI otomatik isim üretir (bkz. utils/programGecmisiYardimci.programAdiUret).
  const [programAdi, setProgramAdi] = useState("");
  const [programSiliniyor, setProgramSiliniyor] = useState(false);
  // Production denetimi — program oluşturma/kaydetme DB'de başarısız olursa kullanıcıya
  // görünür bir hata mesajı (ProgramStep.tsx'te banner). `console.error` YETMEZ: kullanıcı
  // "program oluştu" ekranını görüp aslında hiçbir kaydın olmadığını fark etmeyebilir.
  const [programOlusturmaHatasi, setProgramOlusturmaHatasi] = useState<string | null>(null);
  // FAZ 4.4 — "Bugünü Bitirdim"/"Bugünü Yapamadım" işlemleri sürerken butonları ikinci
  // bir tıklamaya karşı kilitlemek için (yarış durumunu önler, bkz. rapor "Riskler").
  const [gunAksiyonuSurüyor, setGunAksiyonuSurüyor] = useState(false);
  // FAZ 6.1 — manuel görev düzenleme (taşı/sil/ekle) sürerken ilgili butonları ikinci bir
  // tıklamaya karşı kilitlemek için (gunAksiyonuSurüyor ile aynı amaç, ayrı bayrak — günü
  // bitirme/yapamama akışıyla aynı anda çakışmasın diye ayrı tutuluyor).
  const [gorevAksiyonuSurüyor, setGorevAksiyonuSurüyor] = useState(false);

  // Adım 3: eskiden "Uğraşmak istemiyorum" (sade, ders-bazlı öncelik skoru) / "Detaylı
  // program istiyorum" diye bir seçim ekranı vardı — sade yol kaldırıldı, artık direkt
  // detaylı yola (ders başına 3-durum seçimi) giriliyor; seçim ekranı hiç gösterilmiyor.
  const [oncelikYolu, setOncelikYolu] = useState<"sade" | "detayli" | null>("detayli");
  const [detayliDurumlar, setDetayliDurumlar] = useState<Record<string, DersDurumEntry>>({});

  function dersDurumKey(section: "TYT" | "AYT", subjectKey: string) {
    return `${section}:${subjectKey}`;
  }
  function setDersDurumu(section: "TYT" | "AYT", subjectKey: string, durum: DersDurumTipi) {
    const id = dersDurumKey(section, subjectKey);
    setDetayliDurumlar((prev) => ({
      ...prev,
      [id]: { durum, eksikKonuIdler: durum === "eksik-var" ? (prev[id]?.eksikKonuIdler ?? []) : undefined },
    }));
  }
  function toggleEksikKonu(section: "TYT" | "AYT", subjectKey: string, topic: string) {
    const id = dersDurumKey(section, subjectKey);
    setDetayliDurumlar((prev) => {
      const entry = prev[id] ?? { durum: "eksik-var" as DersDurumTipi, eksikKonuIdler: [] };
      const varOlan = entry.eksikKonuIdler ?? [];
      const eksikKonuIdler = varOlan.includes(topic) ? varOlan.filter((t) => t !== topic) : [...varOlan, topic];
      return { ...prev, [id]: { ...entry, eksikKonuIdler } };
    });
  }

  function yanlisKey(section: "TYT" | "AYT", subjectKey: string, topic: string) {
    return `${section}:${subjectKey}:${topic}`;
  }
  function toggleYanlis(section: "TYT" | "AYT", subjectKey: string, topic: string) {
    setYanlisKonular((prev) => {
      const next = new Set(prev);
      const k = yanlisKey(section, subjectKey, topic);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  }
  function isYanlis(section: "TYT" | "AYT", subjectKey: string, topic: string) {
    return yanlisKonular.has(yanlisKey(section, subjectKey, topic));
  }

  const track = isLoggedIn ? ((profile?.track as TrackKey) ?? "sayisal") : localTrack;
  const dailyHours = isLoggedIn ? (profile?.daily_hours ?? 4) : localDailyHours;
  const examDateStr = isLoggedIn ? (profile?.exam_date ?? DEFAULT_EXAM_DATE) : localExamDateStr;
  const diplomaNotuStr = isLoggedIn ? (profile?.diploma_notu != null ? String(profile.diploma_notu) : "") : localDiplomaNotuStr;
  const dahaOnceYerlesti = isLoggedIn ? (profile?.daha_once_yerlesti ?? false) : localDahaOnceYerlesti;
  const netAktarimiAktif = isLoggedIn ? (profile?.net_aktarimi_aktif ?? true) : localNetAktarimiAktif;
  const isim = profile?.display_name || (user?.user_metadata?.full_name as string | undefined) || user?.email?.split("@")[0] || "Öğrenci";

  function setTrack(next: TrackKey) {
    setAyt({});
    setAytTarget({});
    if (isLoggedIn) updateSetting({ track: next });
    else setLocalTrack(next);
  }
  function setDailyHours(next: number) {
    if (isLoggedIn) updateSetting({ daily_hours: next });
    else setLocalDailyHours(next);
  }
  function setExamDate(next: string) {
    setProgramGenerated(false);
    setDenemeSayisiOverride(null);
    if (isLoggedIn) updateSetting({ exam_date: next });
    else setLocalExamDateStr(next);
  }
  function setDiplomaNotuStr(next: string) {
    if (isLoggedIn) updateSetting({ diploma_notu: next === "" ? null : Number(next) });
    else setLocalDiplomaNotuStr(next);
  }
  function setDahaOnceYerlesti(next: boolean) {
    if (isLoggedIn) updateSetting({ daha_once_yerlesti: next });
    else setLocalDahaOnceYerlesti(next);
  }
  function setNetAktarimiAktif(next: boolean) {
    if (isLoggedIn) updateSetting({ net_aktarimi_aktif: next });
    else setLocalNetAktarimiAktif(next);
  }

  // Net Hesaplama'dan "Koç Programı'na Aktar" ile gelindiyse netleri doldur.
  useEffect(() => {
    const state = location.state as { importedTyt?: NetMap; importedAyt?: NetMap } | null;
    if (state?.importedTyt) setTyt((p) => ({ ...p, ...state.importedTyt }));
    if (state?.importedAyt) setAyt((p) => ({ ...p, ...state.importedAyt }));
    if (state?.importedTyt || state?.importedAyt) {
      setStep(1);
      setMaxReached(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Giriş yapılmışsa kayıtlı netleri yükle (konu durumları useTopicProgress'ten gelir).
  useEffect(() => {
    if (!user) {
      setNetsLoaded(true);
      return;
    }
    let cancelled = false;
    setNetsLoaded(false);
    netEntriesService
      .list(user.id)
      .then((netRows) => {
        if (cancelled) return;
        const latest = latestNetsBySubject(netRows);
        const nextTyt: NetMap = {};
        const nextAyt: NetMap = {};
        const nextTytTarget: NetMap = {};
        const nextAytTarget: NetMap = {};
        for (const [key, row] of latest) {
          const [section, subjectKey, isTarget] = key.split(":");
          const target: NetMap = section === "TYT" ? (isTarget === "true" ? nextTytTarget : nextTyt) : isTarget === "true" ? nextAytTarget : nextAyt;
          target[subjectKey] = String(row.net);
        }
        setTyt((p) => ({ ...p, ...nextTyt }));
        setAyt((p) => ({ ...p, ...nextAyt }));
        setTytTarget((p) => ({ ...p, ...nextTytTarget }));
        setAytTarget((p) => ({ ...p, ...nextAytTarget }));
      })
      .finally(() => {
        if (!cancelled) setNetsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Netler değiştikçe (debounce'lu) Supabase'e satır satır kaydet.
  useEffect(() => {
    if (!user || !netsLoaded) return;
    const id = setTimeout(() => {
      const jobs: Promise<unknown>[] = [];
      TYT_SUBJECTS.forEach((s) => {
        if (tyt[s.key] !== undefined && tyt[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "TYT", subjectKey: s.key, net: Number(tyt[s.key]) }));
        }
        if (tytTarget[s.key] !== undefined && tytTarget[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "TYT", subjectKey: s.key, net: Number(tytTarget[s.key]), isTarget: true }));
        }
      });
      AYT_ENTRY_SUBJECTS[track].forEach((s) => {
        if (ayt[s.key] !== undefined && ayt[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "AYT", subjectKey: s.key, net: Number(ayt[s.key]) }));
        }
        if (aytTarget[s.key] !== undefined && aytTarget[s.key] !== "") {
          jobs.push(netEntriesService.upsert({ userId: user.id, examSection: "AYT", subjectKey: s.key, net: Number(aytTarget[s.key]), isTarget: true }));
        }
      });
      Promise.all(jobs).catch(() => {});
    }, 800);
    return () => clearTimeout(id);
  }, [user, netsLoaded, tyt, ayt, tytTarget, aytTarget, track]);

  // FAZ 4.2 — sayfa açılışında kullanıcının DB'deki aktif programı varsa yükle ve
  // sihirbazı atlayıp doğrudan Program adımını göster. Henüz bir "replay" sistemi YOK
  // (adım 1-3'ün oturum-içi girdileri geri kurulmuyor) — sadece son üretilen haftalık
  // görünüm gösteriliyor (bkz. dbProgram, ProgramStep'e aktarılışı aşağıda).
  useEffect(() => {
    if (!user) {
      setDbProgram(null);
      return;
    }
    let cancelled = false;
    studyProgramService
      .getActiveProgram(user.id)
      .then((sonuc) => {
        if (cancelled || !sonuc) return;
        setDbProgram(sonuc);
        setProgramGenerated(true);
        setProgramModu("akilli");
        setStep(4);
        setMaxReached((m) => Math.max(m, 4));
      })
      .catch((err) => console.error("Aktif program yüklenemedi:", err));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Net girişi: ea/sözel'de bile puan formülünün beklediği ham ders bazında (bkz. AYT_ENTRY_SUBJECTS).
  const aytSubjects = AYT_ENTRY_SUBJECTS[track];
  // Çalışma planı/öncelik listesi: sınav kağıdının fiziksel bölünmesine göre birleşik testler bazında.
  const planSubjects = TRACKS[track].subjects;

  const entryList = useMemo(() => {
    const t = TYT_SUBJECTS.map((s) => ({
      ...s,
      section: "TYT" as const,
      net: tyt[s.key] === "" || tyt[s.key] == null ? null : Number(tyt[s.key]),
      target: tytTarget[s.key] === "" || tytTarget[s.key] == null ? null : Number(tytTarget[s.key]),
    }));
    const a = aytSubjects.map((s) => ({
      ...s,
      section: "AYT" as const,
      net: ayt[s.key] === "" || ayt[s.key] == null ? null : Number(ayt[s.key]),
      target: aytTarget[s.key] === "" || aytTarget[s.key] == null ? null : Number(aytTarget[s.key]),
    }));
    return [...t, ...a];
  }, [tyt, ayt, tytTarget, aytTarget, aytSubjects]);

  const numericAyt = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(ayt)) out[k] = v === "" || v == null ? 0 : Number(v);
    return out;
  }, [ayt]);
  const numericAytTarget = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(aytTarget)) out[k] = v === "" || v == null ? 0 : Number(v);
    return out;
  }, [aytTarget]);
  const planList = useMemo(() => {
    const t = TYT_SUBJECTS.map((s) => ({
      ...s,
      section: "TYT" as const,
      net: tyt[s.key] === "" || tyt[s.key] == null ? null : Number(tyt[s.key]),
      target: tytTarget[s.key] === "" || tytTarget[s.key] == null ? null : Number(tytTarget[s.key]),
    }));
    // planSubjects (TRACKS[track].subjects) artık net girişiyle (AYT_ENTRY_SUBJECTS)
    // birebir aynı ham ders anahtarlarını kullanıyor — numericAyt/numericAytTarget
    // doğrudan okunabilir, ayrı bir birleştirme adımına gerek yok.
    const a = planSubjects.map((s) => ({
      ...s,
      section: "AYT" as const,
      net: numericAyt[s.key] ?? null,
      target: numericAytTarget[s.key] ?? null,
    }));
    return [...t, ...a];
  }, [tyt, tytTarget, planSubjects, numericAyt, numericAytTarget]);

  // Ders/Konu seçicileri (ProgramStep.tsx "Görev ekle" formu + ManuelProgramOlustur.tsx) için —
  // planList'ten BAĞIMSIZ: sadece Matematik/Geometri'yi ayrı ders olarak göstermek üzere var,
  // net girişi/skor/gün-dağılımına dokunmaz (bkz. tracks.ts'teki fonksiyon dokümantasyonu).
  const dersKonuSecicileri = useMemo(() => dersKonuSeciciDersleriUret(track), [track]);

  let toplamKonu = 0;
  let tamamlananKonu = 0;
  for (const s of planList) {
    toplamKonu += s.topics.length;
    tamamlananKonu += s.topics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) === "tamamlandi").length;
  }
  const konuOrani = toplamKonu > 0 ? tamamlananKonu / toplamKonu : 0;

  // Sınava kalan gerçek gün sayısı: kullanıcının seçtiği tarihten (examDateStr) doğrudan
  // hesaplanır — eskiden burada sabit bir "3-6 ay / 6-9 ay" kovası (bkz. eski MONTHS_TO_DAYS)
  // kullanılıyordu, artık gerçek tarih farkı kullanılıyor. Tarih bugün ya da geçmişteyse
  // (yanlışlıkla veya kasıtlı geçmiş bir tarih seçilirse) 1 güne kilitlenir, sıfır/negatif
  // gün sayısıyla bölme hatası veya boş plan oluşmaz; examDateGecmiste bunu arayüze bildirir.
  const gunKalanHam = Math.ceil((new Date(`${examDateStr}T00:00:00`).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  const examDateGecmiste = gunKalanHam <= 0;
  const totalDays = Math.max(1, gunKalanHam);
  const haftaKalan = Math.ceil((new Date(`${examDateStr}T00:00:00`).getTime() - Date.now()) / (7 * 24 * 60 * 60 * 1000));

  const tytNet = TYT_SUBJECTS.reduce((sum, s) => sum + (Number(tyt[s.key]) || 0), 0);
  const tytTotal = TYT_SUBJECTS.reduce((sum, s) => sum + s.total, 0);
  const aytNet = aytSubjects.reduce((sum, s) => sum + (Number(ayt[s.key]) || 0), 0);
  const aytTotal = aytSubjects.reduce((sum, s) => sum + s.total, 0);

  // Hedef net artık her zaman zorunlu (bkz. NetlerStep — "girmek istiyorum" tiki kaldırıldı).
  const hasTargets = entryList.every((s) => s.target !== null);

  const puanTuru = TRACK_TO_PUAN_TURU[track];
  const diplomaNotu = diplomaNotuStr === "" ? null : Math.min(100, Math.max(0, Number(diplomaNotuStr) || 0));

  const hamPuan = calculatePlacementScore(buildRealNetler(track, tyt, ayt), puanTuru);
  const approxRanking = calculateRanking(hamPuan, puanTuru, "sinav");
  const havuz = DAGILIM[puanTuru].sinavPuani[DAGILIM[puanTuru].sinavPuani.length - 1].aday;
  const obpKatkisi = diplomaNotu != null ? calculateOBP(diplomaNotu, dahaOnceYerlesti) : 0;
  const yerlestirmePuani = hamPuan + obpKatkisi;
  const approxYerlestirmeRanking = diplomaNotu != null ? calculateRanking(yerlestirmePuani, puanTuru, "yerlestirme") : null;

  /**
   * "Hedef bölümün var mı?" araması üzerinden seçilen bir programın gerçek
   * yerleştirme puanından (min_puan) geriye doğru gereken netleri hesaplayıp
   * HEDEF kutularına doldurur (bkz. utils/hedefNetHesaplama.ts). Kullanıcı
   * sonrasında bu değerleri elle değiştirebilir — bu tek seferlik bir doldurma.
   */
  function applyHedefBolum(secim: { universite: string; program: string; basari_sirasi: number; min_puan: number; puan_turu: PuanTuru }) {
    const hedefHamPuan = secim.min_puan - obpKatkisi;
    const subjects = [
      ...TYT_SUBJECTS.map((s) => ({ key: s.key, section: "TYT" as const, mevcutNet: Number(tyt[s.key]) || 0, total: s.total })),
      ...aytSubjects.map((s) => ({ key: s.key, section: "AYT" as const, mevcutNet: Number(ayt[s.key]) || 0, total: s.total })),
    ];
    const { hedefNetler, netArtisToplami } = computeHedefNetler(subjects, secim.puan_turu, hedefHamPuan);

    setTytTarget((p) => {
      const next = { ...p };
      for (const s of TYT_SUBJECTS) next[s.key] = String(hedefNetler[s.key] ?? 0);
      return next;
    });
    setAytTarget((p) => {
      const next = { ...p };
      for (const s of aytSubjects) next[s.key] = String(hedefNetler[s.key] ?? 0);
      return next;
    });

    const currentTotalNet = subjects.reduce((t, s) => t + s.mevcutNet, 0);
    const kapasiteNet = haftaKalan * dailyHours * 3;

    function araHedefMesaji(butceNet: number): string {
      const kAra = currentTotalNet > 0 ? 1 + butceNet / currentTotalNet : 1;
      const araNetler: Record<string, number> = {};
      for (const s of subjects) araNetler[s.key] = Math.min(s.total, s.mevcutNet * kAra);
      const araHamPuan = calculatePlacementScore(araNetler, secim.puan_turu);
      const araSiralama = calculateRanking(araHamPuan + obpKatkisi, secim.puan_turu, "yerlestirme");
      const araNetToplam = Object.values(araNetler).reduce((a, b) => a + b, 0);
      return `~${Math.round(araNetToplam)} net / ~${araSiralama.toLocaleString("tr-TR")} sıralama gibi ulaşılabilir bir ara hedef dener misin?`;
    }

    let uyari: string | null = null;
    const ulasilanHamPuan = calculatePlacementScore(hedefNetler, secim.puan_turu);
    if (ulasilanHamPuan < hedefHamPuan - 0.01) {
      // Tüm derslerde tavana dayanılsa bile hedefe ulaşılamıyor — bu, süre değil soru-sayısı tavanı sorunu.
      uyari = `Bu bölüme mevcut soru sayılarıyla (tüm derslerde tam net yapılsa bile) ulaşmak matematiksel olarak mümkün değil. Önce ${araHedefMesaji(kapasiteNet > 0 ? kapasiteNet : currentTotalNet)}`;
    } else if (kapasiteNet > 0 && netArtisToplami > kapasiteNet) {
      uyari = `Bu hedefe kalan sürede ulaşmak gerçekçi görünmüyor. Önce ${araHedefMesaji(kapasiteNet)}`;
    }

    setHedefBolum({ universite: secim.universite, program: secim.program, basariSirasi: secim.basari_sirasi });
    setHedefUyari(uyari);
  }

  let approxTargetRanking = 1;
  let approxTargetYerlestirmeRanking: number | null = null;
  if (hasTargets) {
    const targetPuan = calculatePlacementScore(buildRealNetler(track, tytTarget, aytTarget), puanTuru);
    approxTargetRanking = calculateRanking(targetPuan, puanTuru, "sinav");
    if (diplomaNotu != null) {
      approxTargetYerlestirmeRanking = calculateRanking(targetPuan + obpKatkisi, puanTuru, "yerlestirme");
    }
  }

  const allFilled = entryList.every((s) => s.net !== null && s.target !== null);

  const planListForGap = planList.filter((s) => s.net !== null && s.total > 0);

  // Skor'daki frekans düzeltmesi için: her dersin kalan (bitirilmemiş) konularının
  // frekans toplamını önceden hesaplıyoruz ki bu turdaki derslerin ortalamasına göre
  // normalize edebilelim (bkz. oncelikSkoru.ts'teki frekansCarpaniHesapla). Bu SADECE
  // skor'u etkiler — daysAllocated hesabı (aşağıdaki `plan`) hâlâ ham netAcigi'na dayanıyor.
  const kalanFrekansListesi = planListForGap.map((s) => {
    const notDone = s.topics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) !== "tamamlandi");
    return notDone.reduce((sum, t) => sum + (estimateTopicFrekans(s.section, t.subjectKey, t.topic) ?? 0), 0);
  });
  const ortalamaFrekansToplami =
    kalanFrekansListesi.length > 0 ? kalanFrekansListesi.reduce((a, b) => a + b, 0) / kalanFrekansListesi.length : 0;

  const subjectsWithGap = planListForGap
    .map((s, i) => {
      const mevcutNet = s.net as number;
      const hedefNet = s.target ?? mevcutNet;
      const { netAcigi, skor, tahminiPuanKazanci, tahminiHafta, zorluk, agirlik } = computeOncelikSkoru({
        key: s.key,
        section: s.section,
        mevcutNet,
        hedefNet,
        toplamSoru: s.total,
        puanTuru,
        kalanKonularFrekansToplami: kalanFrekansListesi[i],
        ortalamaFrekansToplami,
      });
      // Gün dağılımı hesabı hâlâ ham net açığına dayanıyor (bkz. aşağıdaki `plan`); 0/negatif açık en az bir günle temsil edilir.
      const gap = Math.max(0.1, netAcigi);
      return {
        ...s,
        mevcutNet,
        hedefNet,
        ratio: hedefNet > 0 ? mevcutNet / hedefNet : 1,
        netAcigi,
        gap,
        skor,
        tahminiPuanKazanci,
        tahminiHafta,
        zorluk,
        agirlik,
      };
    })
    .sort((a, b) => b.skor - a.skor);

  const priority = subjectsWithGap.slice(0, Math.min(3, subjectsWithGap.length));
  const strong = subjectsWithGap.slice(Math.min(3, subjectsWithGap.length)).sort((a, b) => a.ratio - b.ratio);

  const totalGap = subjectsWithGap.reduce((sum, s) => sum + s.gap, 0) || 1;
  const { sayisi: weeklyDenemeSayisiHesaplanan, gerekce: denemeGerekce } = computeWeeklyDenemeSayisi(konuOrani, haftaKalan);
  const weeklyDenemeSayisi = denemeSayisiOverride ?? weeklyDenemeSayisiHesaplanan;
  const priorityKeys = new Set(priority.map((s) => s.key));

  function reduceDenemeSayisi() {
    setDenemeSayisiOverride(Math.max(0, weeklyDenemeSayisi - 1));
  }

  const plan = subjectsWithGap.map((s) => {
    const weight = s.gap / totalGap;
    let daysAllocated = Math.max(2, Math.round(totalDays * weight));
    const yanlisTopics = s.topics.filter((t) => yanlisKonular.has(yanlisKey(s.section, t.subjectKey, t.topic)));
    const notDone = s.topics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) !== "tamamlandi");

    let remainingTopicsBase: typeof notDone;
    // Kullanıcının Adım 3'te bizzat "eksik" olarak işaretlediği konular — bunlar önkoşul
    // kapısına takılmamalı: kullanıcı bu konuda gerçekten eksik olduğunu beyan etmişken,
    // sırf uygulama içi getStatus takibinde önkoşulu "tamamlandı" işaretlenmemiş diye konu
    // sessizce plandan düşerse kullanıcı kendi belirttiği eksiğini asla göremez.
    const kullaniciBeyanliEksikKeys = new Set<string>();
    if (oncelikYolu === "detayli") {
      const altDersler = s.section === "TYT" ? TYT_ALT_DERS_HARITASI[s.key] : undefined;
      if (altDersler) {
        // "Fen Bilimleri"/"Sosyal Bilimler" gibi birleşik dersler: Adım 3'ün checklist'i
        // bunları granüler alt-derslere (Fizik/Kimya/Biyoloji, Tarih/Coğrafya/Felsefe/Din)
        // ayrı ayrı gösteriyor (bkz. OncelikStep.tsx). Burada her alt-dersin KENDİ durumu
        // okunup s.topics'teki (t.subjectKey ile) o alt-derse ait konular filtrelenip
        // birleştiriliyor — daysAllocated hâlâ birleşik "fen"/"sosyal1" seviyesinde kalıyor
        // (net girişi birleşik olduğu için başka türlü olamaz), sadece HANGİ konuların dahil
        // olacağı granüler kararlara göre değişiyor.
        remainingTopicsBase = altDersler.flatMap((alt) => {
          const altDurumEntry = detayliDurumlar[dersDurumKey(s.section, alt.key)];
          const altDurum = altDurumEntry?.durum ?? "hic-baslamadim";
          const altTopics = s.topics.filter((t) => t.subjectKey === alt.key);
          if (altDurum === "bitirdim") return [];
          if (altDurum === "eksik-var") {
            const eksikSet = new Set(altDurumEntry?.eksikKonuIdler ?? []);
            const eksikTopics = altTopics.filter((t) => eksikSet.has(t.topic));
            for (const t of eksikTopics) kullaniciBeyanliEksikKeys.add(t.subjectKey + t.topic);
            return eksikTopics;
          }
          return altTopics.filter((t) => getStatus(s.section, t.subjectKey, t.topic) !== "tamamlandi");
        });
        // Tüm alt-dersler "bitirdim" ise (ör. Fizik+Kimya+Biyoloji hepsi bitti) bu ders de
        // coarse "bitirdim" ile aynı şekilde haftalık rotasyona hiç girmemeli.
        if (altDersler.every((alt) => (detayliDurumlar[dersDurumKey(s.section, alt.key)]?.durum ?? "hic-baslamadim") === "bitirdim")) {
          daysAllocated = 0;
        }
      } else {
        // Adım 3'te ders başına toplanan durum (bkz. detayliDurumlar) burada konu listesini
        // gerçek kullanıcı beyanına göre daraltır; girdi yoksa (ders atlandıysa) "hic-baslamadim"
        // gibi davranır ki hiçbir konu sessizce kaybolmasın.
        const durumEntry = detayliDurumlar[dersDurumKey(s.section, s.key)];
        const durum = durumEntry?.durum ?? "hic-baslamadim";
        if (durum === "bitirdim") {
          remainingTopicsBase = [];
          // Bitirilen ders haftalık konu rotasyonuna hiç girmesin (bkz. weeklyProgram.ts'teki
          // `rotation = plan.filter(p => p.daysAllocated > 0)`) — yoksa boş konu listesiyle
          // jenerik bir "konu çalışması" görevi üretilir (konuBlokGorevleri fallback'i).
          daysAllocated = 0;
        } else if (durum === "eksik-var") {
          const eksikSet = new Set(durumEntry?.eksikKonuIdler ?? []);
          remainingTopicsBase = s.topics.filter((t) => eksikSet.has(t.topic));
          for (const t of remainingTopicsBase) kullaniciBeyanliEksikKeys.add(t.subjectKey + t.topic);
        } else {
          remainingTopicsBase = notDone;
        }
      }
      // Önkoşul kontrolü: SADECE detaylı yolda ve SADECE uygulamanın kendi çıkardığı
      // ("hiç başlamadım") listede anlamlı — kullanıcının Adım 3'te bizzat "eksik" diye
      // işaretlediği konular bu kapıya tabi tutulmaz (yukarıdaki not). Sade yolda da kimse
      // hiç konu işaretlemediği için "tamamlandi" hep false dönüp her şeyi yanlışlıkla
      // engellerdi (bkz. utils/onkosulKontrolu.ts). Önkoşulu bitmemiş bir konu kaybolmadan
      // sadece bu turda listeye girmez — önkoşul bitince otomatik uygun hale gelir.
      remainingTopicsBase = remainingTopicsBase.filter(
        (t) => kullaniciBeyanliEksikKeys.has(t.subjectKey + t.topic) || onkosullarTamamlandiMi(s.section, t.subjectKey, t.topic, getStatus)
      );
      // Sıralama katmanları (kademeli — üstteki eşitse bir alttakine bakılır):
      //   1) onerilen (recommended) hazır mı — bkz. utils/onkosulKontrolu.ts, davranışı
      //      DEĞİŞMEDİ: hazır olmayanlar çıkarılmaz, sadece geriye atılır.
      //   2) Konu Öncelik Skoru (FAZ 3.2, yüksek önce) — bkz. utils/konuOncelikSkoru.ts:
      //      importance/progress/prereq-hub/verim'in ağırlıklı, grup-içi normalize edilmiş
      //      birleşimi; eski importance→difficulty iki-katmanlı sıralamanın yerini aldı.
      //      difficulty BİLEREK bu skora dahil değil — günlük süre tavanını (weeklyProgram.ts,
      //      FAZ 2) hâlâ tek başına belirliyor, burada tekrar kullanılırsa çifte etki olurdu.
      //   3) hiçbiri ayırt etmiyorsa orijinal (dagilim) sıra korunur — Array.sort stabildir.
      // Skorlar sort'tan ÖNCE, bir kere, tüm gruba bakan tek bir Map'te hesaplanıyor —
      // comparator içinde tekrar tekrar hesaplama yapılmıyor (bkz. konuOncelikSkorlariHesapla,
      // grup-içi min/max normalizasyonu yaptığı için zaten tüm grubu bir arada istiyor).
      const oncelikSkorlari = konuOncelikSkorlariHesapla(
        remainingTopicsBase.map((t) => ({
          section: s.section,
          subjectKey: t.subjectKey,
          topicName: t.topic,
          status: getStatus(s.section, t.subjectKey, t.topic),
        }))
      );
      const oncelikSkorMap = new Map<string, number>(
        remainingTopicsBase.map((t, i) => [t.subjectKey + t.topic, oncelikSkorlari[i].skor])
      );

      remainingTopicsBase = [...remainingTopicsBase].sort((a, b) => {
        const aHazir = onerilenOnkosullarTamamlandiMi(s.section, a.subjectKey, a.topic, getStatus);
        const bHazir = onerilenOnkosullarTamamlandiMi(s.section, b.subjectKey, b.topic, getStatus);
        if (aHazir !== bHazir) return aHazir ? -1 : 1;

        const aSkor = oncelikSkorMap.get(a.subjectKey + a.topic) ?? 0;
        const bSkor = oncelikSkorMap.get(b.subjectKey + b.topic) ?? 0;
        if (aSkor !== bSkor) return bSkor - aSkor;

        return 0;
      });
    } else {
      const remainingCount = Math.min(notDone.length, Math.max(1, Math.round(s.topics.length * Math.min(1, s.gap / s.total))));
      remainingTopicsBase = notDone.slice(0, remainingCount);
    }
    // Yanlış işaretlenen konular (tamamlandı işaretlenmiş olsalar bile) her zaman "tekrar gerekli" olarak geri döner.
    const remainingKeys = new Set(remainingTopicsBase.map((t) => t.subjectKey + t.topic));
    const remainingTopics = [...remainingTopicsBase, ...yanlisTopics.filter((t) => !remainingKeys.has(t.subjectKey + t.topic))];
    const doneCount = s.topics.filter(
      (t) => getStatus(s.section, t.subjectKey, t.topic) === "tamamlandi" && !yanlisKonular.has(yanlisKey(s.section, t.subjectKey, t.topic))
    ).length;
    const doneRatio = s.topics.length > 0 ? doneCount / s.topics.length : 0;
    const remainingSeconds = remainingTopics.reduce(
      (sum, t) => sum + estimateTopicSeconds(s.section, t.subjectKey, t.topic),
      0
    );
    return { ...s, daysAllocated, remainingTopics, yanlisTopics, doneCount, doneRatio, remainingSeconds };
  });

  const yanlisGorevleri = plan
    .filter((s) => s.yanlisTopics.length > 0)
    .map((s) => ({
      label: `${s.label} tekrarı: ${s.yanlisTopics.map((t) => t.topic).join(", ")}`,
      dakika: Math.min(90, s.yanlisTopics.length * 15),
    }));

  // AYT önkoşulu: aynı dersin TYT'si bitmeden AYT'si haftalık programa GİRMESİN (ör. TYT
  // Matematik/Fizik/Kimya/Biyoloji tamamlanmadan AYT Matematik/Fizik/Kimya/Biyoloji plana
  // düşmez). weeklyProgram.ts'in rotasyonu SADECE daysAllocated>0 olan dersleri kullanıyor
  // (bkz. weeklyProgram.ts `rotation = plan.filter(p => p.daysAllocated > 0)`, DOKUNULMADI) —
  // var olan "bitirdim" gating tekniğiyle (yukarıdaki plan map'i) aynı mantıkla, önkoşulu
  // bitmemiş AYT dersi burada daysAllocated=0 yapılıp rotasyondan çıkarılıyor. Yeni bir
  // planlama algoritması YOK — sadece mevcut `getStatus` üzerinden tek seferlik bir kontrol.
  // Eşleşen TYT konusu bulunamazsa (ör. dil/sözel dersleri) engellenmez.
  const aytTytEslesme: Record<string, string[]> = { mat_ayt: ["matematik", "geometri"], fizik: ["fizik"], kimya: ["kimya"], biyoloji: ["biyoloji"] };
  const tytTopicsBySubjectKey = plan
    .filter((s) => s.section === "TYT")
    .flatMap((s) => s.topics);
  function tytEslesenTamamlandiMi(tytSubjectKeys: string[]): boolean {
    const eslesenTopics = tytTopicsBySubjectKey.filter((t) => tytSubjectKeys.includes(t.subjectKey));
    if (eslesenTopics.length === 0) return true;
    return eslesenTopics.every((t) => getStatus("TYT", t.subjectKey, t.topic) === "tamamlandi");
  }
  const planGated = plan.map((s) => {
    const eslesenTytKeys = s.section === "AYT" ? aytTytEslesme[s.key] : undefined;
    if (!eslesenTytKeys || tytEslesenTamamlandiMi(eslesenTytKeys)) return s;
    return { ...s, daysAllocated: 0, remainingTopics: [], remainingSeconds: 0 };
  });

  // planGated zaten subjectsWithGap'in öncelik-skoru sırasını koruyor (bkz. yukarıdaki .sort((a,b)=>b.skor-a.skor)) —
  // sıralı ders kilidi (bkz. utils/dersKilidi.ts) bu sırayı bir kuyruk olarak kullanır.
  const dersKilitleri = computeDersKilitleri(planGated.map((s) => ({ key: s.key, daysAllocated: s.daysAllocated, doneRatio: s.doneRatio })));
  const dersKilitByKey = new Map(dersKilitleri.map((d) => [d.key, d]));
  const planWithKilit = planGated.map((s) => ({ ...s, ...dersKilitByKey.get(s.key)! }));

  // FAZ 7.0 — konu özeti: `planWithKilit` zaten "tamamlandi" konuları (getStatus üzerinden,
  // yukarıdaki `notDone`/`remainingTopicsBase`) ve önkoşul/AYT-TYT kilidini uygulamış son
  // hâl — burada sadece bu hazır alanların (topics/remainingTopics/doneCount) toplamı
  // alınıyor, yeni bir filtreleme/skor hesaplaması YOK (bkz. utils/programOzeti.ts).
  const konuOzeti = konuOzetiHesapla(planWithKilit);
  const uygunKonuKalmadiMi = tumKonularTamamlandiMi(konuOzeti);

  const kalanGun = haftaKalan * 7;
  const siraliToplamGun = toplamSiraliGun(dersKilitleri);
  const siraliUyari =
    siraliToplamGun > kalanGun
      ? `Bu tempoda konular sınavdan ${Math.ceil((siraliToplamGun - kalanGun) / 7)} hafta sonra biter. Günlük süreyi artırman veya hedefini gözden geçirmen gerekebilir.`
      : null;

  // FAZ 4.2 — Program üretme mantığı TEK yerde: buildWeeklyProgram burada, ProgramStep.tsx
  // artık bunu kendisi çağırmıyor (bkz. ProgramStep.tsx'teki not) — hem ekranda gösterilen
  // hem DB'ye kaydedilen (handleProgramOlustur) AYNI değeri kullanır. `remainingMinutes`
  // eşlemesi, ProgramStep.tsx'in aylık görünüm için hâlâ kendi yaptığı aynı basit
  // (saniye/60) dönüşümdür — weeklyProgram.ts'in PlanSubjectLike'ının beklediği alan.
  const planWithRemainingMinutes = planWithKilit.map((s) => ({ ...s, remainingMinutes: s.remainingSeconds / 60 }));
  const haftalikProgramLive = buildWeeklyProgram(planWithRemainingMinutes, weeklyDenemeSayisi, dailyHours, okulaGidiyor, yanlisGorevleri);
  // DB'den yüklenmiş bir aktif program varsa (bkz. yukarıdaki mount effect) o gösterilir;
  // yoksa (yeni kullanıcı, misafir, ya da henüz hiç program üretilmemiş) canlı hesaplanan
  // gösterilir — geriye dönük uyumluluk tam olarak budur. İkisi de AYNI (HaftalikGunKimlikli[])
  // şekle sokuluyor ki ProgramStep.tsx kaynağa bakmaksızın tek bir tip üzerinden render etsin;
  // canlı taraftaki taskId/durum hep null (henüz DB'de bir satırı yok, checkbox devre dışı kalır).
  const haftalikProgram = dbProgram
    ? studyGunleriHaftalikGunlereCevir(dbProgram.days, dbProgram.tasks)
    : canliHaftalikGunleriKimlikliCevir(haftalikProgramLive);

  /**
   * "Program oluştur" butonunun handler'ı. Misafir kullanıcılar için (user yok) hiçbir
   * kalıcı kayıt yapılmaz — `programGenerated` hemen true olur, mevcut davranış aynen sürer
   * (kaybedilecek bir DB yazımı yok, hata riski de yok). Giriş yapmış kullanıcıda ise
   * `programGenerated` ARTIK SADECE DB yazımı (arşivleme + createProgram) BAŞARIYLA
   * bittikten sonra true olur — önceden DB yazımı beklenmeden true yapılıyordu, bu da
   * Supabase/ağ hatasında kullanıcının "program oluştu" ekranını görüp aslında hiçbir
   * kaydın olmadığını fark etmemesine yol açıyordu (sessiz veri kaybı hissi). Hata olursa
   * `programOlusturmaHatasi` set edilir (ProgramStep.tsx'te banner) ve ekran "oluştur"
   * durumunda kalır — kullanıcı tekrar deneyebilir.
   */
  async function handleProgramOlustur() {
    // FAZ 7.0 — seçilen derslerde tamamlanacak yeni konu kalmadıysa boş bir program
    // oluşturulmaz; ProgramStep.tsx zaten bu durumda butonu mesajla değiştirip
    // `onProgramOlustur`'u hiç çağırmıyor, bu erken dönüş çift bir güvenlik katmanı.
    if (uygunKonuKalmadiMi) return;
    setProgramOlusturmaHatasi(null);
    if (!user) {
      setProgramGenerated(true);
      setDbProgram(null);
      return;
    }
    setDbProgram(null);
    try {
      if (activeProgramId) {
        await studyProgramService.archiveProgram(activeProgramId);
      }
      const sonuc = await studyProgramService.createProgram({
        userId: user.id,
        track,
        dailyHours,
        examDate: examDateStr,
        kaynakGirdi: null,
        gunler: haftalikProgramLive,
        baslangicTarihi: new Date(),
        name: programAdi,
      });
      setDbProgram(sonuc);
      setProgramGenerated(true);
    } catch (err) {
      console.error("Program kaydedilemedi:", err);
      setProgramOlusturmaHatasi("Program oluşturulamadı — bağlantı sorunu olabilir, lütfen tekrar dene.");
    }
  }

  /**
   * Aktif programı (hangi modda üretilmiş olursa olsun — akıllı ya da manuel, ikisi de
   * aynı `study_programs` satırı) kalıcı olarak siler (`deleteProgram`, cascade ile
   * günler/görevler de gider — bkz. migrations/0013). Silme ONAYLANMADAN çalışmaz (`window.confirm`
   * — geri alınamaz bir işlem). Başarılı olursa ekran "Program oluştur" haline döner
   * (`programGenerated(false)`, `dbProgram(null)`); mod seçim ekranına dönmez, kullanıcı
   * aynı modda kalıp isterse hemen yeni bir program oluşturabilir.
   */
  async function handleProgramSil() {
    if (!dbProgram || programSiliniyor) return;
    if (!window.confirm("Bu programı ve tüm günlerini/görevlerini kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.")) return;
    setProgramSiliniyor(true);
    try {
      await studyProgramService.deleteProgram(dbProgram.program.id);
      setDbProgram(null);
      setProgramGenerated(false);
    } catch (err) {
      console.error("Program silinemedi:", err);
    } finally {
      setProgramSiliniyor(false);
    }
  }

  /** FAZ 6.3 — mod seçim ekranından "Akıllı Koç Programı" seçilince: mevcut sihirbaz (adım 1) HİÇ değişmeden başlar. */
  function secAkilliMod() {
    setProgramModu("akilli");
  }

  /** FAZ 6.3 — mod seçim ekranından "Kendi Programımı Oluştur" seçilince: boş bir taslak haftayla başlar. */
  function secManuelMod() {
    setManuelGunler(bosHaftaOlustur(new Date()));
    setProgramModu("manuel");
  }

  /**
   * FAZ 6.3 — manuel taslağa (henüz DB'ye yazılmamış, sadece local state) bir görev ekler.
   * `section`/`subjectKey`/`topic` opsiyonel — kullanıcı ManuelProgramOlustur.tsx'teki ders/konu
   * seçiciden bir konu seçtiyse dolu gelir (FAZ 6.1'deki aynı seçici mantığı), yoksa hepsi null.
   */
  function manuelTaslagaGorevEkle(
    gunIndex: number,
    girdi: { label: string; dakika: number; tur: ManuelGorevTuru; section?: "TYT" | "AYT" | null; subjectKey?: string | null; topic?: string | null }
  ) {
    if (!manuelGorevGecerliMi(girdi)) return;
    setManuelGunler((prev) =>
      prev.map((g, i) =>
        i === gunIndex
          ? {
              ...g,
              gorevler: [
                ...g.gorevler,
                {
                  label: girdi.label.trim(),
                  dakika: girdi.dakika,
                  tur: girdi.tur,
                  section: girdi.section ?? null,
                  subjectKey: girdi.subjectKey ?? null,
                  topic: girdi.topic ?? null,
                },
              ],
            }
          : g
      )
    );
  }

  /** FAZ 6.3 — manuel taslaktan bir görevi (kendi index'iyle) siler. */
  function manuelTaslaktanGorevSil(gunIndex: number, gorevIndex: number) {
    setManuelGunler((prev) => prev.map((g, i) => (i === gunIndex ? { ...g, gorevler: g.gorevler.filter((_, gi) => gi !== gorevIndex) } : g)));
  }

  /**
   * FAZ 6.3 — "Program Kaydet": `createManualProgram` (studyProgramService.ts) ile
   * `study_programs`/`study_days`/`study_tasks` kaydedilir — TIPKI `handleProgramOlustur`
   * gibi (varsa önceki aktif program önce arşivlenir, tek-aktif-program kuralı). Misafir
   * kullanıcı için no-op (bu özellik giriş gerektirir — buton zaten UI'da disabled olur).
   * Kayıt sonrası `dbProgram` dolduğu için ProgramStep aynı FAZ 6.1 düzenleme araçlarıyla
   * (taşı/sil/ekle/süre) hemen kullanılabilir hale gelir — ayrı bir kod yolu YOK, ikisi de
   * aynı `ProgramAgaci`/`haftalikProgram` üzerinden çalışır.
   */
  async function handleManuelProgramKaydet() {
    if (!user || manuelKaydediliyor) return;
    setManuelKaydediliyor(true);
    setProgramOlusturmaHatasi(null);
    try {
      if (activeProgramId) {
        await studyProgramService.archiveProgram(activeProgramId);
      }
      const sonuc = await studyProgramService.createManualProgram({
        userId: user.id,
        track,
        dailyHours,
        examDate: examDateStr,
        baslangicTarihi: new Date(),
        gunler: manuelGunler,
        name: programAdi,
      });
      setDbProgram(sonuc);
      setProgramGenerated(true);
    } catch (err) {
      console.error("Manuel program kaydedilemedi:", err);
      setProgramOlusturmaHatasi("Program kaydedilemedi — bağlantı sorunu olabilir, lütfen tekrar dene.");
    } finally {
      setManuelKaydediliyor(false);
    }
  }

  /**
   * FAZ 4.3 — bir görevin checkbox'ına tıklanınca çağrılır. Sadece `study_tasks.durum`
   * değişir; `topic_progress`'e (konu bazlı ilerleme) KESİNLİKLE dokunmaz — bu iki sistem
   * bağımsız. Optimistic: local state ANINDA güncellenir (bkz. useTopicProgress.ts'teki
   * cycleStatus ile aynı konvansiyon), DB çağrısı arka planda gider; başarısız olursa
   * local state eski durumuna geri alınır ve hata konsola yazılır.
   */
  async function handleGorevDurumDegistir(taskId: string) {
    if (!dbProgram) return;
    const gorev = dbProgram.tasks.find((t) => t.id === taskId);
    if (!gorev) return;
    const eskiDurum = gorev.durum;
    const yeniDurum: StudyDurumDb = eskiDurum === "tamamlandi" ? "bekliyor" : "tamamlandi";

    setDbProgram((prev) =>
      prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, durum: yeniDurum } : t)) } : prev
    );

    try {
      await studyProgramService.updateTaskStatus(taskId, yeniDurum);
    } catch (err) {
      setDbProgram((prev) =>
        prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, durum: eskiDurum } : t)) } : prev
      );
      console.error("Görev durumu güncellenemedi:", err);
    }
  }

  /**
   * FAZ 4.4 — "Bugünü Bitirdim": bugünün HENÜZ tamamlanmamış görevlerini toplu
   * `tamamlandi` yapar, günün kendisini `tamamlandi` işaretler. YENİDEN PLANLAMA
   * YAPILMAZ — haftanın geri kalanı zaten olduğu gibi geçerli. Optimistic: `dbProgram`
   * anında güncellenir, hata olursa TAMAMI (öncesi snapshot) geri alınır.
   */
  async function handleBugunuBitirdim() {
    if (!dbProgram || gunAksiyonuSurüyor) return;
    const bugunIndex = bugununIndexiniBul(dbProgram.days, new Date());
    if (bugunIndex < 0) return;
    const bugununGunu = dbProgram.days[bugunIndex];
    const onceki = dbProgram;

    setGunAksiyonuSurüyor(true);
    setDbProgram({
      ...onceki,
      days: onceki.days.map((d) => (d.id === bugununGunu.id ? { ...d, durum: "tamamlandi" } : d)),
      tasks: onceki.tasks.map((t) => (t.day_id === bugununGunu.id ? { ...t, durum: "tamamlandi" } : t)),
    });

    try {
      await studyProgramService.bulkCompleteTasks(bugununGunu.id);
      await studyProgramService.updateDayStatus(bugununGunu.id, "tamamlandi");
    } catch (err) {
      setDbProgram(onceki);
      console.error("Bugünü Bitirdim işlemi başarısız:", err);
    } finally {
      setGunAksiyonuSurüyor(false);
    }
  }

  /**
   * FAZ 4.4 — "Bugünü Yapamadım": bugünü `atlanildi` işaretler (görevlerine DOKUNMAZ —
   * kısmi ilerteme kaybolmasın), sonra haftanın KALAN uygun günlerini (bkz.
   * programReplanner.ts: tarih > bugün, durum='bekliyor', hiçbir görevi tamamlanmamış)
   * `buildWeeklyProgram`'ı (TEK, değişmemiş plan üreticisi) yeni bir `dailyHours` ile
   * yeniden çalıştırarak günceller. Bugüne ASLA yeni görev üretilmez, geçmiş günlere
   * dokunulmaz, önden tamamlanmış gelecek günler korunur (programReplanner.ts'in
   * kendi garantisi). Optimistic: hem gün durumu hem yeniden yazılan günler/görevler
   * anında local'e yansır (geçici id'lerle); DB'den gerçek satırlar dönünce ONLARLA
   * değiştirilir; herhangi bir adım başarısız olursa TAMAMI öncesi hâline döner.
   */
  async function handleBugunuYapamadim() {
    if (!dbProgram || gunAksiyonuSurüyor) return;
    const bugunIndex = bugununIndexiniBul(dbProgram.days, new Date());
    if (bugunIndex < 0) return;
    const bugununGunu = dbProgram.days[bugunIndex];
    const onceki = dbProgram;

    const yenidenYazilacaklar = yenidenPlanlamaHesapla(
      planWithRemainingMinutes,
      weeklyDenemeSayisi,
      dailyHours,
      okulaGidiyor,
      yanlisGorevleri,
      onceki.days,
      onceki.tasks,
      new Date()
    );
    const yeniPlanByDayId = new Map(yenidenYazilacaklar.map((p) => [p.dayId, p]));

    setGunAksiyonuSurüyor(true);
    setDbProgram({
      ...onceki,
      days: onceki.days.map((d) => {
        if (d.id === bugununGunu.id) return { ...d, durum: "atlanildi" };
        const yeniPlan = yeniPlanByDayId.get(d.id);
        return yeniPlan ? { ...d, gun_turu: yeniPlan.gunTuru, butce_dakika: yeniPlan.butceDakika } : d;
      }),
      tasks: [
        ...onceki.tasks.filter((t) => !yeniPlanByDayId.has(t.day_id)),
        ...yenidenYazilacaklar.flatMap((p) =>
          p.gorevler.map((g, sira) => ({
            id: `optimistic-${p.dayId}-${sira}`,
            day_id: p.dayId,
            sira,
            label: g.label,
            dakika: g.dakika,
            section: null,
            subject_key: null,
            topic: null,
            tur: null,
            durum: "bekliyor" as StudyDurumDb,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }))
        ),
      ],
    });

    try {
      await studyProgramService.updateDayStatus(bugununGunu.id, "atlanildi");
      const yeniTasksNested = await Promise.all(
        yenidenYazilacaklar.map((p) => studyProgramService.replaceDayTasks(p.dayId, p.gunTuru, p.butceDakika, p.gorevler))
      );
      const yeniTasksFlat = yeniTasksNested.flat();
      setDbProgram((prev) =>
        prev ? { ...prev, tasks: [...prev.tasks.filter((t) => !yeniPlanByDayId.has(t.day_id)), ...yeniTasksFlat] } : prev
      );
    } catch (err) {
      setDbProgram(onceki);
      console.error("Bugünü Yapamadım işlemi başarısız:", err);
    } finally {
      setGunAksiyonuSurüyor(false);
    }
  }

  /**
   * FAZ 6.1 — bir görevi başka bir güne taşır. Tamamlanan görevler taşınamaz (bkz.
   * `programEditor.gorevTasinabilirMi` — UI de zaten bu koşulda kontrolü devre dışı
   * bırakır, burada yine kontrol edilir). Kaynak günün sıra boşluğu `siraNumaralariniYenidenHesapla`
   * ile kapatılır; hedef günde eklenen son sıraya (`sonrakiSiraDegeri`) eklenir — hiçbir
   * ekstra DB okuması yapılmadan, zaten elde olan `dbProgram.tasks` üzerinden hesaplanır.
   * Optimistic: local state anında güncellenir, hata olursa TAMAMI geri alınır.
   */
  async function handleGorevTasi(taskId: string, hedefDayId: string) {
    if (!dbProgram || gorevAksiyonuSurüyor) return;
    const gorev = dbProgram.tasks.find((t) => t.id === taskId);
    if (!gorev || gorev.day_id === hedefDayId || !gorevTasinabilirMi(gorev.durum)) return;
    const onceki = dbProgram;

    const hedefGununGorevleri = onceki.tasks.filter((t) => t.day_id === hedefDayId);
    const yeniSira = sonrakiSiraDegeri(hedefGununGorevleri);
    const kaynakGununKalanGorevleri = onceki.tasks.filter((t) => t.day_id === gorev.day_id && t.id !== taskId);
    const kaynakSiraGuncellemeleri = siraNumaralariniYenidenHesapla(kaynakGununKalanGorevleri);
    const kaynakSiraMap = new Map(kaynakSiraGuncellemeleri.map((g) => [g.id, g.sira]));

    setGorevAksiyonuSurüyor(true);
    setDbProgram({
      ...onceki,
      tasks: onceki.tasks.map((t) => {
        if (t.id === taskId) return { ...t, day_id: hedefDayId, sira: yeniSira };
        const yeniSiraDegeri = kaynakSiraMap.get(t.id);
        return yeniSiraDegeri !== undefined ? { ...t, sira: yeniSiraDegeri } : t;
      }),
    });

    try {
      await studyProgramService.moveTask(taskId, hedefDayId, yeniSira);
      if (kaynakSiraGuncellemeleri.length > 0) {
        await studyProgramService.updateTaskSiralari(kaynakSiraGuncellemeleri);
      }
    } catch (err) {
      setDbProgram(onceki);
      console.error("Görev taşınamadı:", err);
    } finally {
      setGorevAksiyonuSurüyor(false);
    }
  }

  /**
   * FAZ 6.1 — bir görevi kalıcı olarak siler, günün sıra boşluğunu kapatır. Optimistic
   * güncelleme + hata durumunda tam geri alma, diğer FAZ 6.1 handler'larıyla aynı desen.
   */
  async function handleGorevSil(taskId: string) {
    if (!dbProgram || gorevAksiyonuSurüyor) return;
    const gorev = dbProgram.tasks.find((t) => t.id === taskId);
    if (!gorev) return;
    const onceki = dbProgram;

    const kalanGununGorevleri = onceki.tasks.filter((t) => t.day_id === gorev.day_id && t.id !== taskId);
    const siraGuncellemeleri = siraNumaralariniYenidenHesapla(kalanGununGorevleri);
    const siraMap = new Map(siraGuncellemeleri.map((g) => [g.id, g.sira]));

    setGorevAksiyonuSurüyor(true);
    setDbProgram({
      ...onceki,
      tasks: onceki.tasks.filter((t) => t.id !== taskId).map((t) => {
        const yeniSiraDegeri = siraMap.get(t.id);
        return yeniSiraDegeri !== undefined ? { ...t, sira: yeniSiraDegeri } : t;
      }),
    });

    try {
      await studyProgramService.deleteTask(taskId);
      if (siraGuncellemeleri.length > 0) {
        await studyProgramService.updateTaskSiralari(siraGuncellemeleri);
      }
    } catch (err) {
      setDbProgram(onceki);
      console.error("Görev silinemedi:", err);
    } finally {
      setGorevAksiyonuSurüyor(false);
    }
  }

  /**
   * FAZ 6.1 — kullanıcının bir güne manuel görev eklemesi. `section`/`subject_key`/`topic`
   * OPSİYONEL: kullanıcı ProgramStep.tsx'teki ders/konu seçiciden bir konu seçtiyse dolu gelir,
   * tamamen serbest başlıkta hepsi null kalır (bkz. programPersistence.ts'teki bilinen sınırlama
   * — SADECE bu durumda geçerli). Geçici (`optimistic-`) id ile anında listeye eklenir, DB'den
   * dönen gerçek satırla değiştirilir — `handleBugunuYapamadim`'deki aynı desen.
   */
  async function handleGorevEkle(
    dayId: string,
    girdi: { label: string; dakika: number; tur: ManuelGorevTuru; section?: "TYT" | "AYT" | null; subjectKey?: string | null; topic?: string | null }
  ) {
    if (!dbProgram || gorevAksiyonuSurüyor || !manuelGorevGecerliMi(girdi)) return;
    const onceki = dbProgram;
    const gununGorevleri = onceki.tasks.filter((t) => t.day_id === dayId);
    const yeniSira = sonrakiSiraDegeri(gununGorevleri);
    const gecidiId = `optimistic-yeni-${dayId}-${yeniSira}`;
    const simdi = new Date().toISOString();
    const optimistikGorev: StudyTaskRow = {
      id: gecidiId,
      day_id: dayId,
      sira: yeniSira,
      label: girdi.label,
      dakika: girdi.dakika,
      section: girdi.section ?? null,
      subject_key: girdi.subjectKey ?? null,
      topic: girdi.topic ?? null,
      tur: girdi.tur,
      durum: "bekliyor",
      created_at: simdi,
      updated_at: simdi,
    };

    setGorevAksiyonuSurüyor(true);
    setDbProgram({ ...onceki, tasks: [...onceki.tasks, optimistikGorev] });

    try {
      const eklenen = await studyProgramService.addTask(dayId, {
        label: girdi.label,
        dakika: girdi.dakika,
        tur: girdi.tur,
        sira: yeniSira,
        section: girdi.section,
        subjectKey: girdi.subjectKey,
        topic: girdi.topic,
      });
      setDbProgram((prev) => (prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === gecidiId ? eklenen : t)) } : prev));
    } catch (err) {
      setDbProgram(onceki);
      console.error("Görev eklenemedi:", err);
    } finally {
      setGorevAksiyonuSurüyor(false);
    }
  }

  /**
   * FAZ 6.1 — bir görevin süresini düzenler. Checkbox toggle'ıyla (`handleGorevDurumDegistir`)
   * aynı hafiflikte — `gorevAksiyonuSurüyor` bayrağını KULLANMAZ (taşı/sil/ekle gibi
   * yapısal değişiklikler değil, tek alan güncellemesi; buton kilitlenmesi gerekmez).
   */
  async function handleGorevSuresiDuzenle(taskId: string, yeniDakika: number) {
    if (!dbProgram || yeniDakika <= 0) return;
    const gorev = dbProgram.tasks.find((t) => t.id === taskId);
    if (!gorev || gorev.dakika === yeniDakika) return;
    const eskiDakika = gorev.dakika;
    const onceki = dbProgram;

    setDbProgram({ ...onceki, tasks: onceki.tasks.map((t) => (t.id === taskId ? { ...t, dakika: yeniDakika } : t)) });

    try {
      await studyProgramService.updateTaskDuration(taskId, yeniDakika);
    } catch (err) {
      setDbProgram((prev) => (prev ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, dakika: eskiDakika } : t)) } : prev));
      console.error("Görev süresi güncellenemedi:", err);
    }
  }

  function goNext() {
    const n = Math.min(4, step + 1);
    setStep(n);
    setMaxReached((m) => Math.max(m, n));
  }

  function resetNetler() {
    setTyt({ turkce: "", sosyal1: "", matematik: "", fen: "" });
    setAyt({});
    setTytTarget({});
    setAytTarget({});
    if (user) netEntriesService.deleteAll(user.id).catch((err) => console.error("Netler silinemedi:", err));
  }

  return {
    step,
    setStep,
    maxReached,
    track,
    setTrack,
    tyt,
    setTyt,
    ayt,
    setAyt,
    tytTarget,
    setTytTarget,
    aytTarget,
    setAytTarget,
    dailyHours,
    setDailyHours,
    examDateStr,
    setExamDate,
    examDateGecmiste,
    diplomaNotuStr,
    setDiplomaNotuStr,
    dahaOnceYerlesti,
    setDahaOnceYerlesti,
    netAktarimiAktif,
    setNetAktarimiAktif,
    programGenerated,
    setProgramGenerated,
    dbProgram,
    haftalikProgram,
    isLoggedIn,
    programModu,
    setProgramModu,
    secAkilliMod,
    secManuelMod,
    manuelGunler,
    manuelTaslagaGorevEkle,
    manuelTaslaktanGorevSil,
    handleManuelProgramKaydet,
    manuelKaydediliyor,
    programOlusturmaHatasi,
    programAdi,
    setProgramAdi,
    handleProgramOlustur,
    handleProgramSil,
    programSiliniyor,
    handleGorevDurumDegistir,
    handleBugunuBitirdim,
    handleBugunuYapamadim,
    gunAksiyonuSurüyor,
    handleGorevTasi,
    handleGorevSil,
    handleGorevEkle,
    handleGorevSuresiDuzenle,
    gorevAksiyonuSurüyor,
    getStatus,
    cycleStatus,
    subjectProgress,
    aytSubjects,
    tytNet,
    tytTotal,
    aytNet,
    aytTotal,
    hasTargets,
    hamPuan,
    obpKatkisi,
    yerlestirmePuani,
    approxRanking,
    approxYerlestirmeRanking,
    approxTargetRanking,
    approxTargetYerlestirmeRanking,
    havuz,
    allFilled,
    priority,
    strong,
    priorityKeys,
    planList,
    dersKonuSecicileri,
    oncelikYolu,
    setOncelikYolu,
    detayliDurumlar,
    setDersDurumu,
    toggleEksikKonu,
    plan: planWithKilit,
    konuOzeti,
    uygunKonuKalmadiMi,
    siraliUyari,
    weeklyDenemeSayisi,
    weeklyDenemeSayisiHesaplanan,
    denemeGerekce,
    konuOrani,
    reduceDenemeSayisi,
    okulaGidiyor,
    setOkulaGidiyor,
    hedefBolum,
    hedefUyari,
    applyHedefBolum,
    isYanlis,
    toggleYanlis,
    yanlisGorevleri,
    goNext,
    resetNetler,
    isim,
  };
}
