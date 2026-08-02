import konularData from "../../data/konular.json";
import konuGruplariData from "../../data/konu-gruplari.json";
import { konuGruplariIcin } from "@/constants/dersKonuGruplari";

interface Konu {
  id: string;
  grup: string;
  ders: string;
  ad: string;
  konuAnlatimSureSaniye: number | null;
  calismaSureSaniye: number | null;
  frekans: number | null;
}

interface KonuGrubu {
  section: "TYT" | "AYT";
  subjectKey: string;
  konu: string;
  ids: string[];
}

export interface SureDagilimi {
  /** Konu anlatım videosunu izleme süresi (sn). */
  videoSaniye: number;
  /** Video hariç, soru çözümü + tekrar süresi (sn) — calismaSureSaniye - konuAnlatimSureSaniye. */
  soruCozumSaniye: number;
  /** Toplam (video + soru çözümü) — calismaSureSaniye ile aynı. */
  toplamSaniye: number;
}

const KONULAR = konularData as Konu[];

function normalize(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[iı]/g, "i")
    .normalize("NFD")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const grupDersIndex = new Map<string, Konu[]>();
for (const k of KONULAR) {
  const key = `${k.grup}|${k.ders}`;
  const arr = grupDersIndex.get(key) ?? [];
  arr.push(k);
  grupDersIndex.set(key, arr);
}

const konuById = new Map(KONULAR.map((k) => [k.id, k]));

/**
 * dagilim konu adı → konular.json id listesi açık eşleştirme tablosu (bkz.
 * data/konu-gruplari.json). Hem "1 dagilim konusu → N konular.json kaydı"
 * (ör. "Paragraf" → 3 alt bölüm) hem de "isim birebir aynı değil ama aynı
 * konu" (ör. "Kaldırma Kuvveti" → "Sıvıların Kaldırma Kuvveti") durumlarını
 * kapsar. Genel substring eşleştirmesinin yerini alır — o, kısa/jenerik
 * konu adlarını (ör. "Temel Kavramlar") alakasız kayıtlarla yanlış
 * eşleştirebiliyordu (bkz. commit geçmişi / rapor).
 */
const konuGrubuIndex = new Map<string, string[]>();
for (const g of konuGruplariData.gruplar as KonuGrubu[]) {
  konuGrubuIndex.set(`${g.section}|${g.subjectKey}|${normalize(g.konu)}`, g.ids);
}

function ortalama(degerler: number[]): number {
  if (degerler.length === 0) return 0;
  return degerler.reduce((a, b) => a + b, 0) / degerler.length;
}

function grupOrtalamasi(konular: Konu[]): SureDagilimi {
  const video = ortalama(konular.map((k) => k.konuAnlatimSureSaniye).filter((v): v is number => v != null));
  const toplam = ortalama(konular.map((k) => k.calismaSureSaniye).filter((v): v is number => v != null));
  return { videoSaniye: video, soruCozumSaniye: Math.max(0, toplam - video), toplamSaniye: toplam };
}

const GENEL_ORTALAMA = grupOrtalamasi(KONULAR);

/**
 * Bir dagilim konusuna karşılık gelen konular.json kayıtlarını bulur:
 * 1. Önce `data/konu-gruplari.json`'da açık bir tanım var mı bakılır.
 * 2. Yoksa normalize edilmiş isimlerde TAM eşleşme aranır (substring DEĞİL —
 *    gevşek substring eşleştirmesi kısa/jenerik konu adlarını alakasız
 *    kayıtlarla yanlış eşleştiriyordu, bkz. "Temel Kavramlar" örneği).
 * 3. Hiçbiri yoksa boş dizi döner — çağıran taraf bunu "bilinmiyor" sayar.
 */
function eslesenKonular(section: "TYT" | "AYT", subjectKey: string, topicName: string): Konu[] {
  const grupKey = `${section}|${subjectKey}|${normalize(topicName)}`;
  const explicitIds = konuGrubuIndex.get(grupKey);
  if (explicitIds) {
    return explicitIds.map((id) => konuById.get(id)).filter((k): k is Konu => k != null);
  }

  const gruplar = konuGruplariIcin(section, subjectKey);
  const grupKonulari = gruplar.flatMap((g) => grupDersIndex.get(`${g.grup}|${g.ders}`) ?? []);
  const normTopic = normalize(topicName);
  return grupKonulari.filter((k) => normalize(k.ad) === normTopic);
}

