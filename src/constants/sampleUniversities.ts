import type { NormalizedUniversite } from "@/types/university";

// Backend'e ulaşılamadığında ya da arama kutuları boşken gösterilen
// varsayılan/öne çıkan liste. Kimlikler (id) GERÇEK kılavuz kodları —
// "Detay"a basınca backend'den o programın canlı/güncel verisini çeker.
// Buradaki basari/puan sayıları o kılavuz kodunun en son çekildiği andaki
// gerçek değerleridir (temsili/uydurma değil); YÖK Atlas her kılavuz
// döneminde güncellendiği için zamanla hafifçe eskiyebilir — güncel hâli
// her zaman "Detay"da görünür.
export const SAMPLE_UNIVERSITIES: NormalizedUniversite[] = [
  { id: "102210277", name: "Boğaziçi Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 1448, live: false },
  { id: "108410336", name: "ODTÜ", city: "Ankara", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 1204, live: false },
  { id: "105510608", name: "İTÜ", city: "İstanbul", type: "Devlet", dept: "Bilgisayar Mühendisliği", puanTuru: "Sayısal", approxRank: 1435, live: false },
  { id: "203910363", name: "Koç Üniversitesi", city: "İstanbul", type: "Vakıf", dept: "Bilgisayar Mühendisliği (Burslu)", puanTuru: "Sayısal", approxRank: 113, live: false },
  { id: "202110408", name: "Bilkent Üniversitesi", city: "Ankara", type: "Vakıf", dept: "Bilgisayar Mühendisliği (Burslu)", puanTuru: "Sayısal", approxRank: 299, live: false },
  { id: "104810617", name: "Hacettepe Üniversitesi", city: "Ankara", type: "Devlet", dept: "Tıp", puanTuru: "Sayısal", approxRank: 1836, live: false },
  { id: "103410457", name: "Ege Üniversitesi", city: "İzmir", type: "Devlet", dept: "Tıp", puanTuru: "Sayısal", approxRank: 5118, live: false },
  { id: "107210332", name: "Marmara Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Hukuk", puanTuru: "Eşit Ağırlık", approxRank: 4745, live: false },
  { id: "101190759", name: "Ankara Üniversitesi", city: "Ankara", type: "Devlet", dept: "Siyaset Bilimi ve Kamu Yönetimi", puanTuru: "Eşit Ağırlık", approxRank: 26203, live: false },
  { id: "104010079", name: "Galatasaray Üniversitesi", city: "İstanbul", type: "Devlet", dept: "İşletme (Fransızca)", puanTuru: "Eşit Ağırlık", approxRank: 1303, live: false },
  { id: "205110144", name: "Sabancı Üniversitesi", city: "İstanbul", type: "Vakıf", dept: "Yönetim Bilimleri (Burslu)", puanTuru: "Eşit Ağırlık", approxRank: 290, live: false },
  { id: "105610316", name: "İstanbul Üniversitesi", city: "İstanbul", type: "Devlet", dept: "Türk Dili ve Edebiyatı", puanTuru: "Sözel", approxRank: 4853, live: false },
];
