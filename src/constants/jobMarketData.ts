/**
 * TÜİK "Yükseköğretim İstihdam Göstergeleri, 2025" raporundan gerçek veriler.
 * Kaynak: veriportali.tuik.gov.tr/tr/press/58027 (sayfa JS ile render
 * olduğu için doğrudan erişilemedi; haber kaynaklarından —
 * alomaliye.com/2026/07/23/yuksekogretim-istihdam-gostergeleri-2025 ve
 * karar.com'un aynı veriyi aktaran haberinden — birbirini doğrulayan
 * sayılarla derlendi). Tahmini ya da uydurma bir değer değildir; SGK
 * kayıtlarına dayalı 2025 yılı gerçek istatistikleridir. Sıralamalar
 * kaynaklarda sadece ilk 5 ile sınırlı verildiği için 5 öğeyle tutuldu
 * (önceki 2024 verisindeki 10'luk listelerin yerini aldı) — TEK istisna
 * ON_LISANS_HIZLI_IS_BULMA: bu listede 2025'in ilk 5'iyle 2024'ün 6-10.
 * sırası hiç çakışmadığı için 2024'ten tamamlanıp 10 öğeye çıkarıldı (bkz.
 * `yil` alanı). Diğer 3 listede (Lisans İstihdam, Ön Lisans İstihdam, Lisans
 * Hızlı İş Bulma) 2025'in ilk 5'i ile 2024'ün 6-10. sırası aynı bölümde
 * çakıştığı için (ör. "Havacılık Elektrik ve Elektroniği" iki yılda da farklı
 * sırada çıkıyor) karışık yıl yapılmadı, sadece 2025'in 5'i kullanıldı.
 */

export const GENEL_ISTIHDAM = {
  lisansOrani2025: 73.9,
  lisansOrani2024: 75,
  onLisansOrani2025: 65.7,
  onLisansOrani2024: 66.4,
  lisansIlkIsSuresi2025: 14.2,
  lisansIlkIsSuresi2024: 14.4,
  onLisansIlkIsSuresi2025: 15.8,
  onLisansIlkIsSuresi2024: 16,
  lisansAlanUyumuGenel2025: 56.7,
  onLisansAlanUyumuGenel2025: 50.8,
};

export interface OranSirasi {
  bolum: string;
  oran: number;
}

export interface SureSirasi {
  bolum: string;
  ay: number;
  /** Bu satır 2025 raporunun ilk-5'inde yoksa, hangi yıldan tamamlandığını belirtir. */
  yil?: number;
}

export interface AlanUyumu {
  alan: string;
  oran: number;
}

/** Kayıtlı istihdam oranı en yüksek 5 lisans bölümü (2025, %). */
export const LISANS_ISTIHDAM_TOP5: OranSirasi[] = [
  { bolum: "Tıp", oran: 95.5 },
  { bolum: "Özel Eğitim Öğretmenliği", oran: 90.8 },
  { bolum: "Havacılık Elektrik ve Elektroniği", oran: 89.9 },
  { bolum: "Matematik Mühendisliği", oran: 89.8 },
  { bolum: "Hemşirelik", oran: 89.8 },
];

/** Kayıtlı istihdam oranı en yüksek 5 ön lisans bölümü (2025, %). */
export const ON_LISANS_ISTIHDAM_TOP5: OranSirasi[] = [
  { bolum: "Polis Meslek Eğitimi", oran: 92.6 },
  { bolum: "Elektrik Enerjisi Üretimi, İletimi ve Dağıtımı", oran: 87.4 },
  { bolum: "Uçak Teknolojisi", oran: 84.8 },
  { bolum: "Kontrol ve Otomasyon Teknolojisi", oran: 83.9 },
  { bolum: "Elektrik", oran: 83.7 },
];

