import { SURE_SABITLERI, DENEME_SURESI_DK } from "@/constants/sureConfig";
import { estimateTopicDuration } from "@/utils/topicDurations";

export type HaftalikGunTuru = "calisma" | "deneme" | "tekrar";

export interface HaftalikGorev {
  label: string;
  dakika: number;
}

export interface HaftalikGun {
  gun: string;
  tur: HaftalikGunTuru;
  haftaSonu: boolean;
  gorevler: HaftalikGorev[];
  toplamDakika: number;
  butceDakika: number;
  asimVarMi: boolean;
}

export interface AylikHafta {
  haftaNo: number;
  toplamDakika: number;
  butceDakika: number;
  asimliGunSayisi: number;
  oneCikanKonular: string[];
}

interface PlanTopicLike {
  topic: string;
  subjectKey: string;
}

interface PlanSubjectLike {
  key: string;
  label: string;
  section: "TYT" | "AYT";
  daysAllocated: number;
  /** Kalan konuların tahmini toplam çalışma süresi (dakika) — bkz. utils/topicDurations.ts. */
  remainingMinutes: number;
  /** Öncelik sırasına göre kalan konular — günlere bunlardan gerçek isimler dağıtılır. */
  remainingTopics: PlanTopicLike[];
}

const GUNLER = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
/** Cumartesi(5)/Pazar(6) — "okula gidiyorum" işaretliyse tam süreli denemeler sadece bu günlere yerleşir. */
const HAFTA_SONU_IDX = [5, 6];

function saatToDk(saat: number) {
  return Math.round(saat * 60);
}

type GorevTuru = "video" | "soru";

/**
 * Bir konunun video ya da soru-çözümü parçasının kendi süresi (saniye) — konu
 * bitirme planındaki gerçek tahminden (bkz. utils/topicDurations.ts).
 */
function gorevSuresiSn(subj: PlanSubjectLike, topicIdx: number, tur: GorevTuru): number {
  const t = subj.remainingTopics[topicIdx];
  const sure = estimateTopicDuration(subj.section, t.subjectKey, t.topic);
  return tur === "video" ? sure.videoSaniye : sure.soruCozumSaniye;
}

/**
 * `baslangicTopicIdx`/`baslangicTur`'dan (dahil) başlayarak süresi 0 olmayan bir
 * sonraki görevi bulur — sırayla video → soru → bir sonraki konunun videosu diye
 * ilerler. Süresi 0 olan parçalar (ör. eşleşme bulunamadığı için soruCozumSaniye=0)
 * atlanır ki boş bir "0 dakika" görevi hiç üretilmesin.
 */
function sonrakiGecerliGorev(
  subj: PlanSubjectLike,
  baslangicTopicIdx: number,
  baslangicTur: GorevTuru
): { topicIdx: number; tur: GorevTuru } | null {
  let topicIdx = baslangicTopicIdx;
  let tur = baslangicTur;
  while (topicIdx < subj.remainingTopics.length) {
    if (gorevSuresiSn(subj, topicIdx, tur) > 0) return { topicIdx, tur };
    if (tur === "video") tur = "soru";
    else {
      tur = "video";
      topicIdx++;
    }
  }
  return null;
}

interface KonuIlerlemeDurumu {
  topicIdx: number;
  tur: GorevTuru;
  /** Bu görevden kalan (henüz bir güne yerleştirilmemiş) süre — saniye. Bir günün
   * bütçesi bu görevin tamamını karşılamıyorsa görev BÖLÜNÜR: o gün bütçe kadarı
   * yerleştirilir, kalanSaniye azaltılır; tükenince bir sonraki göreve geçilir. */
  kalanSaniye: number;
}

/**
 * O günkü "konu çalışması" bloğuna, dersin kalan-konu kuyruğundan (öncelik sırasına
 * göre) günün bütçesine sığacak kadar görev seçer — kuyruk `konuKuyrukIndex` üzerinden
 * derse özel, video/soru-çözümü GRANÜLERLİĞİNDE ilerler (haftalar arasında da; bkz.
 * `buildMonthlyProgram`, aynı Map birden fazla haftalık çağrıya taşınır).
 *
 * Günlük bütçe, o anki görevin TAMAMINI karşılamıyorsa görev BÖLÜNÜR: bugün bütçe
 * kadarı yerleştirilir (ör. "konu videosu — devamı, 45 dk"), kalanı bir sonraki güne
 * (aynı derse denk gelen) taşınır — hiçbir zaman günün bütçesinden fazla eklenmez ve
 * hiçbir konu, tek başına büyük diye tamamen atlanmaz ya da zorla tek güne sığdırılmaz.
 */
