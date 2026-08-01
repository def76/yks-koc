export interface DenemeSayisiSonucu {
  sayisi: number;
  gerekce: string;
}

/**
 * Haftalık deneme sayısını iki girdinin birleşimiyle belirler: konuların ne
 * kadarı bitmiş (konuOrani) ve sınava kaç hafta kaldığı (haftaKalan). Konusu
 * bitmemiş bir öğrenciye erken dönemde haftada 3 tam deneme vermek anlamsız
 * (henüz ölçülecek bir şey yok); sınav yaklaştıkça ise konu durumundan
 * bağımsız olarak deneme sayısı zorunlu şekilde artar.
 */
export function computeWeeklyDenemeSayisi(konuOrani: number, haftaKalan: number): DenemeSayisiSonucu {
  const pct = Math.round(konuOrani * 100);

  if (haftaKalan < 3) {
    return {
      sayisi: 4,
      gerekce: `Sınava ${Math.max(0, haftaKalan)} haftadan az kaldı — bu dönemde konu çalışması minimuma iner, haftada 4 tam deneme çözülür.`,
    };
  }

  let sayisi: number;
  let gerekce: string;
  if (konuOrani < 0.4) {
    sayisi = 1;
    gerekce = `Konularının %${pct} kadarı bitmiş. Şimdilik haftada 1 ölçüm denemesi yeterli — konu ilerledikçe artıracağım.`;
  } else if (konuOrani <= 0.7) {
    sayisi = 2;
    gerekce = `Konularının %${pct} kadarı bitmiş, haftada 2 deneme dengeli bir tempo.`;
  } else {
    sayisi = 3;
    gerekce = `Konularının %${pct} kadarı bitmiş, haftada 3 deneme tam performansı ölçmek için yeterli.`;
  }

  if (haftaKalan < 6) {
    sayisi = Math.min(4, sayisi + 1);
    gerekce += ` Sınava ${haftaKalan} hafta kaldığı için +1 deneme eklendi.`;
  }

  return { sayisi, gerekce };
}
