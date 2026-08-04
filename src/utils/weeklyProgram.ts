import { SURE_SABITLERI, DENEME_SURESI_DK } from "@/constants/sureConfig";
import { estimateTopicDuration, estimateTopicDifficulty } from "@/utils/topicDurations";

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

/**
 * Bir konunun toplam süresi (saniye) — konu bitirme planındaki gerçek
 * tahminden (bkz. utils/topicDurations.ts). Video/soru ayrımı yapılmıyor
 * (bkz. FAZ 2 notu: estimatedVideoMinutes/estimatedPracticeMinutes
 * eklenene kadar tek bir toplam süreyle çalışılıyor).
 */
function gorevSuresiSn(subj: PlanSubjectLike, topicIdx: number): number {
  const t = subj.remainingTopics[topicIdx];
  return estimateTopicDuration(subj.section, t.subjectKey, t.topic).toplamSaniye;
}

/**
 * difficulty (1-5) → kullanıcının GÜNLÜK ÇALIŞMA SÜRESİNİN (dailyHours) ne
 * kadarı TEK bir konuya ayrılabilir (oran, sabit dakika DEĞİL). Kolay bir
 * konu (d1) günün büyük bölümünü rahatça doldurup az günde biter; zor bir
 * konu (d5) aynı toplam süreye sahip olsa bile günden daha küçük bir PAY
 * alır — kalan otomatik ertesi güne taşınır. Oran kullanmamızın nedeni:
 * günde 2 saat çalışan biriyle günde 8 saat çalışan biri aynı zor konu için
 * aynı MUTLAK dakika tavanını almamalı — herkes kendi bütçesinin orantılı
 * bir dilimini alır (bkz. FAZ 2 refactor notu). Taban, `minGorevDk`'nin
 * altına düşüp anlamsız mikro-görevler üretmesin diye sınırlanır. Eşleşme
 * bulunamazsa difficulty=3 (nötr/orta) varsayılır.
 */
const ZORLUK_GUNLUK_ORANI: Record<number, number> = {
  1: 0.65,
  2: 0.55,
  3: 0.45,
  4: 0.35,
  5: 0.25,
};
const VARSAYILAN_ZORLUK_ORANI = ZORLUK_GUNLUK_ORANI[3];

function gunlukTopicTavaniSn(subj: PlanSubjectLike, topicIdx: number, dailyHours: number): number {
  const t = subj.remainingTopics[topicIdx];
  const zorluk = estimateTopicDifficulty(subj.section, t.subjectKey, t.topic) ?? 3;
  const oran = ZORLUK_GUNLUK_ORANI[zorluk] ?? VARSAYILAN_ZORLUK_ORANI;
  const tavanDk = Math.max(SURE_SABITLERI.minGorevDk, dailyHours * 60 * oran);
  return tavanDk * 60;
}

/**
 * `baslangicTopicIdx`'ten (dahil) başlayarak süresi 0 olmayan bir sonraki
 * konuyu bulur — süresi 0 olan konular (ör. eşleşme bulunamadığı için)
 * atlanır ki boş bir "0 dakika" görevi hiç üretilmesin.
 */
function sonrakiGecerliGorev(subj: PlanSubjectLike, baslangicTopicIdx: number): number | null {
  let topicIdx = baslangicTopicIdx;
  while (topicIdx < subj.remainingTopics.length) {
    if (gorevSuresiSn(subj, topicIdx) > 0) return topicIdx;
    topicIdx++;
  }
  return null;
}

interface KonuIlerlemeDurumu {
  topicIdx: number;
  /** Bu konudan kalan (henüz bir güne yerleştirilmemiş) süre — saniye. Bir günün
   * bütçesi konunun tamamını karşılamıyorsa görev BÖLÜNÜR: o gün bütçe kadarı
   * yerleştirilir, kalanSaniye azaltılır; tükenince bir sonraki konuya geçilir. */
  kalanSaniye: number;
}

/**
 * O günkü "konu çalışması" bloğuna, dersin kalan-konu kuyruğundan (öncelik sırasına
 * göre) günün bütçesine sığacak kadar görev seçer — kuyruk `konuKuyrukIndex` üzerinden
 * derse özel ilerler (haftalar arasında da; bkz. `buildMonthlyProgram`, aynı Map birden
 * fazla haftalık çağrıya taşınır).
 *
 * Günlük bütçe, o anki konunun TAMAMINI karşılamıyorsa görev BÖLÜNÜR: bugün bütçe
 * kadarı yerleştirilir (ör. "Fonksiyonlar — devamı, 45 dk"), kalanı bir sonraki güne
 * (aynı derse denk gelen) taşınır — hiçbir zaman günün bütçesinden fazla eklenmez ve
 * hiçbir konu, tek başına büyük diye tamamen atlanmaz ya da zorla tek güne sığdırılmaz.
 *
 * Ayrıca her konunun kendi `difficulty`'sine ve kullanıcının `dailyHours`'una göre
 * GÜNLÜK bir tavanı vardır (bkz. `gunlukTopicTavaniSn`): zor bir konu, günün geri
 * kalan bütçesi müsait olsa bile o gün için tavanına ulaşınca durur — kalan bütçe o
 * gün bu konuya verilmez, bir sonraki çağrıda (ertesi gün) aynı konudan devam edilir.
 * Böylece aynı toplam süre, zor konularda daha fazla güne yayılmış olur; kolay konular
 * (yüksek tavan) tek/az günde bitebilir — ve bu tavan kullanıcının günlük bütçesiyle
 * orantılı olduğu için 2 saatlik ile 8 saatlik kullanıcı aynı mutlak dakikaya
 * kilitlenmez. Bir konudan diğerine geçildiğinde tavan sıfırlanır — tavan kişiye
 * değil GÜNE-KONUYA özeldir.
 */