function konuBlokGorevleri(
  subj: PlanSubjectLike,
  konuDk: number,
  konuKuyrukIndex: Map<string, KonuIlerlemeDurumu>
): { gorevler: HaftalikGorev[]; konular: string[] } {
  const topics = subj.remainingTopics;
  if (topics.length === 0) return { gorevler: [{ label: `${subj.label} — konu çalışması`, dakika: konuDk }], konular: [] };

  let durum = konuKuyrukIndex.get(subj.key);
  if (!durum || durum.topicIdx >= topics.length) {
    const ilk = sonrakiGecerliGorev(subj, 0, "video");
    if (!ilk) return { gorevler: [], konular: [] };
    durum = { topicIdx: ilk.topicIdx, tur: ilk.tur, kalanSaniye: gorevSuresiSn(subj, ilk.topicIdx, ilk.tur) };
  }

  const gorevler: HaftalikGorev[] = [];
  const konularSet = new Set<string>();
  let kalanBudgetSn = Math.max(0, konuDk) * 60;

  while (kalanBudgetSn > 0 && durum.topicIdx < topics.length) {
    const tamSureSn = gorevSuresiSn(subj, durum.topicIdx, durum.tur);
    const devamMi = durum.kalanSaniye < tamSureSn - 0.5;
    const alinacakSn = Math.min(durum.kalanSaniye, kalanBudgetSn);
    if (alinacakSn <= 0) break;

    const dakika = Math.round(alinacakSn / 60);
    if (dakika > 0) {
      const t = topics[durum.topicIdx];
      const turEtiketi = durum.tur === "video" ? "konu videosu" : "soru çözümü";
      gorevler.push({ label: `${subj.label} — ${t.topic} (${turEtiketi}${devamMi ? ", devamı" : ""})`, dakika });
      konularSet.add(t.topic);
    }

    kalanBudgetSn -= alinacakSn;
    durum.kalanSaniye -= alinacakSn;

    if (durum.kalanSaniye <= 0.5) {
      const sonraki: { topicIdx: number; tur: GorevTuru } | null =
        durum.tur === "video"
          ? sonrakiGecerliGorev(subj, durum.topicIdx, "soru")
          : sonrakiGecerliGorev(subj, durum.topicIdx + 1, "video");
      if (!sonraki) {
        durum = { topicIdx: topics.length, tur: "video", kalanSaniye: 0 };
        break;
      }
      durum = { topicIdx: sonraki.topicIdx, tur: sonraki.tur, kalanSaniye: gorevSuresiSn(subj, sonraki.topicIdx, sonraki.tur) };
    }
  }

  konuKuyrukIndex.set(subj.key, durum);
  return { gorevler, konular: [...konularSet] };
}

/**
 * Konu bitirme planını (bkz. useKocProgramiState'teki `plan`) basılabilir, süreli bir
 * haftalık çizelgeye çevirir. Pazar hep genel tekrar günü (üzerine deneme yerleşmediyse);
 * deneme günleri "okula gidiyorum" işaretliyse sadece hafta sonuna (fazlası Cumartesi'ye
 * yığılır), değilse haftaya eşit aralıklı yerleştirilir; kalan günlere en çok gün ayrılan
 * dersten başlayarak dönüşümlü ders atanır. Her görevin dakikası günlük bütçeye göre
 * ölçeklenir (bkz. constants/sureConfig.ts) — bütçe küçükse görev sayısı azalır, büyükse
 * sadece konu çalışması uzar (soru sayısı şişirilmez).
 *
 * `konuKuyrukIndex`/`rotasyonState` dışarıdan verilirse (bkz. `buildMonthlyProgram`) konu
 * kuyruğu ve ders dönüşümü bu haftanın bittiği yerden değil, verilen imleçten devam eder —
 * böylece art arda birden fazla hafta üretilebilir. Tek haftalık kullanım (bkz.
 * `buildWeeklyProgram`) için bu iki state her zaman sıfırdan başlar.
 */
