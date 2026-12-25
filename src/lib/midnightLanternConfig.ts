import type { Site } from '@/types';
import defaultConfigJson from '@/app/s/[slug]/templates/midnight-lantern-2627/config.json';
import { extractYouTubeVideoId } from '@/lib/midnightLanternAudio';

export interface MidnightLanternSong {
  id: string;
  title: string;
  singer: string;
  listenWhen: string;
  coverImage: string;
  audioUrl: string;
  startTimeSec: number;
  titleFieldId: string;
  singerFieldId: string;
  whenFieldId: string;
  coverFieldId: string;
  audioFieldId: string;
  startFieldId: string;
}

export interface MidnightLanternMemoryCard {
  id: string;
  category: string;
  date: string;
  photoUrl: string;
  categoryFieldId: string;
  dateFieldId: string;
  photoFieldId: string;
}

export interface MidnightLanternCollagePhoto {
  id: string;
  photoUrl: string;
  date: string;
  caption: string;
  photoFieldId: string;
  dateFieldId: string;
  captionFieldId: string;
}

export interface MidnightLanternHopeCard {
  id: string;
  title: string;
  body: string;
  titleFieldId: string;
  bodyFieldId: string;
}

export interface MidnightLanternConfig {
  templateId: string;
  opening: {
    chapterLabel: string;
    recipientName: string;
    senderName: string;
    headline: string;
    ctaLabel: string;
  };
  favoriteSongs: {
    sectionTitle: string;
    ctaLabel: string;
    songs: MidnightLanternSong[];
  };
  memories: {
    sectionTitle: string;
    sectionSubtitle: string;
    ctaLabel: string;
    cards: MidnightLanternMemoryCard[];
  };
  moreMemories: {
    ctaLabel: string;
    photos: MidnightLanternCollagePhoto[];
  };
  transition2027: {
    message: string;
    fromYear: string;
    toYear: string;
  };
  wishAndGoals: {
    sectionTitle: string;
    hopeCards: MidnightLanternHopeCard[];
    wishCard: {
      title: string;
      body: string;
      signature: string;
    };
  };
}

const strVal = (v: unknown, fallback: string): string => {
  if (typeof v === 'string' && v.trim().length > 0) return v.trim();
  return fallback;
};

const rawStr = (v: unknown): string => (typeof v === 'string' ? v : '');

const numVal = (v: unknown, fallback = 0): number => {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.max(0, v);
  if (typeof v === 'string' && v.trim().length > 0) {
    const trimmed = v.trim();
    if (trimmed.includes(':')) {
      const parts = trimmed.split(':').map((p) => parseInt(p, 10));
      if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
        return Math.max(0, parts[0] * 60 + parts[1]);
      }
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return Math.max(0, parsed);
  }
  return fallback;
};

export const isUsableMediaUrl = (val?: string): boolean =>
  typeof val === 'string' &&
  val.trim().length > 0 &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/'));

export const isUsableAudioSource = (val?: string): boolean =>
  isUsableMediaUrl(val) || Boolean(extractYouTubeVideoId(val));

const DEFAULT_LISTEN_WHEN = [
  'Didengar saat rindu malam yang tenang',
  'Didengar saat mengingat perjalanan kita',
  'Didengar saat menatap langit tahun baru',
  'Didengar saat butuh senyum hangat',
  'Didengar saat pulang ke pelukanmu',
];

/**
 * Merges the base `config.json` defaults with Invigift's `site.customization` values.
 * Zero hardcoded personal text lives inside UI components.
 */