/**
 * Bir dagilim konusunun (ör. tytDagilim.ts'teki "Paragraf") tahmini video
 * izleme + soru çözümü süresini `data/konular.json`'dan getirir. Konu adı
 * `eslesenKonular()` ile bulunur (açık grup tanımı → tam isim eşleşmesi)
 * ve eşleşenlerin süreleri toplanır. Eşleşme yoksa dersin ortalamasına, o
 * da yoksa genel ortalamaya düşer.
 */
export function estimateTopicDuration(section: "TYT" | "AYT", subjectKey: string, topicName: string): SureDagilimi {
  const gruplar = konuGruplariIcin(section, subjectKey);
  if (gruplar.length === 0) return GENEL_ORTALAMA;

  const grupKonulari = gruplar.flatMap((g) => grupDersIndex.get(`${g.grup}|${g.ders}`) ?? []);
  if (grupKonulari.length === 0) return GENEL_ORTALAMA;

  const eslesenler = eslesenKonular(section, subjectKey, topicName);
  const videoToplam = eslesenler.reduce((sum, k) => sum + (k.konuAnlatimSureSaniye ?? 0), 0);
  const calismaToplam = eslesenler.reduce((sum, k) => sum + (k.calismaSureSaniye ?? 0), 0);

  if (calismaToplam > 0) {
    return { videoSaniye: videoToplam, soruCozumSaniye: Math.max(0, calismaToplam - videoToplam), toplamSaniye: calismaToplam };
  }

  const grupOrt = grupOrtalamasi(grupKonulari);
  return grupOrt.toplamSaniye > 0 ? grupOrt : GENEL_ORTALAMA;
}

/** Toplam süre (sn) — gün/hafta bütçeleme hesaplarında kullanılır. */
export function estimateTopicSeconds(section: "TYT" | "AYT", subjectKey: string, topicName: string): number {
  return estimateTopicDuration(section, subjectKey, topicName).toplamSaniye;
}

/**
 * Bir dagilim konusunun `data/konular.json`'daki `frekans` (yıllık ortalama
 * soru sayısı) değerini getirir — aynı eşleştirme (normalize + iki yönlü
 * substring) `estimateTopicDuration` ile paylaşılır. Süre tahmininin
 * aksine burada grup/genel ortalamaya DÜŞMÜYORUZ: eşleşme yoksa veya
 * eşleşenlerin hiçbirinde frekans yoksa `null` döner — çağıran taraf bunu
 * "bilinmiyor" olarak ele alıp mevcut (ham) sırayı korumalı.
 */
export function estimateTopicFrekans(section: "TYT" | "AYT", subjectKey: string, topicName: string): number | null {
  const eslesenler = eslesenKonular(section, subjectKey, topicName);
  const degerler = eslesenler.map((k) => k.frekans).filter((v): v is number => v != null);
  if (degerler.length === 0) return null;
  return degerler.reduce((a, b) => a + b, 0);
}

/** Geliştirme sırasında hiç eşleşme bulamayan dagilim konularını tespit etmek için. */
export function _debugUnmatched(section: "TYT" | "AYT", subjectKey: string, topicName: string): boolean {
  return eslesenKonular(section, subjectKey, topicName).length === 0;
}

/**
 * Bir dagilim konusunun (ör. "Fonksiyonlar") `data/konular.json`'daki gerçek
 * id'lerini döner — önkoşul kontrolü (bkz. utils/onkosulKontrolu.ts) bu id'ler
 * üzerinden `data/konu-onkosullari.json`'a bakar. Eşleşme yoksa boş dizi.
 */
export function konuIdsForTopic(section: "TYT" | "AYT", subjectKey: string, topicName: string): string[] {
  return eslesenKonular(section, subjectKey, topicName).map((k) => k.id);
}
