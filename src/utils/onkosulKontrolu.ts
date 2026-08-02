import konuOnkosullariData from "../../data/konu-onkosullari.json";
import { TYT_TOPIC_DAGILIMI } from "@/constants/tytDagilim";
import { AYT_TOPIC_DAGILIMI } from "@/constants/aytDagilim";
import { konuIdsForTopic } from "@/utils/topicDurations";

interface OnkosulSatiri {
  konuId: string;
  zorunlu: string[];
  onerilen: string[];
}
const ZORUNLU_MAP = new Map<string, string[]>(
  (konuOnkosullariData as OnkosulSatiri[]).map((r) => [r.konuId, r.zorunlu])
);
const ONERILEN_MAP = new Map<string, string[]>(
  (konuOnkosullariData as OnkosulSatiri[]).map((r) => [r.konuId, r.onerilen])
);

interface DagilimKonuRef {
  section: "TYT" | "AYT";
  subjectKey: string;
  topicName: string;
}

/**
 * `data/konular.json` id'sinden, o id'nin app'te GERÇEKTEN işaretlenebilir
 * (getStatus ile takip edilen) dagilim konusuna/konularına dönüş haritası.
 * Bir id, konu-gruplari.json'daki gruplamalar yüzünden birden fazla dagilim
 * kartına karşılık gelebilir (ör. "Kümeler - Kartezyen Çarpım" ve "Mantık"
 * ikisi de aynı konular.json id'sine bağlanır) — bu durumda önkoşul olarak o
 * id'nin TAMAMLANMIŞ sayılması için karşılık gelen dagilim kartlarının HEPSİNİN
 * "tamamlandi" olması aranır (bkz. onkosullarTamamlandiMi).
 *
 * Matematik/Geometri/Fizik/Kimya (TYT+AYT) taranıyor — önkoşul sistemi
 * şimdilik bu dört dersin pilotu (bkz. data/konu-onkosullari.json).
 */
const ID_TO_DAGILIM_KONULARI = new Map<string, DagilimKonuRef[]>();
function indexle(section: "TYT" | "AYT", subjectKey: string, konular: { konu: string }[]) {
  for (const k of konular) {
    for (const id of konuIdsForTopic(section, subjectKey, k.konu)) {
      const ref: DagilimKonuRef = { section, subjectKey, topicName: k.konu };
      const liste = ID_TO_DAGILIM_KONULARI.get(id) ?? [];
      liste.push(ref);
      ID_TO_DAGILIM_KONULARI.set(id, liste);
    }
  }
}
indexle("TYT", "matematik", TYT_TOPIC_DAGILIMI.matematik.konular);
indexle("TYT", "geometri", TYT_TOPIC_DAGILIMI.geometri.konular);
indexle("TYT", "fizik", TYT_TOPIC_DAGILIMI.fizik.konular);
indexle("TYT", "kimya", TYT_TOPIC_DAGILIMI.kimya.konular);
indexle("AYT", "matematik", AYT_TOPIC_DAGILIMI.matematik.konular);
indexle("AYT", "geometri", AYT_TOPIC_DAGILIMI.geometri.konular);
indexle("AYT", "fizik", AYT_TOPIC_DAGILIMI.fizik.konular);
indexle("AYT", "kimya", AYT_TOPIC_DAGILIMI.kimya.konular);

function ayniKonuMu(a: DagilimKonuRef, b: DagilimKonuRef): boolean {
  return a.section === b.section && a.subjectKey === b.subjectKey && a.topicName === b.topicName;
}

/**
 * Bir (section, subjectKey, topicName) dagilim konusunun, verilen haritadaki
 * (zorunlu ya da önerilen) TÜM önkoşulları tamamlanmış mı? getStatusFn,
 * useTopicProgress'in getStatus'u.
 *
 * - Konunun haritada (kendi konular.json id'leri üzerinden) hiç önkoşul
 *   kaydı yoksa: true (etkilenmez, normal davranış).
 * - Bir önkoşul id'si hiçbir dagilim kartına karşılık gelmiyorsa (ör. henüz
 *   dagilim verisinde ayrı bir kart olarak işaretlenemeyen "Birinci Dereceden
 *   Denklemler ve Eşitsizlikler" gibi "yetim" id'ler): o önkoşul kontrolü
 *   atlanır — bilinmeyen/işaretlenemeyen bir önkoşul öğrenciyi SONSUZA kadar
 *   engellememeli.
 * - Bir önkoşul, kontrol edilen konunun KENDİSİYLE aynı dagilim kartına
 *   çözümleniyorsa (ör. "Trigonometri" tek kart ama iki konular.json id'sine
 *   bölünmüş, biri diğerini önkoşul gösteriyor) bu döngüsel/kendine referans
 *   durumu atlanır — yoksa konu kendi kendini asla tamamlanmamış sayıp
 *   sonsuza dek listeye hiç girmezdi.
 */
