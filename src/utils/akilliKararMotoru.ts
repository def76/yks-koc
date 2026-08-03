import type { KonuOncelikSonucu } from "@/utils/konuOncelikSkoru";
import type { KazanimPotansiyeliSonucu } from "@/utils/kazanimPotansiyeli";

/**
 * FAZ 3.4 — Akıllı Karar Motoru.
 *
 * Bu dosya bir ORKESTRASYON katmanıdır: `konuOncelikSkoru.ts` (liste-içi göreli
 * öncelik) ile `kazanimPotansiyeli.ts` (mutlak kazanım potansiyeli) motorlarının
 * ÇIKTILARINI birleştirir. importance/hub/progress gibi ham verileri KENDİSİ
 * hesaplamaz, `data/konular.json`/`data/konu-onkosullari.json`'a HİÇ dokunmaz —
 * sadece iki motorun zaten ürettiği `KonuOncelikSonucu` ve `KazanimPotansiyeliSonucu`
 * nesnelerini okur. Bu yüzden çağıran taraf, bu motoru kullanmadan ÖNCE ilgili
 * konu grubu için `konuOncelikSkorlariHesapla` ve `kazanimPotansiyeliHesapla`'yı
 * kendisi çalıştırmış olmalı.
 *
 * Akış:
 *   Konu Öncelik Skoru ──┐
 *                        ├──▶ Akıllı Karar Motoru ──▶ Nihai AI Skoru
 *   Kazanım Potansiyeli ─┘
 *
 * weeklyProgram.ts, difficulty günlük tavanı, zorunlu/önerilen önkoşul mantığı
 * bu dosyadan HİÇ etkilenmez — hiçbiri import edilmiyor, hiçbiri değiştirilmedi.
 * Henüz useKocProgramiState.ts'e bağlanmadı (FAZ 3.4 kapsamı: sadece motor).
 */

export type KararStratejisi = "balanced" | "fastGain" | "foundationFirst" | "examEmergency";

/**
 * Strateji → (priority, gain) ağırlıkları. TEK genişletme noktası: yeni bir strateji
 * eklemek için sadece bu tabloya bir satır eklemek yeterli olmalı. Şimdilik SADECE
 * "balanced" uygulanıyor — diğer üç isim (`fastGain`/`foundationFirst`/`examEmergency`)
 * tip sisteminde ileriye dönük yer tutucu olarak duruyor (bkz. rapor madde 4/5),
 * tabloda karşılıkları olmadığı için çağrılırsa açık bir hata fırlatılır (sessiz
 * yanlış davranış yerine).
 */
const STRATEJI_AGIRLIKLARI: Partial<Record<KararStratejisi, { priority: number; gain: number }>> = {
  balanced: { priority: 0.5, gain: 0.5 },
};

const VARSAYILAN_STRATEJI: KararStratejisi = "balanced";

/** `kazanimPotansiyeliSonucu.breakdown`'daki hangi değerlerin "belirgin" sayılıp bir
 * açıklama cümlesine dönüşeceğini belirleyen eşikler — TEK yerde tanımlı. Her eşik,
 * ilgili bileşenin `kazanimPotansiyeli.ts`'teki azami katkısının (AGIRLIKLAR × 100)
 * kabaca üçte-ikisi civarına denk gelecek şekilde seçildi. */
const ACIKLAMA_ESIKLERI = {
  /** importance azami katkısı 35 (bkz. kazanimPotansiyeli.AGIRLIKLAR.importance). */
  yuksekOnem: 24,
  /** prerequisiteHub azami katkısı 20. */
  yuksekHub: 13,
  /** progress azami katkısı 15 — "baslanmadi" durumu tam puanı (15) alır, "devam_ediyor" yarısını (~8). */
  yuksekProgress: 10,
  /** efficiency azami katkısı 20. */
  yuksekVerim: 13,
  /** mistakes ya 0 ya da azami katkısı (10) olur — herhangi bir pozitif değer yanlış işaretli demektir. */
  yanlisVarEsik: 1,
} as const;

export interface AkilliKararGirdisi {
  konuOncelikSonucu: KonuOncelikSonucu;
  kazanimPotansiyeliSonucu: KazanimPotansiyeliSonucu;
  /** Belirtilmezse `VARSAYILAN_STRATEJI` ("balanced") kullanılır. */
  strateji?: KararStratejisi;
}

export interface AkilliKararSonucu {
  /** 0-100, seçilen stratejinin ağırlıklı birleşimi — nihai AI önerisi. */
  finalScore: number;
  /** Girdideki konuOncelikSonucu.skor'un aynısı — şeffaflık için ayrıca taşınır. */
  priorityScore: number;
  /** Girdideki kazanimPotansiyeliSonucu.score'un aynısı — şeffaflık için ayrıca taşınır. */
  gainScore: number;
  /** İnsan-okunur, kazanım potansiyeli breakdown'ından türetilen gerekçe listesi. */
  explanation: string[];
}

/**
 * `kazanimPotansiyeliSonucu.breakdown`'ı okuyarak (yeniden HESAPLAMADAN) insan-okunur
 * bir gerekçe listesi üretir. Sıra, breakdown'daki bileşen sırasıyla aynıdır.
 */
function aciklamaUret(kazanim: KazanimPotansiyeliSonucu): string[] {
  const { breakdown } = kazanim;
  const aciklamalar: string[] = [];
  if (breakdown.importance >= ACIKLAMA_ESIKLERI.yuksekOnem) aciklamalar.push("ÖSYM'de sık çıkan konu");
  if (breakdown.prerequisiteHub >= ACIKLAMA_ESIKLERI.yuksekHub) aciklamalar.push("Çok sayıda konunun ön koşulu");
  if (breakdown.progress >= ACIKLAMA_ESIKLERI.yuksekProgress) aciklamalar.push("Henüz başlanmamış");
  if (breakdown.efficiency >= ACIKLAMA_ESIKLERI.yuksekVerim) aciklamalar.push("Kısa sürede yüksek kazanım");
  if (breakdown.mistakes >= ACIKLAMA_ESIKLERI.yanlisVarEsik) aciklamalar.push("Daha önce bu konuda yanlış yapılmış");
  return aciklamalar;
}

/**
 * İki motorun çıktısını seçilen stratejinin ağırlıklarıyla birleştirip nihai AI
 * skorunu üretir. Saf fonksiyon: aynı girdi + aynı strateji → aynı sonuç.
 */
export function akilliKararVer(girdi: AkilliKararGirdisi): AkilliKararSonucu {
  const strateji = girdi.strateji ?? VARSAYILAN_STRATEJI;
  const agirliklar = STRATEJI_AGIRLIKLARI[strateji];
  if (!agirliklar) {
    throw new Error(`Akıllı Karar Motoru: "${strateji}" stratejisi henüz uygulanmadı.`);
  }

  const priorityScore = girdi.konuOncelikSonucu.skor;
  const gainScore = girdi.kazanimPotansiyeliSonucu.score;
  const finalScore = Math.round(priorityScore * agirliklar.priority + gainScore * agirliklar.gain);

  return { finalScore, priorityScore, gainScore, explanation: aciklamaUret(girdi.kazanimPotansiyeliSonucu) };
}

/** `akilliKararVer`'in toplu (kolay import edilebilir) hali — her girdi bağımsız işlenir. */
export function akilliKararlarVer(girdiler: AkilliKararGirdisi[]): AkilliKararSonucu[] {
  return girdiler.map(akilliKararVer);
}
