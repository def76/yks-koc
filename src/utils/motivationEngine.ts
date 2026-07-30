import { MOTIVATION_SLOGANS } from "@/constants/homeContent";
import { MOTIVATION_MESSAGES } from "@/constants/motivationMessages";

export interface MotivasyonGirdisi {
  hedefPct: number;
  streak: number;
  gunKaldi: number | null;
}

// Günün tarihine göre sabit bir seçim yapar — sayfa her render olduğunda
// mesaj değişmez, ama ertesi gün farklı bir mesaj çıkar.
function gununIndeksi(uzunluk: number): number {
  const gunSayisi = Math.floor(Date.now() / 86400000);
  return gunSayisi % uzunluk;
}

function sec(list: string[]): string {
  return list[gununIndeksi(list.length)];
}

/** Kullanıcının o anki durumuna (hedef, seri, sınava kalan gün) göre en
 * uygun kategoriden bir motivasyon mesajı seçer — öncelik sırası: hedef
 * tamamlandı > yüksek seri > henüz başlanmadı > sınav yaklaştı > genel söz. */
export function pickMotivationMessage({ hedefPct, streak, gunKaldi }: MotivasyonGirdisi): string {
  let template: string;
  if (hedefPct >= 100) {
    template = sec(MOTIVATION_MESSAGES.hedefTamamlandi);
  } else if (streak >= 7) {
    template = sec(MOTIVATION_MESSAGES.yuksekSeri);
  } else if (hedefPct === 0) {
    template = sec(MOTIVATION_MESSAGES.henuzBaslamadi);
  } else if (gunKaldi != null && gunKaldi <= 30) {
    template = sec(MOTIVATION_MESSAGES.sinavYaklasti);
  } else {
    template = sec(MOTIVATION_SLOGANS);
  }

  return template.replace("{streak}", String(streak)).replace("{gun}", String(gunKaldi ?? ""));
}

/** Hedef net artırılınca/azaltılınca gösterilecek rastgele bir mesaj — her
 * tıklamada yeniden seçilir (günlük sabitleme burada gerekmiyor, an be an
 * bir tepki verilmesi isteniyor). */
export function pickHedefDegisimMesaji(yon: "arttir" | "azalt"): string {
  const list = yon === "arttir" ? MOTIVATION_MESSAGES.hedefArttirildi : MOTIVATION_MESSAGES.hedefAzaltildi;
  return list[Math.floor(Math.random() * list.length)];
}
