import { NextRequest, NextResponse } from 'next/server';

export interface MusicCatchTrack {
  id: string;
  source: 'itunes' | 'deezer' | 'youtube';
  title: string;
  artist: string;
  coverUrl: string;
  audioUrl: string;
  durationSec: number;
  detectedStartSec?: number;
}

function parseYouTubeTimestamp(rawT: string | null): number {
  if (!rawT) return 0;
  const trimmed = rawT.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, parseInt(trimmed, 10));
  }
  let total = 0;
  const h = trimmed.match(/(\d+)h/);
  const m = trimmed.match(/(\d+)m/);
  const s = trimmed.match(/(\d+)s/);
  if (h) total += parseInt(h[1], 10) * 3600;
  if (m) total += parseInt(m[1], 10) * 60;
  if (s) total += parseInt(s[1], 10);
  return Math.max(0, total);
}

function parseDurationLabelToSec(label?: string): number {
  if (!label || typeof label !== 'string') return 240;
  const parts = label
    .trim()
    .split(':')
    .map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n))) return 240;
  if (parts.length === 3) return Math.max(15, parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.max(15, parts[0] * 60 + parts[1]);
  return 240;
}

function cleanYouTubeTitleAndArtist(
  rawTitle: string,
  rawChannel: string
): { title: string; artist: string } {
  const cleanChannel = (rawChannel || 'YouTube Music')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .trim();

  const stripped = (rawTitle || 'YouTube Track')
    .replace(
      /\s*[\(\[]\s*(official\s*(music\s*)?(video|audio|lyric\s*video|visualizer)|lyrics?\s*(video)?|audio|mv|hd|4k(\s*remaster)?)\s*[\)\]]/gi,
      ''
    )
    .trim();

  const dashSplit = stripped.split(/\s+[-–—]\s+/);
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || cleanChannel,
      title: dashSplit.slice(1).join(' - ').trim() || stripped,
    };
  }

  return {
    title: stripped,
    artist: cleanChannel || 'YouTube Music',
  };
}

function parseYouTubeQuery(query: string): { videoId: string; startSec: number } | null {
  const trimmed = query.trim();
  if (trimmed.startsWith('yt:') && /^[a-zA-Z0-9_-]{11}$/.test(trimmed.slice(3))) {
    return { videoId: trimmed.slice(3), startSec: 0 };
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : /^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(trimmed)
        ? `https://${trimmed}`
        : '';
    if (!withProto) return null;

    const u = new URL(withProto);
    const host = u.hostname.replace(/^(www\.|m\.|music\.)/i, '').toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = u.pathname.split('/').filter(Boolean)[0] ?? '';
    } else if (host === 'youtube.com') {
      if (u.pathname === '/watch') {
        videoId = u.searchParams.get('v') ?? '';
      } else {
        const parts = u.pathname.split('/').filter(Boolean);
        if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
          videoId = parts[1];
        }
      }
    }

    if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
    const startSec = parseYouTubeTimestamp(u.searchParams.get('t') || u.searchParams.get('start'));
    return { videoId, startSec };
  } catch {
    return null;
  }
}

async function searchYouTubeByKeyword(query: string): Promise<MusicCatchTrack[]> {
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    query
  )}&hl=id`;
  const res = await fetch(searchUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    },
  });
  if (!res.ok) return [];

  const html = await res.text();
  const match =
    html.match(/var ytInitialData\s*=\s*(\{[\s\S]+?\});<\/script>/) ||
    html.match(/window\["ytInitialData"\]\s*=\s*(\{[\s\S]+?\});/);
  if (!match) return [];

  const data = JSON.parse(match[1]) as Record<string, any>;
  const sections =
    data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer
      ?.contents ?? [];

  const tracks: MusicCatchTrack[] = [];
  for (const sec of sections) {
    const items = sec?.itemSectionRenderer?.contents ?? [];
    for (const it of items) {
      const v = it?.videoRenderer;
      if (!v || typeof v.videoId !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(v.videoId)) {
        continue;
      }
      const rawTitle =
        v?.title?.runs?.map((r: { text?: string }) => r.text ?? '').join('') || '';
      const rawOwner =
        v?.ownerText?.runs?.[0]?.text || v?.longBylineText?.runs?.[0]?.text || 'YouTube';
      const lenLabel = v?.lengthText?.simpleText as string | undefined;
      if (!lenLabel) continue; // Skip live streams without fixed duration

      const { title, artist } = cleanYouTubeTitleAndArtist(rawTitle, rawOwner);
      tracks.push({
        id: `yt-${v.videoId}`,
        source: 'youtube',
        title,
        artist,
        coverUrl: `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        audioUrl: `yt:${v.videoId}`,
        durationSec: parseDurationLabelToSec(lenLabel),
        detectedStartSec: 0,
      });
      if (tracks.length >= 7) break;
    }
    if (tracks.length >= 7) break;
  }

  return tracks;
}