export function resolveMidnightLanternConfig(site: Site): MidnightLanternConfig {
  const c = (site.customization ?? {}) as Record<string, unknown>;
  const def = defaultConfigJson;

  const senderName = strVal(c.sender_name, def.opening.senderName);
  const recipientName = strVal(c.recipient_name, def.opening.recipientName);

  // Build up to 5 songs (defaulting to the 3 tracks in config.json + optional 4th/5th if filled)
  const songs: MidnightLanternSong[] = [];
  for (let i = 1; i <= 5; i += 1) {
    const defSong = def.favoriteSongs.songs[i - 1] as
      | {
          id: string;
          title: string;
          singer: string;
          listenWhen?: string;
          coverImage: string;
          audioUrl: string;
          startTimeSec?: number;
        }
      | undefined;
    const titleInput = rawStr(c[`song_${i}_title`]).trim();
    const singerInput = rawStr(c[`song_${i}_singer`]).trim();
    const whenInput = rawStr(c[`song_${i}_when`]).trim();
    const coverInput = rawStr(c[`song_${i}_cover`]).trim();
    const audioInput = rawStr(c[`song_${i}_audio`]).trim();

    if (defSong || titleInput || singerInput || whenInput || coverInput || audioInput) {
      const legacyAudio = i === 1 ? rawStr(c.song).trim() : '';
      const legacyTitle = i === 1 ? rawStr(c.song_title).trim() : '';
      const resolvedAudio = audioInput || legacyAudio || defSong?.audioUrl || '';
      const ytId = extractYouTubeVideoId(resolvedAudio);
      const autoYtCover = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
      const startSec = numVal(
        c[`song_${i}_start`] ?? c[`song_${i}_audio_start`],
        defSong?.startTimeSec ?? 0
      );

      songs.push({
        id: defSong?.id ?? `s${i}`,
        title: titleInput || legacyTitle || defSong?.title || `Song ${i}`,
        singer: singerInput || defSong?.singer || 'Artist',
        listenWhen:
          whenInput || defSong?.listenWhen || DEFAULT_LISTEN_WHEN[i - 1] || 'Didengar saat bersamamu',
        coverImage: coverInput || autoYtCover || defSong?.coverImage || '',
        audioUrl: resolvedAudio,
        startTimeSec: startSec,
        titleFieldId: `song_${i}_title`,
        singerFieldId: `song_${i}_singer`,
        whenFieldId: `song_${i}_when`,
        coverFieldId: `song_${i}_cover`,
        audioFieldId: `song_${i}_audio`,
        startFieldId: `song_${i}_start`,
      });
    }
  }

  const memoryCards: MidnightLanternMemoryCard[] = def.memories.cards.map((defCard, idx) => {
    const n = idx + 1;
    return {
      id: defCard.id,
      category: strVal(c[`moment_${n}_category`], defCard.category),
      date: strVal(c[`moment_${n}_date`], defCard.date),
      photoUrl: rawStr(c[`moment_${n}_photo`]).trim() || defCard.photoUrl,
      categoryFieldId: `moment_${n}_category`,
      dateFieldId: `moment_${n}_date`,
      photoFieldId: `moment_${n}_photo`,
    };
  });

  const collagePhotos: MidnightLanternCollagePhoto[] = def.moreMemories.photos.map((defPhoto, idx) => {
    const n = idx + 1;
    return {
      id: defPhoto.id,
      photoUrl: rawStr(c[`collage_${n}_photo`]).trim() || defPhoto.photoUrl,
      date: strVal(c[`collage_${n}_date`], defPhoto.date),
      caption: strVal(c[`collage_${n}_caption`], defPhoto.caption),
      photoFieldId: `collage_${n}_photo`,
      dateFieldId: `collage_${n}_date`,
      captionFieldId: `collage_${n}_caption`,
    };
  });

  const hopeCards: MidnightLanternHopeCard[] = def.wishAndGoals.hopeCards.map((defHope, idx) => {
    const n = idx + 1;
    return {
      id: defHope.id,
      title: strVal(c[`hope_${n}_title`], defHope.title),
      body: strVal(c[`hope_${n}_body`], defHope.body),
      titleFieldId: `hope_${n}_title`,
      bodyFieldId: `hope_${n}_body`,
    };
  });

  const fromYearRaw = strVal(c.from_year, def.transition2027.fromYear).replace(/\D/g, '');
  const toYearRaw = strVal(c.to_year, def.transition2027.toYear).replace(/\D/g, '');
  const fromYear = fromYearRaw.length === 4 ? fromYearRaw : def.transition2027.fromYear;
  const toYear = toYearRaw.length === 4 ? toYearRaw : def.transition2027.toYear;

  const defaultSignature = c.sender_name ? `— ${senderName}` : def.wishAndGoals.wishCard.signature;

  return {
    templateId: def.templateId,
    opening: {
      chapterLabel: strVal(c.chapter_label, def.opening.chapterLabel),
      recipientName,
      senderName,
      headline: strVal(c.headline, def.opening.headline),
      ctaLabel: strVal(c.cta_label, def.opening.ctaLabel),
    },
    favoriteSongs: {
      sectionTitle: strVal(c.songs_section_title, def.favoriteSongs.sectionTitle),
      ctaLabel: strVal(c.songs_cta_label, def.favoriteSongs.ctaLabel),
      songs,
    },
    memories: {
      sectionTitle: def.memories.sectionTitle,
      sectionSubtitle: def.memories.sectionSubtitle,
      ctaLabel: strVal(c.memories_cta_label, def.memories.ctaLabel),
      cards: memoryCards,
    },
    moreMemories: {
      ctaLabel: strVal(c.more_cta_label, def.moreMemories.ctaLabel),
      photos: collagePhotos,
    },
    transition2027: {
      message: strVal(c.transition_message, def.transition2027.message),
      fromYear,
      toYear,
    },
    wishAndGoals: {
      sectionTitle: strVal(c.wish_section_title, def.wishAndGoals.sectionTitle),
      hopeCards,
      wishCard: {
        title: strVal(c.wish_card_title, def.wishAndGoals.wishCard.title),
        body: strVal(c.wish_card_body, def.wishAndGoals.wishCard.body),
        signature: strVal(c.wish_card_signature, defaultSignature),
      },
    },
  };
}