function konuBlokGorevleri(
  subj: PlanSubjectLike,
  konuDk: number,
  dailyHours: number,
  konuKuyrukIndex: Map<string, KonuIlerlemeDurumu>
): { gorevler: HaftalikGorev[]; konular: string[] } {
  const topics = subj.remainingTopics;
  if (topics.length === 0) return { gorevler: [{ label: `${subj.label} — konu çalışması`, dakika: konuDk }], konular: [] };

  let durum = konuKuyrukIndex.get(subj.key);
  if (!durum || durum.topicIdx >= topics.length) {
    const ilkIdx = sonrakiGecerliGorev(subj, 0);
    if (ilkIdx == null) return { gorevler: [], konular: [] };
    durum = { topicIdx: ilkIdx, kalanSaniye: gorevSuresiSn(subj, ilkIdx) };
  }

  const gorevler: HaftalikGorev[] = [];
  const konularSet = new Set<string>();
  let kalanBudgetSn = Math.max(0, konuDk) * 60;
  let tavanliTopicIdx = durum.topicIdx;
  let buGunBuKonuyaVerilenSn = 0;
  let topicTavanSn = gunlukTopicTavaniSn(subj, tavanliTopicIdx, dailyHours);

  while (kalanBudgetSn > 0 && durum.topicIdx < topics.length) {
    if (durum.topicIdx !== tavanliTopicIdx) {
      tavanliTopicIdx = durum.topicIdx;
      buGunBuKonuyaVerilenSn = 0;
      topicTavanSn = gunlukTopicTavaniSn(subj, tavanliTopicIdx, dailyHours);
    }
    const tavandaKalanSn = topicTavanSn - buGunBuKonuyaVerilenSn;
    if (tavandaKalanSn <= 0) break; // bu konu bugünkü zorluk tavanına ulaştı — kalanı ertesi güne

    const tamSureSn = gorevSuresiSn(subj, durum.topicIdx);
    const devamMi = durum.kalanSaniye < tamSureSn - 0.5;
    const alinacakSn = Math.min(durum.kalanSaniye, kalanBudgetSn, tavandaKalanSn);
    if (alinacakSn <= 0) break;

    const dakika = Math.round(alinacakSn / 60);
    if (dakika > 0) {
      const t = topics[durum.topicIdx];
      gorevler.push({ label: `${subj.label} — ${t.topic}${devamMi ? " (devamı)" : ""}`, dakika });
      konularSet.add(t.topic);
    }

    kalanBudgetSn -= alinacakSn;
    durum.kalanSaniye -= alinacakSn;
    buGunBuKonuyaVerilenSn += alinacakSn;

    if (durum.kalanSaniye <= 0.5) {
      const sonrakiIdx = sonrakiGecerliGorev(subj, durum.topicIdx + 1);
      if (sonrakiIdx == null) {
        durum = { topicIdx: topics.length, kalanSaniye: 0 };
        break;
      }
      durum = { topicIdx: sonrakiIdx, kalanSaniye: gorevSuresiSn(subj, sonrakiIdx) };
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

  // FAZ 7.2 — okula/derse gidiyorsa haftalık TOPLAM bütçe değişmez (7 × dailyHours saat),
  // sadece günlere dağılımı değişir: hafta içi düşer, hafta sonu artar (bkz.
  // constants/sureConfig.ts'teki 5×0.8 + 2×1.5 = 7 özdeşliği). Okula gitmiyorsa davranış
  // AYNEN eskisi gibi — her gün `dailyHours`.
  function butceFor(gunIdx: number): number {
    if (!okulaGidiyor) return saatToDk(dailyHours);
    const haftaSonu = HAFTA_SONU_IDX.includes(gunIdx);
    const katsayi = haftaSonu ? SURE_SABITLERI.haftaSonuKatsayisi : SURE_SABITLERI.haftaIciKatsayisi;
    return saatToDk(dailyHours * katsayi);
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
        const { gorevler: konuGorevleri, konular } = konuBlokGorevleri(s.subj, s.dakika, dailyHours, konuKuyrukIndex);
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
