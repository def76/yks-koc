/**
 * Her konu için:
 *   konuAnlatimSureSaniye = o konuya eşleşen "konu-anlatimi" videolarının toplam
 *                            süresi, hoca bazında ayrı toplanıp hocalar arası
 *                            MEDYAN alınarak (aykırı değerler bir tek aşırı
 *                            uzun/kısa kamptan etkilenmesin diye)
 *   calismaSureSaniye     = konuAnlatimSureSaniye * EK_CALISMA_KATSAYISI
 *
 * KARAR: "soru-cozumu" videoları artık süreye HİÇ girmiyor (ne konuAnlatimSure'a
 * ne calismaSure'a) — kendi soru bankası çözümü + tekrar artık EK_CALISMA_KATSAYISI
 * içinde varsayılıyor. soruCozumSureSaniye alanı Konu tipinde (types.ts) ileride
 * kullanılmak üzere DURUYOR ama bu script onu hesaplamıyor ve konular.json'a yazmıyor.
 *
 * Sadece eslesmeGuveni "yuksek" veya "manuel" olan videolar sayılır — "dusuk"
 * güvenli eşleşmeler süre hesabına katılmaz (yanlış eşleşme süreyi bozabilir).
 * match-videos.ts zaten sadece "konu-anlatimi" videoları eşleştirdiği için burada
 * ayrıca videoTipi filtresi de uygulanıyor (çift güvence).
 *
 * konular.json'u YERİNDE günceller (konuAnlatimSureSaniye/calismaSureSaniye alanları
 * eklenir/güncellenir, diğer alanlara dokunulmaz). NOT: dosya tek-satır-per-konu
 * biçiminde yeniden yazılır; konu grupları arasındaki kozmetik boş satırlar kaybolur.
 *
 * Kullanım:
 *   npm run hesapla-sureler            # konular.json'u günceller
 *   npm run hesapla-sureler -- --dry-run   # sadece raporu basar, dosyaya yazmaz
 */
import { writeFileSync } from "node:fs";
import { readJson } from "./lib/fsJson.ts";
import { EK_CALISMA_KATSAYISI, PATHS } from "./config.ts";
import type { Kaynak, Konu, VideoKaydi } from "./types.ts";

const DRY_RUN = process.argv.includes("--dry-run");

function medyan(sayilar: number[]): number {
  const s = [...sayilar].sort((a, b) => a - b);
  const orta = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[orta - 1] + s[orta]) / 2 : s[orta];
}

/** Mevcut konular.json'daki tek-satır { "id": ..., ... } biçimini korur. */
function formatKonuSatiri(konu: Konu): string {
  const parcalar = [
    `"id": ${JSON.stringify(konu.id)}`,
    `"oturum": ${JSON.stringify(konu.oturum)}`,
    `"grup": ${JSON.stringify(konu.grup)}`,
    `"ders": ${JSON.stringify(konu.ders)}`,
    `"ad": ${JSON.stringify(konu.ad)}`,
    `"sinif": ${JSON.stringify(konu.sinif)}`,
    `"alanlar": [${konu.alanlar.map((a) => JSON.stringify(a)).join(", ")}]`,
    `"konuAnlatimSureSaniye": ${JSON.stringify(konu.konuAnlatimSureSaniye ?? null)}`,
    `"calismaSureSaniye": ${JSON.stringify(konu.calismaSureSaniye ?? null)}`,
  ];
  return `  { ${parcalar.join(", ")} }`;
}

function fmtSaat(saniye: number): string {
  return (saniye / 3600).toFixed(2);
}

function main() {
  const konular = readJson<Konu[]>(PATHS.konular);
  const videolar = readJson<VideoKaydi[]>(PATHS.videolar);
  const kaynaklar = readJson<Kaynak[]>(PATHS.kaynaklar);
  const kaynakById = new Map(kaynaklar.map((k) => [k.id, k]));

  const konuAnlatimVideolari = videolar.filter(
    (v): v is VideoKaydi & { konuId: string } =>
      v.videoTipi === "konu-anlatimi" && v.konuId !== null && (v.eslesmeGuveni === "yuksek" || v.eslesmeGuveni === "manuel")
  );

  // konuId -> kaynakId -> toplam süre (saniye)
  const konuKaynakSure = new Map<string, Map<string, number>>();
  for (const v of konuAnlatimVideolari) {
    const kaynakMap = konuKaynakSure.get(v.konuId) ?? new Map<string, number>();
    kaynakMap.set(v.kaynakId, (kaynakMap.get(v.kaynakId) ?? 0) + v.sureSaniye);
    konuKaynakSure.set(v.konuId, kaynakMap);
  }

  const videosuzKonular: string[] = [];
  const guncellenmisKonular: Konu[] = konular.map((konu) => {
    const kaynakMap = konuKaynakSure.get(konu.id);
    if (!kaynakMap || kaynakMap.size === 0) {
      videosuzKonular.push(`${konu.grup} / ${konu.ad}`);
      return { ...konu, konuAnlatimSureSaniye: null, calismaSureSaniye: null };
    }
    const hocaToplamlari = [...kaynakMap.values()];
    const konuAnlatimSure = Math.round(medyan(hocaToplamlari));
    const calismaSure = Math.round(konuAnlatimSure * EK_CALISMA_KATSAYISI);
    return { ...konu, konuAnlatimSureSaniye: konuAnlatimSure, calismaSureSaniye: calismaSure };
  });

  if (!DRY_RUN) {
    const icerik = `[\n${guncellenmisKonular.map(formatKonuSatiri).join(",\n")}\n]\n`;
    writeFileSync(PATHS.konular, icerik, "utf8");
  }

  const doluSayisi = guncellenmisKonular.length - videosuzKonular.length;
  console.log(`${DRY_RUN ? "[--dry-run, konular.json'a YAZILMADI] " : ""}${doluSayisi}/${guncellenmisKonular.length} konu için süre hesaplandı.`);
  console.log(`EK_CALISMA_KATSAYISI = ${EK_CALISMA_KATSAYISI}`);

  // Konu bazlı hoca-kırılım tablosu (sadece en az 1 eşleşmesi olan konular).
  const kaynakSirasi = [...new Set(konuAnlatimVideolari.map((v) => v.kaynakId))];
  if (kaynakSirasi.length > 0) {
    const basliklar = kaynakSirasi.map((id) => kaynakById.get(id)?.hoca ?? id);
    console.log(`\nKonu | ${basliklar.join(" | ")} | medyan | calismaSure  (saat)`);
    for (const konu of guncellenmisKonular) {
      const kaynakMap = konuKaynakSure.get(konu.id);
      if (!kaynakMap) continue;
      const hucreler = kaynakSirasi.map((id) => (kaynakMap.has(id) ? fmtSaat(kaynakMap.get(id)!) : "-"));
      console.log(`${konu.ad} | ${hucreler.join(" | ")} | ${fmtSaat(konu.konuAnlatimSureSaniye!)} | ${fmtSaat(konu.calismaSureSaniye!)}`);
    }
  }

  if (videosuzKonular.length > 0) {
    console.log(`\nHiç "konu-anlatimi" videosu eşleşmemiş konular (${videosuzKonular.length}):`);
    for (const v of videosuzKonular) console.log(`  - ${v}`);
  }
}

main();