async function searchDeezerByKeyword(query: string): Promise<MusicCatchTrack[]> {
  try {
    const res = await fetch(
      `https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=8`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        id?: number | string;
        title?: string;
        preview?: string;
        artist?: { name?: string };
        album?: { cover_big?: string; cover_medium?: string; cover?: string };
      }>;
    };
    const items = Array.isArray(json.data) ? json.data : [];
    return items
      .filter((item) => typeof item.preview === 'string' && item.preview.length > 0)
      .map((item, idx) => ({
        id: `deezer-${item.id ?? idx}`,
        source: 'deezer' as const,
        title: typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Unknown Song',
        artist:
          typeof item.artist?.name === 'string' && item.artist.name.trim()
            ? item.artist.name.trim()
            : 'Unknown Artist',
        coverUrl: item.album?.cover_big || item.album?.cover_medium || item.album?.cover || '',
        audioUrl: String(item.preview),
        durationSec: 30,
        detectedStartSec: 0,
      }));
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim();
  const preferSource = (req.nextUrl.searchParams.get('source') ?? '').trim().toLowerCase();
  if (!q) {
    return NextResponse.json({ tracks: [] });
  }

  // 1. Direct YouTube / YouTube Music URL Catch via official YouTube oEmbed
  const ytMatch = parseYouTubeQuery(q);
  if (ytMatch) {
    const { videoId, startSec } = ytMatch;
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    let title = 'YouTube Track';
    let artist = 'YouTube Music';
    let coverUrl = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    let durationSec = 240;

    try {
      const [oembedRes, watchRes] = await Promise.all([
        fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`,
          { headers: { Accept: 'application/json' } }
        ),
        fetch(watchUrl, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36',
          },
        }).catch(() => null),
      ]);

      if (oembedRes.ok) {
        const data = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
          thumbnail_url?: string;
        };
        const cleaned = cleanYouTubeTitleAndArtist(
          data.title ?? 'YouTube Track',
          data.author_name ?? 'YouTube'
        );
        title = cleaned.title;
        artist = cleaned.artist;
        if (data.thumbnail_url?.trim()) {
          coverUrl = data.thumbnail_url.trim();
        }
      }

      if (watchRes && watchRes.ok) {
        const watchHtml = await watchRes.text();
        const lenMatch = watchHtml.match(/"lengthSeconds":"(\d+)"/);
        if (lenMatch) {
          const parsedLen = parseInt(lenMatch[1], 10);
          if (parsedLen > 5) durationSec = parsedLen;
        }
      }
    } catch {
      // Fallback metadata still allows playback via videoId
    }

    const track: MusicCatchTrack = {
      id: `yt-${videoId}`,
      source: 'youtube',
      title,
      artist,
      coverUrl,
      audioUrl: `yt:${videoId}`,
      durationSec,
      detectedStartSec: startSec,
    };

    return NextResponse.json({ tracks: [track] });
  }

  // 2. YouTube-Direct Keyword Search Mode (All metadata, cover, & audio pulled 100% from YouTube!)
  if (preferSource === 'youtube') {
    try {
      const ytTracks = await searchYouTubeByKeyword(q);
      return NextResponse.json({ tracks: ytTracks });
    } catch (err) {
      console.error('[API /music/search] YouTube search failed:', err);
      return NextResponse.json(
        { tracks: [], error: 'Gagal mencari di YouTube. Tempel langsung link video YouTube.' },
        { status: 500 }
      );
    }
  }

  // 3. Keyword Song Search via official Apple iTunes Search API with automatic Deezer fallback
  try {
    const reqHeaders = {
      Accept: 'application/json',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    };
    const itunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(
      q
    )}&media=music&entity=song&country=ID&limit=8`;
    const res = await fetch(itunesUrl, { headers: reqHeaders });

    let results: Array<Record<string, unknown>> = [];
    if (res.ok) {
      const json = (await res.json()) as { results?: Array<Record<string, unknown>> };
      results = Array.isArray(json.results) ? json.results : [];
    }

    if (results.length === 0) {
      const usRes = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(
          q
        )}&media=music&entity=song&country=US&limit=8`,
        { headers: reqHeaders }
      );
      if (usRes.ok) {
        const usJson = (await usRes.json()) as { results?: Array<Record<string, unknown>> };
        results = Array.isArray(usJson.results) ? usJson.results : [];
      }
    }

    const itunesTracks: MusicCatchTrack[] = results
      .filter((item) => typeof item.previewUrl === 'string' && item.previewUrl.length > 0)
      .map((item, index) => {
        const rawArt = typeof item.artworkUrl100 === 'string' ? item.artworkUrl100 : '';
        const coverUrl = rawArt ? rawArt.replace(/100x100bb/i, '600x600bb') : '';
        return {
          id: String(item.trackId ?? `itunes-${index}`),
          source: 'itunes' as const,
          title: typeof item.trackName === 'string' ? item.trackName : 'Unknown Song',
          artist: typeof item.artistName === 'string' ? item.artistName : 'Unknown Artist',
          coverUrl,
          audioUrl: String(item.previewUrl),
          durationSec: 30,
          detectedStartSec: 0,
        };
      });

    if (itunesTracks.length > 0) {
      return NextResponse.json({ tracks: itunesTracks });
    }

    // Automatic fallback when Cloudflare edge IP is throttled by Apple iTunes API
    const deezerTracks = await searchDeezerByKeyword(q);
    return NextResponse.json({ tracks: deezerTracks });
  } catch (err) {
    console.error('[API /music/search] Search failed:', err);
    return NextResponse.json(
      { tracks: [], error: 'Gagal mencari lagu. Coba kata kunci lain atau link YouTube.' },
      { status: 500 }
    );
  }
}
