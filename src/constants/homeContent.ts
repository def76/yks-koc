export const MOTIVATION_SLOGANS = ["Bugün çözdüğün her soru, yarın seni bir adım öne taşır.", "Pes etmek yorar; denemeye devam etmek kazandırır."];

export interface HomeFeature {
  to: string;
  title: string;
  desc: string;
  cta: string;
}

export const HOME_FEATURES: HomeFeature[] = [
  { to: "/net-hesaplama", title: "Net Hesaplama", desc: "Doğru/yanlış sayılarını gir, TYT ve AYT netlerini otomatik hesapla sıralamanı gör.", cta: "Net Hesapla" },
  { to: "/istatistikler", title: "İstatistikler", desc: "Bölümlerin yıllara göre taban puan ve başarı sırası trendini grafiklerle incele.", cta: "İstatistikleri Gör" },
  { to: "/koc-programi", title: "Koç Programı", desc: "Netlerini gir, öncelikli konularını gör, sana özel bir çalışma programı çıkar.", cta: "Programı Başlat" },
  {
    to: "/net-gecmisi",
    title: "Deneme Analizcim",
    desc: "TYT ve AYT deneme sonuçlarını ayrı ayrı kaydet, geçmişini gör, her denemenin verdiği puan ve sıralamayı anında öğren, gelişimini beraber takip edelim.",
    cta: "Deneme Ekle",
  },
  { to: "/konu-dagilimi", title: "Konu Dağılımı", desc: "TYT ve AYT derslerinde yıllara göre hangi konudan kaç soru geldiğini gör, önceliklerini buna göre belirle.", cta: "Konu Dağılımını Gör" },
  { to: "/universiteler", title: "Üniversiteler", desc: "Binlerce üniversite ve bölümü canlı YÖK Atlas verisiyle ara, taban puanlarını karşılaştır geleceğini belirle.", cta: "Üniversite Ara" },
  { to: "/tercih-listem", title: "Tercih Listem", desc: "Beğendiğin bölümleri ve üniversiteleri tercih listene ekle, kararını ver.", cta: "Listemi Aç" },
  {
    to: "/hizli-ipuclari",
    title: "Hızlı İpuçları",
    desc: "Az konuyla çok soru getiren başlıkları ve derse özel hızlı taktikleri gör.",
    cta: "İpuçlarını Gör",
  },
  {
    to: "/hedeflerim",
    title: "Hedeflerim",
    desc: "Günlük/haftalık çalışma hedefleri belirle, serini takip et, TYT ve AYT net hedefine ne kadar kaldığını konu konu gör.",
    cta: "Hedeflerimi Aç",
  },
  { to: "/sayac", title: "Sayaç", desc: "Sınava kalan süreyi gün gün takip et.", cta: "Sayacı Gör" },
  {
    to: "/istatistikler?tab=universiteler",
    title: "En İyi Üniversiteler",
    desc: "URAP'a göre Türkiye'nin en iyi eğitim veren üniversitelerini sırasıyla gör, birine tıklayınca programlarını anında karşılaştır.",
    cta: "Sıralamayı Gör",
  },
  {
    to: "/ara-karsilastir",
    title: "Ara & Karşılaştır",
    desc: "Üniversite, bölüm veya şehre göre ara; taban puan, başarı sırası ve yıllık değişimi karşılaştır, 4 yıllık trend grafiğini gör.",
    cta: "Karşılaştırmaya Başla",
  },
  {
    to: "/istatistikler?tab=isbulma",
    title: "İş Bulma",
    desc: "TÜİK'in resmi verileriyle hangi bölümün en hızlı iş bulduğunu, en yüksek istihdam oranına sahip olduğunu ve en çok kazandırdığını gör.",
    cta: "İstihdam Verilerini Gör",
  },
  {
    to: "/universite-yorumlari",
    title: "Üniversite Yorumları",
    desc: "Bir üniversite ara, gerçek öğrenci yorumlarını görmek için Anlatsın'a git.",
    cta: "Yorumları Gör",
  },
];