function haritadanTamamlandiMi(
  harita: Map<string, string[]>,
  section: "TYT" | "AYT",
  subjectKey: string,
  topicName: string,
  getStatusFn: (section: "TYT" | "AYT", subjectKey: string, topic: string) => string
): boolean {
  const kendiRef: DagilimKonuRef = { section, subjectKey, topicName };
  const kendiIdler = konuIdsForTopic(section, subjectKey, topicName);

  const onkosulIdSeti = new Set<string>();
  for (const id of kendiIdler) {
    for (const onkosulId of harita.get(id) ?? []) onkosulIdSeti.add(onkosulId);
  }
  if (onkosulIdSeti.size === 0) return true;

  for (const onkosulId of onkosulIdSeti) {
    const dagilimKonulari = ID_TO_DAGILIM_KONULARI.get(onkosulId);
    if (!dagilimKonulari || dagilimKonulari.length === 0) continue; // izlenemeyen önkoşul: engellemez

    for (const dk of dagilimKonulari) {
      if (ayniKonuMu(dk, kendiRef)) continue; // kendine referans: no-op
      if (getStatusFn(dk.section, dk.subjectKey, dk.topicName) !== "tamamlandi") return false;
    }
  }
  return true;
}

/** Zorunlu önkoşullar tamamlanmamışsa konu remainingTopics'ten tamamen çıkarılır (sert kilit). */
export function onkosullarTamamlandiMi(
  section: "TYT" | "AYT",
  subjectKey: string,
  topicName: string,
  getStatusFn: (section: "TYT" | "AYT", subjectKey: string, topic: string) => string
): boolean {
  return haritadanTamamlandiMi(ZORUNLU_MAP, section, subjectKey, topicName, getStatusFn);
}

/**
 * Önerilen (recommended) önkoşullar tamamlanmamışsa konu listeden çıkarılmaz,
 * sadece sırada geriye atılır — bkz. kullanım yeri useKocProgramiState.ts.
 */
export function onerilenOnkosullarTamamlandiMi(
  section: "TYT" | "AYT",
  subjectKey: string,
  topicName: string,
  getStatusFn: (section: "TYT" | "AYT", subjectKey: string, topic: string) => string
): boolean {
  return haritadanTamamlandiMi(ONERILEN_MAP, section, subjectKey, topicName, getStatusFn);
}

export interface PrereqHubSonucu {
  topicId: string;
  prereqHubCount: number;
}

/**
 * FAZ 3.1 — "prerequisite hub" sayacı: her konuId için, data/konu-onkosullari.json'da
 * o id'yi ZORUNLU ya da ÖNERİLEN önkoşul olarak gösteren FARKLI konu sayısı (birleşim —
 * bir konu hem zorunlu hem önerilen olarak aynı id'yi gösterse bile bir kez sayılır).
 * `data/konular.json`'ın kendisinde satılık DEĞİL — konu-onkosullari.json değiştiğinde
 * otomatik güncel kalması için modül yüklenirken BİR KEZ türetilir, hiçbir yere yazılmaz.
 * Bu, öncelik motorunun (FAZ 3.2) "kaç konuyu açan bir düğüm" sinyalini okuyacağı yer.
 */
const PREREQ_HUB_SAYILARI: Map<string, number> = (() => {
  const hub = new Map<string, number>();
  for (const row of konuOnkosullariData as OnkosulSatiri[]) {
    const bagimliOlunanlar = new Set<string>([...(row.zorunlu ?? []), ...(row.onerilen ?? [])]);
    for (const id of bagimliOlunanlar) hub.set(id, (hub.get(id) ?? 0) + 1);
  }
  return hub;
})();

/**
 * Bir konuId'nin kaç FARKLI konunun zorunlu/önerilen önkoşulu olduğunu döner.
 * Saf fonksiyon: konu-onkosullari.json sabit veri olduğu için aynı konuId için
 * her çağrıda her zaman aynı sonucu üretir. Hiç önkoşul kaydında geçmiyorsa 0.
 */
export function konuPrereqHubSayisi(konuId: string): number {
  return PREREQ_HUB_SAYILARI.get(konuId) ?? 0;
}

/** `konuPrereqHubSayisi`'nin FAZ 3.2 için hazır `{ topicId, prereqHubCount }` biçimi. */
export function konuPrereqHubSonucu(konuId: string): PrereqHubSonucu {
  return { topicId: konuId, prereqHubCount: konuPrereqHubSayisi(konuId) };
}

/** Sistemdeki (konu-onkosullari.json'da satırı olan) tüm konular için hub sayıları. */
export function tumKonularinPrereqHubSayilari(): PrereqHubSonucu[] {
  return (konuOnkosullariData as OnkosulSatiri[]).map((r) => konuPrereqHubSonucu(r.konuId));
}
