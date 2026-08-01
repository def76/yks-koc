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

export function mergeTopTopics(section: "TYT" | "AYT", limit: number, ...gruplar: [KonuDagilim[], string][]): TopicRef[] {
  const all = gruplar.flatMap(([konular, subjectKey]) => konular.map((k) => ({ k, subjectKey })));
  const secilenler = all
    .sort((a, b) => konuToplam(b.k) - konuToplam(a.k))
    .slice(0, limit)
    .map(({ k, subjectKey }) => ({ topic: k.konu, subjectKey }));
  return sortByFrekans(secilenler, section);
}
