export interface QuickTipSubject {
  subject: string;
  tips: string[];
}

export const QUICK_TIPS: Record<"TYT" | "AYT", QuickTipSubject[]> = {
  TYT: [
    { subject: "Türkçe", tips: ["Paragraf sorularına ilk odaklan — en çok soru burada", "Sözcükte/cümlede anlam konuları kısa sürede yükselir", "Yazım-noktalama kuralları ezberle net kazandırır"] },
    { subject: "Matematik", tips: ["Problemler (yüzde, işçi, hareket) en yüksek soru ağırlığında", "Rasyonel sayılar ve bölme-bölünebilme hızlı pratikle biter", "Temel geometri (üçgen, açı) az konuyla çok soru getirir"] },
    { subject: "Fen Bilimleri", tips: ["Biyoloji genelde ezbere dayalı, hızlı net getirir", "Fizikte 'madde ve özellikleri' kısa ve garanti puanlıdır", "Kimyada 'kimyanın temel kanunları' az işlemle çözülür"] },
    { subject: "Sosyal Bilimler", tips: ["Coğrafyada harita-grafik yorumu pratikle hızlı yükselir", "Tarihte kronoloji yerine kavram/sebep-sonuç çalış", "Felsefe ünitesi az konu, yüksek geri dönüş sağlar"] },
  ],
  AYT: [
    { subject: "Matematik", tips: ["Fonksiyonlar ve türev en çok soru gelen konular", "Temel kavramlar (asal sayı, bölme) hızlı net kazandırır", "Problemler TYT ile ortak — tekrar burada zaman kazandırır"] },
    { subject: "Fizik", tips: ["Elektrik ve manyetizma soru yoğunluğu yüksek", "Vektörler-kuvvet konusu kısa sürede toparlanabilir"] },
    { subject: "Kimya", tips: ["Mol kavramı ve kimyasal hesaplamalar garanti puan alanı", "Karışımlar konusu az işlemle hızlı çözülür"] },
    { subject: "Biyoloji", tips: ["Genetik şifre ve DNA konuları sık soruluyor", "Bitki biyolojisi kısa ve ezbere dayalı, hızlı biter"] },
    { subject: "Edebiyat / Sosyal", tips: ["Edebi sanatlar ve dönemler pratikle hızlı yükselir", "Tarih-1 kronolojik akış yerine neden-sonuç ilişkisiyle çalış"] },
  ],
};
