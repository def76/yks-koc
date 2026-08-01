/**
 * `data/konular.json`'daki `oturum|grup|ders` üçlülerine, Koç Programı'nda
 * kullanılan (section, subjectKey) çiftlerinden erişim tablosu — bkz.
 * utils/topicDurations.ts. Kanonik grup adları için data/README.md'ye bak.
 */
export interface KonuGrup {
  grup: string;
  ders: string;
}

const TYT_GRUPLARI: Record<string, KonuGrup[]> = {
  turkce: [{ grup: "Türkçe", ders: "Türkçe" }],
  matematik: [{ grup: "Temel Matematik", ders: "Matematik" }],
  geometri: [{ grup: "Temel Matematik", ders: "Geometri" }],
  fizik: [{ grup: "Fen Bilimleri", ders: "Fizik" }],
  kimya: [{ grup: "Fen Bilimleri", ders: "Kimya" }],
  biyoloji: [{ grup: "Fen Bilimleri", ders: "Biyoloji" }],
  tarih: [{ grup: "Sosyal Bilimler", ders: "Tarih" }],
  cografya: [{ grup: "Sosyal Bilimler", ders: "Coğrafya" }],
  felsefe: [{ grup: "Sosyal Bilimler", ders: "Felsefe" }],
  din: [{ grup: "Sosyal Bilimler", ders: "Din Kültürü" }],
};

const AYT_GRUPLARI: Record<string, KonuGrup[]> = {
  matematik: [{ grup: "AYT Matematik", ders: "Matematik" }],
  geometri: [{ grup: "AYT Geometri", ders: "Geometri" }],
  fizik: [{ grup: "AYT Fizik", ders: "Fizik" }],
  kimya: [{ grup: "AYT Kimya", ders: "Kimya" }],
  biyoloji: [{ grup: "AYT Biyoloji", ders: "Biyoloji" }],
  edebiyat: [{ grup: "AYT Türk Dili ve Edebiyatı", ders: "Türk Dili ve Edebiyatı" }],
  // Dagilim verisinde tarih/coğrafya tek havuz ama konular.json'da Tarih-1/2,
  // Coğrafya-1/2 ayrı gruplar — ikisini birden tarıyoruz.
  tarih: [
    { grup: "AYT Tarih-1", ders: "Tarih-1" },
    { grup: "AYT Tarih-2", ders: "Tarih-2" },
  ],
  cografya: [
    { grup: "AYT Coğrafya-1", ders: "Coğrafya-1" },
    { grup: "AYT Coğrafya-2", ders: "Coğrafya-2" },
  ],
  felsefe: [{ grup: "AYT Felsefe Grubu", ders: "Felsefe Grubu" }],
  din: [{ grup: "AYT Din Kültürü", ders: "Din Kültürü" }],
  ydt: [{ grup: "Yabancı Dil", ders: "Yabancı Dil" }],
};

export function konuGruplariIcin(section: "TYT" | "AYT", subjectKey: string): KonuGrup[] {
  return (section === "TYT" ? TYT_GRUPLARI : AYT_GRUPLARI)[subjectKey] ?? [];
}
