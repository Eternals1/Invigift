import type { Site } from '@/types';
import defaultConfigJson from '@/app/s/[slug]/templates/la-petite-fleuriste/config.json';
import { extractYouTubeVideoId } from '@/lib/midnightLanternAudio';

export interface FleuristeSong {
  id: string;
  title: string;
  singer: string;
  memoryNote: string;
  coverImage: string;
  audioUrl: string;
  startTimeSec: number;
  titleFieldId: string;
  singerFieldId: string;
  noteFieldId: string;
  coverFieldId: string;
  audioFieldId: string;
  startFieldId: string;
}

export interface FleuristeDrawerItem {
  id: string;
  roman: string;
  artifactLabel: string;
  title: string;
  date: string;
  story: string;
  photoUrl: string;
  titleFieldId: string;
  dateFieldId: string;
  storyFieldId: string;
  photoFieldId: string;
}

export interface FleuristeClochePhoto {
  id: string;
  photoUrl: string;
  date: string;
  caption: string;
  photoFieldId: string;
  dateFieldId: string;
  captionFieldId: string;
}

export interface FleuristeBouquetStem {
  id: string;
  flowerName: string;
  meaning: string;
  note: string;
  noteFieldId: string;
}

export interface FleuristePromiseCard {
  id: string;
  title: string;
  body: string;
  titleFieldId: string;
  bodyFieldId: string;
}

