export interface FaqItem {
  soru: string;
  cevap: string;
}

export const HOME_FAQ: FaqItem[] = [
  {
    soru: "Koç Programı nedir, nasıl çalışır?",
    cevap:
      "Netlerini (TYT ve AYT alanına göre ders ders) girersin; uygulama en geride kaldığın dersleri bulur, sınava kalan süreye göre günlük/haftalık bir çalışma programı çıkarır ve gerçek puan/sıralama tahminini gösterir.",
  },
  {
    soru: "Puan ve sıralama nasıl hesaplanıyor?",
    cevap:
      "ÖSYM'nin resmi katsayıları hiçbir yerde yayınlanmadığı için, gerçek bir hesap makinesi sistematik olarak test edilerek türetilen ham-net tabanlı formülle puan hesaplanıyor; sıralama ise bu puanın ÖSYM'nin yayınladığı gerçek dağılım tablosunda aranmasıyla bulunuyor.",
  },
  {
    soru: "Deneme Analizcim ne işe yarar?",
    cevap:
      "Her TYT/AYT denemeni ayrı ayrı kaydedersin; geçmiş denemelerini ve her birinin verdiği tahmini puan/sıralamayı görürsün, gelişimini zaman içinde birlikte takip ederiz.",
  },
  {
    soru: "Uygulamayı kullanmak ücretli mi?",
    cevap: "Hayır, tüm özellikler ücretsiz.",
  },
  {
    soru: "Kayıt olmak zorunda mıyım?",
    cevap:
      "Çoğu özellik (Net Hesaplama, Hedeflerim, Üniversiteler, İstatistikler, Tercih Listem) girişsiz de çalışır. Koç Programı ve Deneme Analizcim gibi verilerinin kalıcı olması gereken özellikler için bir hesap açman gerekir.",
  },
  {
    soru: "Ara & Karşılaştır ne işe yarar?",
    cevap:
      "Üniversite, bölüm ya da şehir adı girip (en az 2 harf) canlı YÖK Atlas verisiyle taban puan ve başarı sırasını karşılaştırırsın; bir satırın \"Grafik\" butonuna basınca son 4 yılın trendini görürsün.",
  },
];
