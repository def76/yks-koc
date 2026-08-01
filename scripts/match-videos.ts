/**
 * data/videolar.json'daki her videoyu önce türüne göre sınıflandırır
 * (scripts/lib/classify.ts), sonra SADECE "konu-anlatimi" türündekileri
 * data/konu-aliaslari.json'daki takma ad sözlüğüyle eşleştirir.
 *
 * ESKİ yöntem (video başlığının tamamını konu.ad ile karakter-benzerliği
 * üzerinden karşılaştırmak) çalışmıyordu çünkü kamp videoları bizim konu
 * listemizden çok daha ince bölünmüş (ör. "Faktöriyel", "Asal Sayılar",
 * "Ardışık Sayılar" hepsi bizde tek "Temel Kavramlar" konusu altında).
 * YENİ yöntem:
 *   1) Başlıktan konu SEGMENTİNİ çıkar (scripts/lib/segment.ts)
 *   2) Segmenti normalize et (Türkçe katla + sondaki sayı ekini at)
 *   3) data/kapsam-disi-konular.json'da TAM eşleşme varsa -> kapsamDisi:true,
 *      konuId:null, eşleştirme denenmez, rapora girmez (TYT'de değil AYT'de
 *      olan içerik — ör. "2. Dereceden Denklemler", "Binom", "Karmaşık Sayılar")
 *   4) Alias sözlüğünde TAM eşleşme ara -> "yuksek"
 *   5) Yoksa alias'lar üzerinde fuzzy dene (eşik ALIAS_FUZZY_ESIGI) -> "dusuk"
 *      (konuId yine de en iyi tahminle atanır — elle onay/düzeltme bekliyor)
 *   6) O da olmazsa null bırak ve rapora yaz
 *
 * - "konu-anlatimi" DIŞINDAKİ türler (soru-cozumu, tekrar, tanitim, shorts)
 *   hiç eşleştirmeye sokulmaz — konuId: null, eslesmeGuveni: null.
 * - eslesmeGuveni: "manuel" olan kayıtlara HİÇBİR ALANI (videoTipi/kapsamDisi
 *   dahil) DOKUNULMAZ — elle yapılmış bir düzeltme tamamen kilitlenir.
 * - altDers doluysa arama SADECE o dersin (konu.ders) konularıyla sınırlı kalır.
 *
 * Kullanım: npm run match-videos
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { existsSync } from "node:fs";
import { classifyVideoTitle } from "./lib/classify.ts";
import { readJson, writeJsonPretty } from "./lib/fsJson.ts";
import { diceCoefficient } from "./lib/normalize.ts";
import { konuSegmentiCikar, segmentiNormallestir } from "./lib/segment.ts";
import { ALIAS_FUZZY_ESIGI, PATHS } from "./config.ts";
import type { Kaynak, Konu, VideoKaydi } from "./types.ts";

interface AliasSkoru {
  konuId: string;
  alias: string;
  skor: number;
}

interface DusukKayit {
  video: VideoKaydi;
  kaynak: Kaynak | undefined;
  segment: string;
  enYakinlar: AliasSkoru[];
}

function main() {
  const konular = readJson<Konu[]>(PATHS.konular);
  const kaynaklar = readJson<Kaynak[]>(PATHS.kaynaklar);
  const videolar = readJson<VideoKaydi[]>(PATHS.videolar);
  const aliaslar = existsSync(PATHS.konuAliaslari) ? readJson<Record<string, string[]>>(PATHS.konuAliaslari) : {};
  const kapsamDisiSegmentleri = new Set(
    existsSync(PATHS.kapsamDisiKonular) ? readJson<{ segmentler: string[] }>(PATHS.kapsamDisiKonular).segmentler : []
  );

  const kaynakById = new Map(kaynaklar.map((k) => [k.id, k]));
  const konuById = new Map(konular.map((k) => [k.id, k]));

  const konularByGrup = new Map<string, Konu[]>();
  for (const k of konular) {
    const liste = konularByGrup.get(k.grup) ?? [];
    liste.push(k);
    konularByGrup.set(k.grup, liste);
  }

  function adaylariBul(kaynak: Kaynak | undefined): Konu[] {
    const grupAdaylari = kaynak ? (konularByGrup.get(kaynak.ders) ?? []) : [];
    return kaynak?.altDers ? grupAdaylari.filter((k) => k.ders === kaynak.altDers) : grupAdaylari;
  }

  let yuksekSayisi = 0;
  let fuzzySayisi = 0;
  let hicSayisi = 0;
  let manuelKorunan = 0;
  let adaysizSayisi = 0;
  let kapsamDisiSayisi = 0;
  const tipDagilimi: Record<string, number> = {};
  const dusukKayitlar: DusukKayit[] = [];
  const coklaAliasUyarilari: string[] = [];

  const guncellenmis: VideoKaydi[] = videolar.map((video) => {
    if (video.eslesmeGuveni === "manuel") {
      manuelKorunan++;
      tipDagilimi[video.videoTipi] = (tipDagilimi[video.videoTipi] ?? 0) + 1;
      return video; // videoTipi, kapsamDisi, konuId, eslesmeGuveni — HİÇBİRİNE dokunma
    }

    const videoTipi = classifyVideoTitle(video.baslik);
    tipDagilimi[videoTipi] = (tipDagilimi[videoTipi] ?? 0) + 1;

    if (videoTipi !== "konu-anlatimi") {
      return { ...video, videoTipi, konuId: null, eslesmeGuveni: null, kapsamDisi: false };
    }

    const kaynak = kaynakById.get(video.kaynakId);
    const adaylar = adaylariBul(kaynak);
    if (adaylar.length === 0) {
      adaysizSayisi++;
      hicSayisi++;
      dusukKayitlar.push({ video: { ...video, videoTipi }, kaynak, segment: "(aday yok)", enYakinlar: [] });
      return { ...video, videoTipi, konuId: null, eslesmeGuveni: "dusuk", kapsamDisi: false };
    }

    const hamSegment = konuSegmentiCikar(video.baslik, kaynak);
    const segmentNorm = segmentiNormallestir(hamSegment);

    if (kapsamDisiSegmentleri.has(segmentNorm)) {
      kapsamDisiSayisi++;
      return { ...video, videoTipi, konuId: null, eslesmeGuveni: null, kapsamDisi: true };
    }

    // 1) TAM eşleşme
    const tamEslesenler: string[] = [];
    for (const konu of adaylar) {
      const konuAliaslari = aliaslar[konu.id] ?? [];
      if (konuAliaslari.includes(segmentNorm)) tamEslesenler.push(konu.id);
    }
    if (tamEslesenler.length >= 1) {
      if (tamEslesenler.length > 1) {
        coklaAliasUyarilari.push(`"${segmentNorm}" alias'ı birden fazla konuda tanımlı: ${tamEslesenler.join(", ")}`);
      }
      yuksekSayisi++;
      return { ...video, videoTipi, konuId: tamEslesenler[0], eslesmeGuveni: "yuksek", kapsamDisi: false };
    }

    // 2) fuzzy
    const tumSkorlar: AliasSkoru[] = [];
    for (const konu of adaylar) {
      for (const alias of aliaslar[konu.id] ?? []) {
        tumSkorlar.push({ konuId: konu.id, alias, skor: diceCoefficient(segmentNorm, alias) });
      }
    }
    tumSkorlar.sort((a, b) => b.skor - a.skor);
    const enIyi = tumSkorlar[0];

    if (enIyi && enIyi.skor >= ALIAS_FUZZY_ESIGI) {
      fuzzySayisi++;
      dusukKayitlar.push({ video: { ...video, videoTipi }, kaynak, segment: segmentNorm, enYakinlar: tumSkorlar.slice(0, 3) });
      return { ...video, videoTipi, konuId: enIyi.konuId, eslesmeGuveni: "dusuk", kapsamDisi: false };
    }

    // 3) hiç eşleşme yok
    hicSayisi++;
    dusukKayitlar.push({ video: { ...video, videoTipi }, kaynak, segment: segmentNorm, enYakinlar: tumSkorlar.slice(0, 3) });
    return { ...video, videoTipi, konuId: null, eslesmeGuveni: "dusuk", kapsamDisi: false };
  });

  writeJsonPretty(PATHS.videolar, guncellenmis);

  mkdirSync(dirname(PATHS.eslesmeyenRapor), { recursive: true });
  const satirlar: string[] = [
    "# Eşleşmeyen / Düşük Güvenli Videolar",
    "",
    `${dusukKayitlar.length} "konu-anlatimi" videosu yüksek güvenle eşleşmedi. Bazılarında fuzzy ` +
      "tahmin (konuId atanmış, eslesmeGuveni: \"dusuk\") var, bazılarında hiç yok. Uygunsa " +
      '`data/videolar.json`\'da `konuId`\'yi elle düzelt/yaz ve `eslesmeGuveni`\'ni `"manuel"` yap. ' +
      '(kapsamDisi:true işaretli videolar burada YOK — bkz. data/kapsam-disi-konular.json.)',
    "",
  ];
  for (const { video, kaynak, segment, enYakinlar } of dusukKayitlar) {
    satirlar.push(`## ${video.baslik}`);
    const dersEtiket = kaynak ? `ders: ${kaynak.ders}${kaynak.altDers ? ` / altDers: ${kaynak.altDers}` : ""}` : null;
    satirlar.push(`- videoId: \`${video.videoId}\` | kaynakId: \`${video.kaynakId}\`${dersEtiket ? ` (${dersEtiket})` : " — **kaynaklar.json'da bulunamadı**"}`);
    satirlar.push(`- çıkarılan segment: \`${segment}\`${video.konuId ? ` | fuzzy tahmin: **${konuById.get(video.konuId)?.ad}**` : ""}`);
    if (enYakinlar.length > 0) {
      for (const a of enYakinlar) satirlar.push(`  - %${(a.skor * 100).toFixed(0)} — ${konuById.get(a.konuId)?.ad} (alias: "${a.alias}")`);
    }
    satirlar.push("");
  }
  writeFileSync(PATHS.eslesmeyenRapor, satirlar.join("\n"), "utf8");

  console.log("Video türü dağılımı:", tipDagilimi);
  console.log(`\n"konu-anlatimi" için — Tam eşleşme (yuksek): ${yuksekSayisi}`);
  console.log(`"konu-anlatimi" için — Fuzzy eşleşme (dusuk, konuId atanmış): ${fuzzySayisi}`);
  console.log(`"konu-anlatimi" için — Hiç eşleşme yok (dusuk, konuId null): ${hicSayisi}${adaysizSayisi > 0 ? ` (${adaysizSayisi} tanesinde hiç aday yok)` : ""}`);
  console.log(`Kapsam-dışı (AYT içeriği, TYT kaynağında): ${kapsamDisiSayisi}`);
  console.log(`Manuel (dokunulmadı): ${manuelKorunan}`);
  if (coklaAliasUyarilari.length > 0) {
    console.log("\nUYARI — birden fazla konuda tanımlı alias'lar (konu-aliaslari.json'da veri kalitesi sorunu):");
    for (const u of coklaAliasUyarilari) console.log("  - " + u);
  }
  console.log(`\nRapor: ${PATHS.eslesmeyenRapor}`);
}

main();
