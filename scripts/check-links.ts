/**
 * data/videolar.json'daki tüm videoId'leri YouTube Data API v3 üzerinden
 * kontrol eder; artık erişilemeyen (silinmiş/gizlenmiş) videoları
 * reports/link-kontrolu.md'ye yazar. Aylık çalıştırılması düşünülmüştür.
 *
 * Kullanım: npm run check-links
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { loadEnv, requireEnv } from "./lib/env.ts";
import { readJson } from "./lib/fsJson.ts";
import { fetchVideoDetails } from "./lib/youtube.ts";
import { PATHS } from "./config.ts";
import type { VideoKaydi } from "./types.ts";

loadEnv();

async function main() {
  const apiKey = requireEnv("YOUTUBE_API_KEY");
  const videolar = readJson<VideoKaydi[]>(PATHS.videolar);
  const benzersizIdler = [...new Set(videolar.map((v) => v.videoId))];

  console.log(`${benzersizIdler.length} video kontrol ediliyor...`);
  const detaylar = await fetchVideoDetails(benzersizIdler, apiKey);

  const kirikVideolar = videolar.filter((v) => !detaylar.has(v.videoId));

  mkdirSync(dirname(PATHS.linkRapor), { recursive: true });
  const tarih = new Date().toISOString().slice(0, 10);
  const satirlar = [
    `# Link Kontrolü — ${tarih}`,
    "",
    `${benzersizIdler.length} benzersiz video kontrol edildi, ${kirikVideolar.length} tanesi artık erişilemez.`,
    "",
  ];
  if (kirikVideolar.length > 0) {
    satirlar.push("| videoId | başlık | kaynakId | konuId |");
    satirlar.push("|---|---|---|---|");
    for (const v of kirikVideolar) {
      satirlar.push(`| \`${v.videoId}\` | ${v.baslik} | ${v.kaynakId} | ${v.konuId ?? "-"} |`);
    }
  }
  writeFileSync(PATHS.linkRapor, satirlar.join("\n") + "\n", "utf8");

  console.log(`Kırık video: ${kirikVideolar.length}`);
  console.log(`Rapor: ${PATHS.linkRapor}`);
  if (kirikVideolar.length > 0) {
    console.log("Not: kırık videoları data/videolar.json'dan çıkarmak ve gerekirse fetch-playlists'i tekrar çalıştırmak sana kalıyor (bu script sadece raporlar, silmez).");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
