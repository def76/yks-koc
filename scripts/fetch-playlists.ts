/**
 * data/kaynaklar.json'daki her playlist'i YouTube Data API v3 üzerinden çeker
 * (scraping yok) ve data/videolar.json'u günceller.
 *
 * İdempotent: bir video daha önce çekilmiş ve konuId/eslesmeGuveni elle veya
 * match-videos.ts tarafından atanmışsa, bu script o eşleşmeyi KORUR — sadece
 * baslik/sureSaniye/sira gibi YouTube'dan gelen alanları tazeler ve yeni
 * videoları ekler. videoTipi'yi sınıflandırmaz (bu match-videos.ts'in işi);
 * mevcut videolar için eski değeri korur, yeni videolar için "konu-anlatimi" yazar.
 *
 * Kullanım: npm run fetch-playlists   (YOUTUBE_API_KEY .env'de olmalı)
 */
import { existsSync } from "node:fs";
import { loadEnv, requireEnv } from "./lib/env.ts";
import { readJson, writeJsonPretty } from "./lib/fsJson.ts";
import { fetchPlaylistItems, fetchVideoDetails } from "./lib/youtube.ts";
import { PATHS } from "./config.ts";
import type { Kaynak, VideoKaydi } from "./types.ts";

loadEnv();

interface AtlananKayit {
  kaynakId: string;
  videoId: string;
  baslik: string;
  neden: string;
}

async function main() {
  const apiKey = requireEnv("YOUTUBE_API_KEY");
  const kaynaklar = readJson<Kaynak[]>(PATHS.kaynaklar);
  const mevcutVideolar = existsSync(PATHS.videolar) ? readJson<VideoKaydi[]>(PATHS.videolar) : [];
  const mevcutById = new Map(mevcutVideolar.map((v) => [v.videoId, v]));

  const sonuc: VideoKaydi[] = [];
  const atlanan: AtlananKayit[] = [];
  let yeniSayisi = 0;

  for (const kaynak of kaynaklar) {
    if (!kaynak.playlistId) {
      console.log(`[atla] ${kaynak.id}: playlistId boş, geçildi (henüz doldurulmamış).`);
      continue;
    }

    console.log(`[çek] ${kaynak.id} (${kaynak.hoca} — ${kaynak.ders})...`);
    const playlistItems = await fetchPlaylistItems(kaynak.playlistId, apiKey);

    const canliItems = playlistItems.filter((it) => !it.erisilemez);
    for (const it of playlistItems.filter((it) => it.erisilemez)) {
      atlanan.push({ kaynakId: kaynak.id, videoId: it.videoId, baslik: it.baslik, neden: "playlist içinde silinmiş/gizli görünüyor" });
    }

    const detaylar = await fetchVideoDetails(
      canliItems.map((it) => it.videoId),
      apiKey
    );

    for (const it of canliItems) {
      const detay = detaylar.get(it.videoId);
      if (!detay) {
        atlanan.push({
          kaynakId: kaynak.id,
          videoId: it.videoId,
          baslik: it.baslik,
          neden: "videos.list'te bulunamadı (muhtemelen kaldırılmış)",
        });
        continue;
      }

      const oncekiKayit = mevcutById.get(it.videoId);
      sonuc.push({
        videoId: it.videoId,
        kaynakId: kaynak.id,
        baslik: detay.baslik || it.baslik,
        sureSaniye: detay.sureSaniye,
        sira: it.sira,
        // videoTipi burada sınıflandırılmıyor — match-videos.ts her çalıştırmada
        // başlıktan yeniden hesaplar. Yeni videolar için geçici varsayılan
        // (classify.ts'in de varsayılanı) "konu-anlatimi".
        videoTipi: oncekiKayit?.videoTipi ?? "konu-anlatimi",
        konuId: oncekiKayit?.konuId ?? null,
        eslesmeGuveni: oncekiKayit?.eslesmeGuveni ?? null,
        kapsamDisi: oncekiKayit?.kapsamDisi ?? false,
      });
      if (!oncekiKayit) yeniSayisi++;
    }
  }

  // playlistId'si bu çalıştırmada boş bırakılan (henüz doldurulmamış veya kaynaklar.json'dan
  // çıkarılmamış) kaynaklara ait eski video kayıtlarını sessizce silme — elle yapılmış
  // eşleştirmeler kaybolmasın.
  const islenenKaynakIdler = new Set(kaynaklar.filter((k) => k.playlistId).map((k) => k.id));
  for (const eski of mevcutVideolar) {
    if (!islenenKaynakIdler.has(eski.kaynakId)) sonuc.push(eski);
  }

  sonuc.sort((a, b) => (a.kaynakId === b.kaynakId ? a.sira - b.sira : a.kaynakId.localeCompare(b.kaynakId)));
  writeJsonPretty(PATHS.videolar, sonuc);

  console.log(`\nToplam video: ${sonuc.length} (yeni: ${yeniSayisi})`);
  if (atlanan.length > 0) {
    console.log(`Atlanan/erişilemeyen: ${atlanan.length}`);
    for (const a of atlanan) console.log(`  - [${a.kaynakId}] ${a.videoId} "${a.baslik}" -> ${a.neden}`);
  }
  console.log(`\nYazıldı: ${PATHS.videolar}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
