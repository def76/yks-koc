export type DersDurumu = "gecmis" | "aktif" | "sirada";

export interface DersKilitGirdisi {
  key: string;
  daysAllocated: number;
  doneRatio: number;
}

export interface DersKilitSonucu {
  key: string;
  durum: DersDurumu;
  bitisGunu: number;
}

/**
 * Konu bitirme planını, öncelik skoruna göre sıralı bir kuyruk olarak ele
 * alır: aynı anda en fazla 2 ders "aktif" (paralel çalışılıyor) kabul edilir.
 * Sıradaki en yüksek öncelikli ders (pencerenin önü) konularının %80'ine
 * ulaşınca kuyruk bir ileri kayar ve bir sonraki ders aktifleşir — böylece
 * öğrenci aynı anda 8 dersle değil, sırayla 2 dersle uğraşır.
 */
export function computeDersKilitleri(subjects: DersKilitGirdisi[], esik = 0.8): DersKilitSonucu[] {
  let pencereBasi = 0;
  while (pencereBasi < subjects.length && (subjects[pencereBasi]?.doneRatio ?? 0) >= esik) {
    pencereBasi++;
  }

  // 2 "kulvarlı" (aynı anda en fazla 2 ders) basit bir zamanlama: her ders,
  // sırası geldiğinde en erken boşalan kulvara girer. Bu, "paralel" (her ders
  // kendi gün payını aynı anda tüketir) yerine "sıralı" bitiş günü tahmini verir.
  const kulvarBosAt = [0, 0];
  return subjects.map((s, i) => {
    const kulvarIdx = kulvarBosAt[0] <= kulvarBosAt[1] ? 0 : 1;
    const baslangic = kulvarBosAt[kulvarIdx];
    const bitisGunu = baslangic + s.daysAllocated;
    kulvarBosAt[kulvarIdx] = bitisGunu;

    const durum: DersDurumu = i < pencereBasi ? "gecmis" : i < pencereBasi + 2 ? "aktif" : "sirada";
    return { key: s.key, durum, bitisGunu };
  });
}

/** Tüm kuyruğun sıralı modelde bittiği toplam gün sayısı (en geç biten dersin bitiş günü). */
export function toplamSiraliGun(sonuclar: DersKilitSonucu[]): number {
  return sonuclar.reduce((max, s) => Math.max(max, s.bitisGunu), 0);
}
