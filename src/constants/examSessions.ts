/** Kullanıcı henüz kendi sınav tarihini girmediyse (profile.exam_date) kullanılan varsayılan. */
export const DEFAULT_EXAM_DATE = "2027-06-19";

// Oturum saatleri ve süreleri (dakika) ÖSYM'nin YKS kılavuzlarında yıllardır
// sabit kalan gerçek sınav formatıdır (TYT 165, AYT 180, YDT 120 dakika).
// Tarihler ise ÖSYM henüz resmi 2027 takvimini yayınlamadığı için önceki
// yılların haziran ortası deseni baz alınarak TAHMİNİ verilmiştir — kesin
// tarih açıklanınca güncellenmeli.
export const EXAM_SESSIONS = [
  { key: "tyt", no: 1, label: "TYT", date: "2027-06-19", time: "10:15", durationMin: 165 },
  { key: "ayt", no: 2, label: "AYT", date: "2027-06-20", time: "10:15", durationMin: 180 },
  { key: "ydt", no: 3, label: "YDT", date: "2027-06-20", time: "15:45", durationMin: 120 },
];

// Başvuru/sonuç dönemleri de aynı şekilde önceki yılların takvim deseninden
// tahmin edilmiştir; resmi ÖSYM takvimi yerine geçmez.
export const EXAM_CALENDAR_INFO = [
  {
    title: "YKS Başvuruları",
    period: "Şubat – Mart 2027",
    desc: "Başvurular ÖSYM AİS üzerinden yapılacaktır.",
    link: { label: "ais.osym.gov.tr", href: "https://ais.osym.gov.tr" },
  },
  {
    title: "Geç Başvuru",
    period: "Mart 2027",
    desc: "Başvuru tarihini kaçıranlar için belirtilen günlerde geç başvuru imkanı tanınacaktır.",
  },
  {
    title: "Sonuçların Açıklanması",
    period: "Temmuz 2027",
    desc: "ÖSYM takvimine göre sonuçların bu dönemde açıklanması beklenmektedir.",
  },
];
