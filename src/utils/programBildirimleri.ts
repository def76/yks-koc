import { isoTarihEkle } from "@/utils/programPersistence";
import type { GunOzeti } from "@/utils/programIstatistikleri";
import type { StudyDayRow } from "@/supabase/types";

/**
 * FAZ 6.0 — Dashboard'un "teşvik eden ekran" katmanı: bildirim/uyarı mesajları ve
 * çalışma serisi (streak) hesabı. Tamamen SAF, React'siz, Supabase'siz — sadece zaten
 * elde olan `dbProgram.days`/`gunOzeti`/yüzdeler üzerinde çalışır. Yeni bir plan
 * üretmiyor, yeni bir DB tablosu/sorgusu gerektirmiyor.
 */

// ---- Eşikler (magic number yok) ----
const YARIDAN_FAZLA_ESIGI = 50;
const YUZDE_80_ESIGI = 80;
const COK_FAZLA_GOREV_ESIGI = 8;
const SINAV_YAKIN_GUN_ESIGI = 30;

export type BildirimTuru = "success" | "warning" | "info" | "neutral";

export interface GunlukBildirim {
  baslik: string;
  mesaj: string;
  tur: BildirimTuru;
}

/**
 * Dashboard'ın en üstündeki günlük bildirim kartı için tek, deterministic mesaj.
 * Öncelik sırası (en özelden en genele): program yok > hafta bitti > bugün atlandı >
 * bugün görev yok > tamamlandı > yarıdan fazla > henüz başlanmadı > devam ediyor.
 * Aynı girdilerle her zaman aynı sonucu döner — random/AI yok.
 */
export function gunlukBildirimMesaji(programVarMi: boolean, bugununGunu: StudyDayRow | null, gunOzeti: GunOzeti, haftaYuzdesi: number): GunlukBildirim {
  if (!programVarMi) {
    return { baslik: "Henüz bir çalışma programın yok", mesaj: "Koç Programı'nda sana özel bir haftalık program oluştur.", tur: "neutral" };
  }
  if (haftaYuzdesi >= 100) {
    return { baslik: "Hafta tamamen bitti 🎉", mesaj: "Bu haftaki tüm görevlerini tamamladın, harika iş çıkardın.", tur: "success" };
  }
  if (bugununGunu?.durum === "atlanildi") {
    return { baslik: "Bugün atlandı", mesaj: "Bugünü atladın, programın kalan günlere göre yeniden düzenlendi.", tur: "warning" };
  }
  if (gunOzeti.gorevSayisi === 0) {
    return { baslik: "Bugün için görev yok", mesaj: "Bugün programında planlanmış bir görev bulunmuyor.", tur: "neutral" };
  }
  if (gunOzeti.tamamlanmaYuzdesi >= 100) {
    return { baslik: "Bugünkü görevlerin tamamı bitti ✅", mesaj: "Tebrikler, bugünkü tüm görevlerini tamamladın.", tur: "success" };
  }
  if (gunOzeti.tamamlanmaYuzdesi >= YARIDAN_FAZLA_ESIGI) {
    return { baslik: "Yarıdan fazlasını tamamladın", mesaj: "Bugünkü görevlerin yarısından fazlasını bitirdin, devam et.", tur: "info" };
  }
  if (gunOzeti.tamamlananGorevSayisi === 0) {
    return { baslik: "Henüz başlanmadı", mesaj: "Bugünkü programa henüz başlamadın — ilk görevle başlamak için tıkla.", tur: "warning" };
  }
  return { baslik: "Devam ediyorsun", mesaj: "Bugünkü görevlerin bir kısmını tamamladın, kalanlar için devam et.", tur: "info" };
}

export interface CalismaSerisi {
  guncelSeri: number;
  enUzunSeri: number;
  toplamTamamlananGun: number;
}

/**
 * `study_days.durum` üzerinden gerçek çalışma serisi (streak) hesabı. Kurallar:
 * bir gün "tamamlandi" ise seri +1, "atlanildi" ise seri sıfırlanır — "bekliyor"/
 * "devam_ediyor" (henüz sonuçlanmamış / gelecek günler) serinin akışını bozmaz.
 * Sadece bugüne kadar olan günler (`tarih <= bugün`) değerlendirilir. Yeni bir
 * tablo/sorgu yok — girdi olarak zaten elde olan `dbProgram.days`.
 */
export function calismaSerisiHesapla(days: StudyDayRow[], bugun: Date): CalismaSerisi {
  const bugunIso = isoTarihEkle(bugun, 0);
  const gecmisGunler = days.filter((d) => d.tarih <= bugunIso).sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));

  let calisanSeri = 0;
  let enUzunSeri = 0;
  let toplamTamamlanan = 0;

  for (const gun of gecmisGunler) {
    if (gun.durum === "tamamlandi") {
      calisanSeri += 1;
      toplamTamamlanan += 1;
      if (calisanSeri > enUzunSeri) enUzunSeri = calisanSeri;
    } else if (gun.durum === "atlanildi") {
      calisanSeri = 0;
    }
    // "bekliyor" / "devam_ediyor": seriyi ne artırır ne sıfırlar.
  }

  return { guncelSeri: calisanSeri, enUzunSeri, toplamTamamlananGun: toplamTamamlanan };
}

export interface ProgramUyarisi {
  id: string;
  mesaj: string;
  tur: BildirimTuru;
}

/**
 * Program hakkında deterministic uyarı listesi. Hiçbir koşul sağlanmıyorsa boş dizi
 * döner (çağıran taraf kartı bu durumda göstermemeli).
 */
export function programUyarilariUret(
  gunOzeti: GunOzeti,
  haftaYuzdesi: number,
  days: StudyDayRow[],
  bugun: Date,
  sinavaKalanGun: number
): ProgramUyarisi[] {
  const uyarilar: ProgramUyarisi[] = [];
  const bugunIso = isoTarihEkle(bugun, 0);

  if (gunOzeti.gorevSayisi > COK_FAZLA_GOREV_ESIGI) {
    uyarilar.push({ id: "cok-fazla-gorev", mesaj: `Bugün için ${gunOzeti.gorevSayisi} görev planlanmış — yoğun bir gün seni bekliyor.`, tur: "warning" });
  }

  const geridekiGunSayisi = days.filter((d) => d.tarih < bugunIso && d.durum === "bekliyor").length;
  if (geridekiGunSayisi > 0) {
    uyarilar.push({ id: "program-geride", mesaj: `Programın ${geridekiGunSayisi} gün geride kaldı — bu günleri tamamlamayı veya atlamayı unutma.`, tur: "warning" });
  }

  if (haftaYuzdesi >= 100) {
    uyarilar.push({ id: "program-tamamlandi", mesaj: "Bu haftaki programın tamamı bitti 🎉", tur: "success" });
  } else if (haftaYuzdesi >= YUZDE_80_ESIGI) {
    uyarilar.push({ id: "yuzde-80", mesaj: `Haftanın %${Math.round(haftaYuzdesi)}'i tamamlandı — bitirmene çok az kaldı.`, tur: "success" });
  }

  if (sinavaKalanGun < SINAV_YAKIN_GUN_ESIGI) {
    uyarilar.push({ id: "sinav-yakin", mesaj: `Sınava ${sinavaKalanGun} günden az kaldı — programını aksatmamaya dikkat et.`, tur: "warning" });
  }

  return uyarilar;
}