/** En kısa sürede iş bulan 5 lisans bölümü (2025, ay — küçük iyi). */
export const LISANS_HIZLI_IS_BULMA: SureSirasi[] = [
  { bolum: "Dil ve Konuşma Terapisi", ay: 2.4 },
  { bolum: "Tıp", ay: 3.9 },
  { bolum: "Özel Eğitim Öğretmenliği", ay: 4.4 },
  { bolum: "Eczacılık", ay: 4.6 },
  { bolum: "Ergoterapi", ay: 7.6 },
];

/**
 * En kısa sürede iş bulan 10 ön lisans bölümü — ilk 5'i 2025 raporundan, bu
 * listede 2025 ile çakışan bölüm olmadığı için 6-10. sıralar 2024 raporundan
 * tamamlandı (bkz. yil alanı).
 */
export const ON_LISANS_HIZLI_IS_BULMA: SureSirasi[] = [
  { bolum: "Polis Meslek Eğitimi", ay: 3.0 },
  { bolum: "Optisyenlik", ay: 9.9 },
  { bolum: "Aşçılık", ay: 10.8 },
  { bolum: "Eczane Hizmetleri", ay: 11.6 },
  { bolum: "Sivil Havacılık Kabin Hizmetleri", ay: 11.7 },
  { bolum: "Diş Protez Teknolojisi", ay: 12.2, yil: 2024 },
  { bolum: "Saç Bakımı ve Güzellik Hizmetleri", ay: 12.6, yil: 2024 },
  { bolum: "Sağlık Bilgi Sistemleri Teknikerliği", ay: 12.6, yil: 2024 },
  { bolum: "Sivil Savunma ve İtfaiyecilik", ay: 12.7, yil: 2024 },
  { bolum: "Bilişim Güvenliği Teknolojisi", ay: 12.7, yil: 2024 },
];

/** En yüksek ortalama aylık kazanca sahip 5 lisans bölümü (2025, sıralı — sayısal değer kaynaklarda verilmedi). */
export const LISANS_EN_YUKSEK_KAZANC: string[] = [
  "Pilotaj",
  "Matematik Mühendisliği",
  "Uzay Mühendisliği",
  "Uçak Mühendisliği",
  "Kontrol ve Otomasyon Mühendisliği",
];

/** En yüksek ortalama aylık kazanca sahip 5 ön lisans bölümü (2025, sıralı — sayısal değer kaynaklarda verilmedi). */
export const ON_LISANS_EN_YUKSEK_KAZANC: string[] = [
  "Uçak Teknolojisi",
  "Perakende Satış ve Mağaza Yönetimi",
  "Polis Meslek Eğitimi",
  "Elektrik Enerjisinin Üretimi, İletimi ve Dağıtımı",
  "Marka İletişimi",
];

/** SGK 4/A kapsamında, mezuniyet alanıyla uyumlu meslekte çalışan lisans mezunu oranı, geniş alana göre (2025, %). */
export const LISANS_ALAN_UYUMU: AlanUyumu[] = [
  { alan: "Sağlık ve Refah", oran: 80.4 },
  { alan: "İş, Yönetim ve Hukuk", oran: 79.6 },
  { alan: "Eğitim", oran: 64.8 },
  { alan: "Mühendislik, İmalat ve İnşaat", oran: 63.6 },
  { alan: "Bilişim ve İletişim Teknolojileri", oran: 56.1 },
  { alan: "Sosyal Bilimler, Gazetecilik ve Enformasyon", oran: 20.6 },
];

/** SGK 4/A kapsamında, mezuniyet alanıyla uyumlu meslekte çalışan ön lisans mezunu oranı, geniş alana göre (2025, %). */
export const ON_LISANS_ALAN_UYUMU: AlanUyumu[] = [
  { alan: "İş, Yönetim ve Hukuk", oran: 64.1 },
  { alan: "Mühendislik, İmalat ve İnşaat", oran: 60.1 },
  { alan: "Hizmetler", oran: 59.8 },
  { alan: "Doğa Bilimleri, Matematik ve İstatistik", oran: 46.2 },
  { alan: "Sağlık ve Refah", oran: 44.3 },
  { alan: "Sosyal Bilimler, Gazetecilik ve Enformasyon", oran: 7.8 },
];