function buildWeekDays(
  plan: PlanSubjectLike[],
  weeklyDenemeSayisi: number,
  dailyHours: number,
  okulaGidiyor: boolean,
  yanlisGorevleri: HaftalikGorev[],
  konuKuyrukIndex: Map<string, KonuIlerlemeDurumu>,
  rotasyonState: { imlec: number },
  konuAccumulator?: Set<string>
): HaftalikGun[] {
  const denemeCount = Math.max(0, weeklyDenemeSayisi);
  const denemeSlots: { gunIdx: number; tur: "TYT" | "AYT" }[] = [];

  if (okulaGidiyor) {
    for (let i = 0; i < denemeCount; i++) {
      const gunIdx = i < 2 ? HAFTA_SONU_IDX[i] : 5;
      denemeSlots.push({ gunIdx, tur: i % 2 === 0 ? "TYT" : "AYT" });
    }
  } else {
    const gunHavuzu = Math.min(6, denemeCount);
    for (let i = 0; i < gunHavuzu; i++) {
      denemeSlots.push({ gunIdx: 5 - Math.floor((i * 6) / gunHavuzu), tur: i % 2 === 0 ? "TYT" : "AYT" });
    }
    for (let i = gunHavuzu; i < denemeCount; i++) denemeSlots.push({ gunIdx: 5, tur: i % 2 === 0 ? "TYT" : "AYT" });
  }

  const denemeByGun = new Map<number, { tur: "TYT" | "AYT" }[]>();
  for (const slot of denemeSlots) {
    const arr = denemeByGun.get(slot.gunIdx) ?? [];
    arr.push({ tur: slot.tur });
    denemeByGun.set(slot.gunIdx, arr);
  }

  const rotation = plan.filter((p) => p.daysAllocated > 0);

  function butceFor(gunIdx: number): number {
    const haftaSonu = HAFTA_SONU_IDX.includes(gunIdx);
    const saat = haftaSonu && okulaGidiyor ? dailyHours * SURE_SABITLERI.haftaSonuKatsayisi : dailyHours;
    return saatToDk(saat);
  }

  return GUNLER.map((gun, i): HaftalikGun => {
    const haftaSonu = HAFTA_SONU_IDX.includes(i);
    const butceDakika = butceFor(i);
    const denemeler = denemeByGun.get(i);

    if (denemeler) {
      const gorevler: HaftalikGorev[] = [];
      for (const d of denemeler) {
        gorevler.push({ label: `Tam süreli ${d.tur} denemesi çöz`, dakika: DENEME_SURESI_DK[d.tur] });
        gorevler.push({ label: "Deneme analizi + yanlış analizi", dakika: SURE_SABITLERI.denemeAnaliziDk });
      }
      const toplamDakika = gorevler.reduce((s, g) => s + g.dakika, 0);
      return { gun, tur: "deneme", haftaSonu, gorevler, toplamDakika, butceDakika, asimVarMi: toplamDakika > butceDakika };
    }

    if (i === 6) {
      const dakika = Math.min(SURE_SABITLERI.tekrarGunuDk, butceDakika) || SURE_SABITLERI.tekrarGunuDk;
      const gorevler: HaftalikGorev[] = [{ label: "Genel tekrar + bu haftanın yanlışlarını gözden geçir", dakika }, ...yanlisGorevleri];
      const toplamDakika = gorevler.reduce((s, g) => s + g.dakika, 0);
      return { gun, tur: "tekrar", haftaSonu, gorevler, toplamDakika, butceDakika, asimVarMi: toplamDakika > butceDakika };
    }

    const { konuCalismaTabanDk, konuCalismaMaksDk, paragrafProblemDk, minGorevDk } = SURE_SABITLERI;
    const includeParagraf = butceDakika >= minGorevDk + paragrafProblemDk;
    const konuBudget = includeParagraf ? butceDakika - paragrafProblemDk : butceDakika;

    const gorevler: HaftalikGorev[] = [];

    if (rotation.length === 0) {
      gorevler.push({ label: "Genel çalışma", dakika: Math.max(minGorevDk, konuBudget) });
    } else {
      // Bütçeyi tek derse "doldurmak" yerine (o dersin gerçekte o kadar
      // konusu olmayabilir), gün içinde sırayla birden fazla derse yer
      // açıyoruz: her ders önce kendi gerçek günlük ihtiyacını (kalan konu
      // süresi / kalan gün) alır, bütçede hâlâ boşluk kalırsa seçilen
      // derslere maks sınırına kadar ek süre paylaştırılır.
      const secimler: { subj: PlanSubjectLike; dakika: number }[] = [];
      let kullanilan = 0;
      let denenenSayisi = 0;
      while (kullanilan < konuBudget && denenenSayisi < rotation.length) {
        const subj = rotation[rotasyonState.imlec % rotation.length];
        rotasyonState.imlec++;
        denenenSayisi++;
        const gercekTabanDk =
          subj.daysAllocated > 0 && subj.remainingMinutes > 0 ? subj.remainingMinutes / subj.daysAllocated : konuCalismaTabanDk;
        const idealDk = Math.min(konuCalismaMaksDk, Math.max(minGorevDk, gercekTabanDk));
        const kalan = konuBudget - kullanilan;
        if (kalan < minGorevDk) break;
        const dakika = Math.min(idealDk, kalan);
        secimler.push({ subj, dakika });
        kullanilan += dakika;
      }

      let bosluk = konuBudget - kullanilan;
      if (bosluk >= minGorevDk && secimler.length > 0) {
        for (const s of secimler) {
          if (bosluk < minGorevDk) break;
          const ekstraKapasite = konuCalismaMaksDk - s.dakika;
          if (ekstraKapasite <= 0) continue;
          const pay = Math.min(ekstraKapasite, bosluk);
          s.dakika += pay;
          bosluk -= pay;
        }
      }

      for (const s of secimler) {
        const { gorevler: konuGorevleri, konular } = konuBlokGorevleri(s.subj, s.dakika, konuKuyrukIndex);
        gorevler.push(...konuGorevleri);
        if (konuAccumulator) for (const k of konular) konuAccumulator.add(`${s.subj.label}: ${k}`);
      }
    }

    if (includeParagraf) gorevler.push({ label: "30 Paragraf + 20 Problem", dakika: paragrafProblemDk });

    const toplamDakika = gorevler.reduce((s, g) => s + g.dakika, 0);
    return { gun, tur: "calisma", haftaSonu, gorevler, toplamDakika, butceDakika, asimVarMi: toplamDakika > butceDakika };
  });
}

