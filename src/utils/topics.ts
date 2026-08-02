import type { KonuDagilim } from "@/types/topics";
import type { TopicRef } from "@/types/track";
import { estimateTopicFrekans } from "@/utils/topicDurations";

// Gerçek TYT/AYT konu dağılımı verisinden (constants/tytDagilim.ts /
// aytDagilim.ts), bir dersin konularını "en çok soru gelenden aza" sıralı
// isim listesine çevirir. Koç Programı'ndaki çalışma planı bu gerçek öncelik
// sırasını kullanır; birden fazla ders tek bir sınav bölümünde birleşiyorsa
// (ör. TYT Sosyal Bilimler = Tarih+Coğrafya+Felsefe+Din) mergeTopTopics ile
// birleştirilir. Her konu, kendi HAM dersinin anahtarını (`subjectKey`)
// taşır ki konu takibi birleşik grup yerine ham ders bazında yapılabilsin.
export function konuToplam(konu: KonuDagilim): number {
  return konu.yillar.reduce((a, b) => a + b, 0);
}

/**
 * Seçilen konu listesini `data/konular.json`'daki `frekans` alanına göre
 * yeniden sıralar (yüksekten düşüğe) — dagilim'in ham yıllık toplamından
 * daha güncel/ince taneli bir önceliklendirme kaynağı. Frekansı bulunamayan
 * konular ORİJİNAL (dagilim sıralı) index'lerinde SABİT kalır; sadece
 * frekansı bulunan konular kendi aralarında yer değiştirip bu sabit
 * konuların arasındaki boşlukları dolduruyor.
 */
function sortByFrekans(topics: TopicRef[], section: "TYT" | "AYT"): TopicRef[] {
  const withFrekans = topics.map((t, i) => ({ t, i, frekans: estimateTopicFrekans(section, t.subjectKey, t.topic) }));
  const matchedSorted = withFrekans.filter((x) => x.frekans != null).sort((a, b) => b.frekans! - a.frekans!);
  const unmatchedIdx = new Set(withFrekans.filter((x) => x.frekans == null).map((x) => x.i));

  const result: TopicRef[] = new Array(topics.length);
  for (const x of withFrekans) if (unmatchedIdx.has(x.i)) result[x.i] = x.t;
  let mi = 0;
  for (let idx = 0; idx < result.length; idx++) {
    if (!unmatchedIdx.has(idx)) result[idx] = matchedSorted[mi++].t;
  }
  return result;
}

export function topTopics(konular: KonuDagilim[], subjectKey: string, section: "TYT" | "AYT", limit = 10): TopicRef[] {
  const secilenler = [...konular]
    .sort((a, b) => konuToplam(b) - konuToplam(a))
    .slice(0, limit)
    .map((k) => ({ topic: k.konu, subjectKey }));
  return sortByFrekans(secilenler, section);
}

/**
 * Birden fazla ham dersi tek bir top-N listesine indirirken, tüm konuları ortak
 * bir havuzda toplayıp ham yıllık soru toplamına göre düz bir kesim yapmak,
 * puan formülünde (bkz. oncelikSkoru.ts'teki BIRLESIK_DERS_BILESENLERI) gerçek
 * ağırlığı olan ama konu sayısı/frekansı düşük bir dersi (ör. Sosyal Bilimler
 * 2'deki Felsefe) tamamen eleyebilir — kullanıcıya o ders hiç yokmuş gibi
 * görünür. Bunun önüne geçmek için önce her bileşen derse kendi en yüksek
 * `minPerGrup` konusu kadar taban ayrılır, kalan slotlar tüm bileşenlerin
 * (taban dışı) konuları arasında ham toplama göre doldurulur.
 */
export function mergeTopTopics(section: "TYT" | "AYT", limit: number, ...gruplar: [KonuDagilim[], string][]): TopicRef[] {
  if (gruplar.length === 0) return [];
  const minPerGrup = Math.max(1, Math.floor(limit / gruplar.length / 2));

  const secilenler: { k: KonuDagilim; subjectKey: string }[] = [];
  const kullanilanlar = new Set<KonuDagilim>();

  for (const [konular, subjectKey] of gruplar) {
    const grupSirali = [...konular].sort((a, b) => konuToplam(b) - konuToplam(a));
    const alinacak = Math.min(minPerGrup, grupSirali.length, limit - secilenler.length);
    for (let i = 0; i < alinacak; i++) {
      secilenler.push({ k: grupSirali[i], subjectKey });
      kullanilanlar.add(grupSirali[i]);
    }
  }

  const kalanSlot = limit - secilenler.length;
  if (kalanSlot > 0) {
    const havuz = gruplar
      .flatMap(([konular, subjectKey]) => konular.filter((k) => !kullanilanlar.has(k)).map((k) => ({ k, subjectKey })))
      .sort((a, b) => konuToplam(b.k) - konuToplam(a.k))
      .slice(0, kalanSlot);
    secilenler.push(...havuz);
  }

  const secimListesi = secilenler.map(({ k, subjectKey }) => ({ topic: k.konu, subjectKey }));
  return sortByFrekans(secimListesi, section);
}
