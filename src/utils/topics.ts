import type { KonuDagilim } from "@/types/topics";
import type { TopicRef } from "@/types/track";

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

export function topTopics(konular: KonuDagilim[], subjectKey: string, limit = 10): TopicRef[] {
  return [...konular]
    .sort((a, b) => konuToplam(b) - konuToplam(a))
    .slice(0, limit)
    .map((k) => ({ topic: k.konu, subjectKey }));
}

export function mergeTopTopics(limit: number, ...gruplar: [KonuDagilim[], string][]): TopicRef[] {
  const all = gruplar.flatMap(([konular, subjectKey]) => konular.map((k) => ({ k, subjectKey })));
  return all
    .sort((a, b) => konuToplam(b.k) - konuToplam(a.k))
    .slice(0, limit)
    .map(({ k, subjectKey }) => ({ topic: k.konu, subjectKey }));
}