export function buildWeeklyProgram(
  plan: PlanSubjectLike[],
  weeklyDenemeSayisi: number,
  dailyHours: number,
  okulaGidiyor: boolean,
  yanlisGorevleri: HaftalikGorev[] = []
): HaftalikGun[] {
  return buildWeekDays(plan, weeklyDenemeSayisi, dailyHours, okulaGidiyor, yanlisGorevleri, new Map(), { imlec: 0 });
}

/**
 * "Aylık" görünüm için: aynı haftalık üretim mantığını (bkz. `buildWeekDays`) art arda
 * `haftaSayisi` kere çalıştırır — konu kuyruğu ve ders-dönüşüm imleci haftalar arasında
 * TAŞINIR, yani 2. hafta 1. haftanın bıraktığı konudan devam eder (aynı haftayı 4 kere
 * göstermez). Her hafta için günlere inmeden bir özet döner: toplam/bütçe dakika, kaç
 * günde aşım var, ve o hafta üzerinde çalışılan konuların kısa listesi. Bu SADECE bir
 * görüntüleme özeti — topic seçimi, süre ve öncelik hesabı `buildWeekDays`/`konuBlokGorevleri`
 * ile tamamen aynı; burada hesaplama mantığına dokunulmuyor.
 */
export function buildMonthlyProgram(
  plan: PlanSubjectLike[],
  weeklyDenemeSayisi: number,
  dailyHours: number,
  okulaGidiyor: boolean,
  yanlisGorevleri: HaftalikGorev[] = [],
  haftaSayisi = 4
): AylikHafta[] {
  const konuKuyrukIndex = new Map<string, KonuIlerlemeDurumu>();
  const rotasyonState = { imlec: 0 };
  const haftalar: AylikHafta[] = [];

  for (let h = 0; h < haftaSayisi; h++) {
    const konuEtiketleri = new Set<string>();
    const gunler = buildWeekDays(
      plan,
      weeklyDenemeSayisi,
      dailyHours,
      okulaGidiyor,
      yanlisGorevleri,
      konuKuyrukIndex,
      rotasyonState,
      konuEtiketleri
    );
    const toplamDakika = gunler.reduce((s, g) => s + g.toplamDakika, 0);
    const butceDakika = gunler.reduce((s, g) => s + g.butceDakika, 0);
    const asimliGunSayisi = gunler.filter((g) => g.asimVarMi).length;

    haftalar.push({ haftaNo: h + 1, toplamDakika, butceDakika, asimliGunSayisi, oneCikanKonular: [...konuEtiketleri].slice(0, 6) });
  }

  return haftalar;
}
