import { YOUTUBE_API_BASE } from "../config.ts";

export interface PlaylistItemOzet {
  videoId: string;
  baslik: string;
  /** Playlist içindeki 1 tabanlı sıra. */
  sira: number;
  /** playlistItems.list zaten "Private video" / "Deleted video" gibi bir yer tutucu döndürdüyse true. */
  erisilemez: boolean;
}

/** Bir playlist'teki tüm videoları (sayfalama dahil) çeker. Scraping değil, resmi YouTube Data API v3. */
export async function fetchPlaylistItems(playlistId: string, apiKey: string): Promise<PlaylistItemOzet[]> {
  const items: PlaylistItemOzet[] = [];
  let pageToken: string | undefined;

  do {
    const url = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
    url.searchParams.set("part", "snippet,status");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", playlistId);
    url.searchParams.set("key", apiKey);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`playlistItems.list başarısız (${res.status}) [${playlistId}]: ${await res.text()}`);
    }
    const json = (await res.json()) as {
      items?: Array<{
        snippet?: { title?: string; position?: number; resourceId?: { videoId?: string } };
        status?: { privacyStatus?: string };
      }>;
      nextPageToken?: string;
    };

    for (const item of json.items ?? []) {
      const videoId = item.snippet?.resourceId?.videoId;
      if (!videoId) continue;
      const baslik = item.snippet?.title ?? "";
      const erisilemez =
        baslik === "Private video" ||
        baslik === "Deleted video" ||
        item.status?.privacyStatus === "privacyStatusUnspecified";
      items.push({ videoId, baslik, sira: (item.snippet?.position ?? items.length) + 1, erisilemez });
    }
    pageToken = json.nextPageToken;
  } while (pageToken);

  return items;
}

export interface VideoDetay {
  videoId: string;
  baslik: string;
  sureSaniye: number;
}

/** "PT1H2M10S" gibi ISO 8601 süreyi saniyeye çevirir. */
export function parseIso8601Duration(duration: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration);
  if (!match) return 0;
  const [, h, m, s] = match;
  return Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
}

/**
 * Verilen videoId'leri 50'şerli batch'ler halinde videos.list ile sorgular.
 * Silinmiş/erişilemez videolar dönen Map'te bulunmaz — çağıran taraf eksikleri kendi tespit eder.
 */
export async function fetchVideoDetails(videoIds: string[], apiKey: string): Promise<Map<string, VideoDetay>> {
  const result = new Map<string, VideoDetay>();

  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    if (batch.length === 0) continue;

    const url = new URL(`${YOUTUBE_API_BASE}/videos`);
    url.searchParams.set("part", "snippet,contentDetails,status");
    url.searchParams.set("id", batch.join(","));
    url.searchParams.set("key", apiKey);

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`videos.list başarısız (${res.status}): ${await res.text()}`);
    }
    const json = (await res.json()) as {
      items?: Array<{
        id: string;
        snippet?: { title?: string };
        contentDetails?: { duration?: string };
      }>;
    };

    for (const item of json.items ?? []) {
      result.set(item.id, {
        videoId: item.id,
        baslik: item.snippet?.title ?? "",
        sureSaniye: parseIso8601Duration(item.contentDetails?.duration ?? "PT0S"),
      });
    }
  }

  return result;
}