export interface LaPetiteFleuristeConfig {
  templateId: string;
  opening: {
    atelierLabel: string;
    recipientName: string;
    senderName: string;
    monogram: string;
    doorHeadline: string;
    doorSubtitle: string;
    doorCta: string;
    welcomeEyebrow: string;
    welcomeTitle: string;
    welcomeQuote: string;
  };
  musicBox: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    songs: FleuristeSong[];
  };
  herbariumCabinet: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    drawers: FleuristeDrawerItem[];
  };
  crystalCloche: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    photos: FleuristeClochePhoto[];
  };
  loveClock: {
    sectionEyebrow: string;
    sectionTitle: string;
    anniversaryDate: string;
    counterHeading: string;
    letterGreeting: string;
    letterBody: string;
  };
  bouquetTable: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    valentineGreeting: string;
    stems: FleuristeBouquetStem[];
  };
  finale: {
    sectionEyebrow: string;
    sectionTitle: string;
    promiseCards: FleuristePromiseCard[];
    voucher: {
      ribbonPrompt: string;
      eyebrow: string;
      title: string;
      dateTime: string;
      locationNote: string;
      closingSignature: string;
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

export function deriveCoupleMonogram(recipient: string, sender: string, custom?: unknown): string {
  if (typeof custom === 'string' && custom.trim().length > 0) {
    return custom.trim().slice(0, 7).toUpperCase();
  }
  const r = (recipient.trim()[0] || 'C').toUpperCase();
  const s = (sender.trim()[0] || 'R').toUpperCase();
  return `${r} & ${s}`;
}

export function resolveLaPetiteFleuristeConfig(site: Site): LaPetiteFleuristeConfig {
  const c = (site.customization ?? {}) as Record<string, unknown>;
  const def = defaultConfigJson;

  const recipientName = strVal(c.recipient_name, def.opening.recipientName);
  const senderName = strVal(c.sender_name, def.opening.senderName);
  const monogram = deriveCoupleMonogram(recipientName, senderName, c.seal_initials);

  const songs: FleuristeSong[] = [];
  for (let i = 1; i <= 5; i += 1) {
    const defSong = def.musicBox.songs[i - 1];
    const titleInput = rawStr(c[`song_${i}_title`]).trim();
    const singerInput = rawStr(c[`song_${i}_singer`]).trim();
    const noteInput = rawStr(c[`song_${i}_when`]).trim();
    const coverInput = rawStr(c[`song_${i}_cover`]).trim();
    const audioInput = rawStr(c[`song_${i}_audio`]).trim();

    if (defSong || titleInput || singerInput || noteInput || coverInput || audioInput) {
      const resolvedAudio = audioInput || defSong?.audioUrl || '';
      const ytId = extractYouTubeVideoId(resolvedAudio);
      const autoYtCover = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
      const startSec = numVal(
        c[`song_${i}_start`] ?? c[`song_${i}_audio_start`],
        defSong?.startTimeSec ?? 0
      );

      songs.push({
        id: defSong?.id ?? `s${i}`,
        title: titleInput || defSong?.title || `Melodi ${i}`,
        singer: singerInput || defSong?.singer || 'Artis',
        memoryNote: noteInput || defSong?.memoryNote || 'Melodi yang selalu mengingatkanku padamu',
        coverImage: coverInput || autoYtCover || defSong?.coverImage || '',
        audioUrl: resolvedAudio,
        startTimeSec: startSec,
        titleFieldId: `song_${i}_title`,
        singerFieldId: `song_${i}_singer`,
        noteFieldId: `song_${i}_when`,
        coverFieldId: `song_${i}_cover`,
        audioFieldId: `song_${i}_audio`,
        startFieldId: `song_${i}_start`,
      });
    }
  }

  const drawers: FleuristeDrawerItem[] = def.herbariumCabinet.drawers.map((d, idx) => {
    const n = idx + 1;
    return {
      id: d.id,
      roman: d.roman,
      artifactLabel: d.artifactLabel,
      title: strVal(c[`drawer_${n}_title`], d.title),
      date: strVal(c[`drawer_${n}_date`], d.date),
      story: strVal(c[`drawer_${n}_story`], d.story),
      photoUrl: rawStr(c[`drawer_${n}_photo`]).trim() || d.photoUrl,
      titleFieldId: `drawer_${n}_title`,
      dateFieldId: `drawer_${n}_date`,
      storyFieldId: `drawer_${n}_story`,
      photoFieldId: `drawer_${n}_photo`,
    };
  });

  const photos: FleuristeClochePhoto[] = def.crystalCloche.photos.map((p, idx) => {
    const n = idx + 1;
    return {
      id: p.id,
      photoUrl: rawStr(c[`cloche_${n}_photo`]).trim() || p.photoUrl,
      date: strVal(c[`cloche_${n}_date`], p.date),
      caption: strVal(c[`cloche_${n}_caption`], p.caption),
      photoFieldId: `cloche_${n}_photo`,
      dateFieldId: `cloche_${n}_date`,
      captionFieldId: `cloche_${n}_caption`,
    };
  });

  const stems: FleuristeBouquetStem[] = def.bouquetTable.stems.map((s, idx) => {
    const n = idx + 1;
    return {
      id: s.id,
      flowerName: s.flowerName,
      meaning: s.meaning,
      note: strVal(c[`stem_${n}_note`], s.note),
      noteFieldId: `stem_${n}_note`,
    };
  });

  const promiseCards: FleuristePromiseCard[] = def.finale.promiseCards.map((p, idx) => {
    const n = idx + 1;
    return {
      id: p.id,
      title: strVal(c[`promise_${n}_title`], p.title),
      body: strVal(c[`promise_${n}_body`], p.body),
      titleFieldId: `promise_${n}_title`,
      bodyFieldId: `promise_${n}_body`,
    };
  });

  const defaultValentineGreeting = c.recipient_name
    ? `Happy Valentine's Day, ${recipientName}`
    : def.bouquetTable.valentineGreeting;

  const defaultClosingSig = c.sender_name
    ? `Dengan seluruh cintaku, ${senderName}`
    : def.finale.voucher.closingSignature;

  return {
    templateId: def.templateId,
    opening: {
      atelierLabel: strVal(c.atelier_label, def.opening.atelierLabel),
      recipientName,
      senderName,
      monogram,
      doorHeadline: strVal(c.door_headline, def.opening.doorHeadline),
      doorSubtitle: strVal(c.door_subtitle, def.opening.doorSubtitle),
      doorCta: strVal(c.door_cta, def.opening.doorCta),
      welcomeEyebrow: strVal(c.welcome_eyebrow, def.opening.welcomeEyebrow),
      welcomeTitle: strVal(c.welcome_title, def.opening.welcomeTitle),
      welcomeQuote: strVal(c.welcome_quote, def.opening.welcomeQuote),
    },
    musicBox: {
      sectionEyebrow: def.musicBox.sectionEyebrow,
      sectionTitle: strVal(c.music_section_title, def.musicBox.sectionTitle),
      sectionSubtitle: strVal(c.music_section_subtitle, def.musicBox.sectionSubtitle),
      songs,
    },
    herbariumCabinet: {
      sectionEyebrow: def.herbariumCabinet.sectionEyebrow,
      sectionTitle: strVal(c.cabinet_section_title, def.herbariumCabinet.sectionTitle),
      sectionSubtitle: strVal(c.cabinet_section_subtitle, def.herbariumCabinet.sectionSubtitle),
      drawers,
    },
    crystalCloche: {
      sectionEyebrow: def.crystalCloche.sectionEyebrow,
      sectionTitle: strVal(c.cloche_section_title, def.crystalCloche.sectionTitle),
      sectionSubtitle: strVal(c.cloche_section_subtitle, def.crystalCloche.sectionSubtitle),
      photos,
    },
    loveClock: {
      sectionEyebrow: def.loveClock.sectionEyebrow,
      sectionTitle: strVal(c.clock_section_title, def.loveClock.sectionTitle),
      anniversaryDate: strVal(c.anniversary_date, def.loveClock.anniversaryDate),
      counterHeading: strVal(c.counter_heading, def.loveClock.counterHeading),
      letterGreeting: strVal(c.letter_greeting, def.loveClock.letterGreeting),
      letterBody: strVal(c.letter_body, def.loveClock.letterBody),
    },
    bouquetTable: {
      sectionEyebrow: def.bouquetTable.sectionEyebrow,
      sectionTitle: strVal(c.bouquet_section_title, def.bouquetTable.sectionTitle),
      sectionSubtitle: strVal(c.bouquet_section_subtitle, def.bouquetTable.sectionSubtitle),
      valentineGreeting: strVal(c.valentine_greeting, defaultValentineGreeting),
      stems,
    },
    finale: {
      sectionEyebrow: def.finale.sectionEyebrow,
      sectionTitle: strVal(c.finale_section_title, def.finale.sectionTitle),
      promiseCards,
      voucher: {
        ribbonPrompt: strVal(c.voucher_ribbon_prompt, def.finale.voucher.ribbonPrompt),
        eyebrow: strVal(c.voucher_eyebrow, def.finale.voucher.eyebrow),
        title: strVal(c.voucher_title, def.finale.voucher.title),
        dateTime: strVal(c.voucher_datetime, def.finale.voucher.dateTime),
        locationNote: strVal(c.voucher_location, def.finale.voucher.locationNote),
        closingSignature: strVal(c.closing_signature, defaultClosingSig),
      },
    },
  };
}
