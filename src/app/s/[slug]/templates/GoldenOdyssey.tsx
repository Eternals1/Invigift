'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { RsvpAttendanceStatus, Site, SiteRsvp } from '@/types';
import * as storage from '@/lib/storage';
import {
  CanvasEditablePhoto,
  CanvasEditableText,
  resolveFieldFont,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import { MidnightLanternAudioEngine } from '@/lib/midnightLanternAudio';
import {
  attachInertialSmoothScroll,
  type InertialScrollController,
} from '@/lib/scrollMotion';
import styles from './GoldenOdyssey.module.css';

export type OdysseySectionId =
  | 'gate'
  | 'hero'
  | 'sanctuary'
  | 'houses'
  | 'voyage'
  | 'astrolabe'
  | 'symposium'
  | 'treasury';

const FG = '/images/golden-odyssey/figma';
const GO_ASSETS = '/templates/golden-odyssey/assets';
const SL = '/images/sage-lily';

const ASSETS = {
  parchmentTex: `${FG}/920719122c55f8df.webp`,
  act2WashClean: `${FG}/clean_act2_wash.webp`,
  heroCoupleDefault: `${FG}/64a896d5aad08651.webp`,
  coupleAltPhoto: `${FG}/7f9fa9fa84092834.webp`,
  olympusPanorama: `${GO_ASSETS}/olympus-sunlit-panorama.webp`,
  olympusPillar: `${FG}/844016c1080a958d.webp`,
  cornerStonePillar: `${FG}/85020e5a95b44ed0.webp`,
  hangingBlossom: `${FG}/5c1af05d1d35313c.webp`,
  floralUrn: `${FG}/300d0e0c859ab09b.webp`,
  floralUrnTilted: `${FG}/0ef7ff10d840a379.webp`,
  colonnadeGardenClean: `${FG}/clean_colonnade_garden.webp`,
  versePlaqueHoriz: `${FG}/clean_verse_plaque.webp`,
  verseVectorBorder: `${FG}/afc384cbe5b465b9.svg`,
  verseCrestRing: `${FG}/a059cde7431bf515.webp`,
  coupleOvalFrame: `${FG}/a759178dad0ecaa4.webp`,
  noblePillar: `${FG}/cb928b2a3edf1b6f.webp`,
  vineSprigSmall: `${FG}/4e6b3192c50bfa80.webp`,
  vineClusterLarge: `${FG}/9c0416f7f9f9dbd3.webp`,
  ovalYellowLily: `${FG}/9d24db3753287ba8.webp`,
  corniceBeamClean: `${FG}/clean_cornice_beam.webp`,
  aegeanFrescoBg: `${FG}/a1196cc4b76794da.webp`,
  voyageMapHoriz: `${FG}/clean_voyage_map.webp`,
  scrollRodClean: `${FG}/clean_scroll_rod.webp`,
  compassRose: `${FG}/f42560707a00fcea.webp`,
  island1Clean: `${FG}/clean_island_1.webp`,
  island2Clean: `${FG}/clean_island_2.webp`,
  island3Clean: `${FG}/clean_island_3.webp`,
  mapCloud: `${FG}/97ab1d856e37904f.webp`,
  royalBarqueClean: `${FG}/clean_royal_barque.webp`,
  baroqueSealClean: `${FG}/clean_baroque_seal.webp`,
  routeDash1: `${FG}/22271355c239258b.svg`,
  routeDash2: `${FG}/d2bc6f6f066e417c.svg`,
  portRibbonHoriz: `${FG}/clean_port_ribbon.webp`,
  storyGoldFrame: `${FG}/cf5ba87ab8b66f31.webp`,
  floralGarlandClean: `${FG}/clean_floral_garland.webp`,
  watermarkClock: `${FG}/9c4cb2d295480797.webp`,
  ionicLineArt: `${FG}/c26dc0814127880b.webp`,
  parchmentBodyClean: `${FG}/clean_parchment_body.webp`,
  cornerFiligreeCal: `${FG}/668c8ef961db924d.webp`,
  calGoldBtnClean: `${FG}/clean_cal_btn.webp`,
  templeSkyTexture: `${FG}/3f1a6d7d9d0a4d57.webp`,
  parthenonTemple: `${FG}/33272cd774c161ce.webp`,
  skySlamPillar: `${FG}/d3d8782266759c3f.webp`,
  tornMapsBtnClean: `${FG}/clean_maps_btn.webp`,
  acanthusCrestClean: `${FG}/clean_acanthus_crest.webp`,
  greekShield: `${FG}/5e6bc69ebb638af1.webp`,
  doveWithRoseClean: `${FG}/clean_dove_rose.webp`,
  cherubClean: `${FG}/clean_cherub.webp`,
  dressMedallionRing: `${FG}/0b3246b517b4d425.webp`,
  silkRibbonFloat: `${FG}/3c93057f18a1574e.webp`,
  galleryFrameClean: `${FG}/clean_gallery_frame.webp`,
  ringBoxClean: `${FG}/clean_ring_box.webp`,
  floralSwagClean: `${FG}/clean_floral_swag.webp`,
  heartLocketClean: `${FG}/clean_heart_locket.webp`,
  templeRuinsBg: `${FG}/2ed96c98c70efb06.webp`,
  treasureChestClean: `${FG}/clean_treasure_chest.webp`,
  goldIngotHoriz: `${FG}/clean_gold_ingot.webp`,
  ingotCornerFiligree: `${FG}/aadb2b6c3cbd6324.webp`,
  ingotCopyBtnClean: `${FG}/clean_copy_btn.webp`,
  rsvpBotanicalFrame: `${FG}/04518e020556b4f2.webp`,
  papyrusHorizClean: `${FG}/clean_papyrus_horiz.webp`,
  sealedRedScroll: `${FG}/ce5be21679ae9915.webp`,
  statueLeft: `${FG}/6eff488c3f68eab0.webp`,
  statueRight: `${FG}/b1d6930cd6c01317.webp`,
  petalWhite1: `${SL}/petal-white-1.png`,
  petalWhite2: `${SL}/petal-white-2.png`,
  butterfly1: `${SL}/butterfly-1.png`,
  butterfly2: `${SL}/butterfly-2.png`,
};

const DEFAULT_ORCHESTRAL_TRACK = 'yt:jYEp86vn9EM';
const DEFAULT_ORCHESTRAL_START_SEC = 38;

const WHITE_PETALS = [
  { id: 1, img: ASSETS.petalWhite1, left: '8%', size: 15, dur: '16.5s', delay: '-1.5s', sway: '20px', op: 0.62 },
  { id: 2, img: ASSETS.petalWhite2, left: '24%', size: 13, dur: '19.2s', delay: '-8.4s', sway: '-16px', op: 0.54 },
  { id: 3, img: ASSETS.petalWhite1, left: '42%', size: 16, dur: '17.8s', delay: '-4.2s', sway: '22px', op: 0.58 },
  { id: 4, img: ASSETS.petalWhite2, left: '63%', size: 14, dur: '20.4s', delay: '-11.6s', sway: '-18px', op: 0.52 },
  { id: 5, img: ASSETS.petalWhite1, left: '81%', size: 15, dur: '18.1s', delay: '-6.3s', sway: '19px', op: 0.6 },
  { id: 6, img: ASSETS.petalWhite2, left: '92%', size: 13, dur: '16.9s', delay: '-2.9s', sway: '-20px', op: 0.54 },
];

const AMBIENT_LIGHT_MOTES = [
  { id: 1, left: '14%', top: '22%', size: 4, dur: '9.4s', delay: '-1.2s' },
  { id: 2, left: '29%', top: '48%', size: 3, dur: '11.2s', delay: '-4.6s' },
  { id: 3, left: '46%', top: '18%', size: 5, dur: '10.6s', delay: '-2.8s' },
  { id: 4, left: '68%', top: '34%', size: 3.5, dur: '12.4s', delay: '-6.1s' },
  { id: 5, left: '84%', top: '24%', size: 4.5, dur: '9.8s', delay: '-3.5s' },
  { id: 6, left: '21%', top: '74%', size: 3.5, dur: '11.8s', delay: '-7.2s' },
  { id: 7, left: '57%', top: '66%', size: 4, dur: '10.2s', delay: '-5.4s' },
  { id: 8, left: '79%', top: '78%', size: 3, dur: '12.8s', delay: '-8.9s' },
];

const HERO_CELESTIAL_STARS = [
  { id: 1, left: '12%', top: '11%', size: 4.5, dur: '4.2s', delay: '-0.6s' },
  { id: 2, left: '23%', top: '18%', size: 3, dur: '5.1s', delay: '-2.1s' },
  { id: 3, left: '35%', top: '9%', size: 3.5, dur: '4.7s', delay: '-1.4s' },
  { id: 4, left: '49%', top: '7%', size: 5, dur: '5.6s', delay: '-3.2s' },
  { id: 5, left: '64%', top: '12%', size: 3.5, dur: '4.4s', delay: '-0.9s' },
  { id: 6, left: '77%', top: '16%', size: 4.5, dur: '5.3s', delay: '-2.7s' },
  { id: 7, left: '88%', top: '10%', size: 3, dur: '4.9s', delay: '-1.8s' },
  { id: 8, left: '17%', top: '31%', size: 3, dur: '5.8s', delay: '-3.9s' },
  { id: 9, left: '83%', top: '29%', size: 3.5, dur: '4.6s', delay: '-2.4s' },
  { id: 10, left: '28%', top: '42%', size: 3, dur: '5.4s', delay: '-1.1s' },
  { id: 11, left: '72%', top: '40%', size: 3, dur: '5.0s', delay: '-3.6s' },
  { id: 12, left: '53%', top: '24%', size: 3.5, dur: '4.8s', delay: '-2.0s' },
];

const DEFAULT_DRESSCODE_MEDALLIONS = [
  { id: 'terracotta', fieldId: 'dresscode_color_1', defaultHex: '#AB6259', label: 'Corinthian Terracotta Rose' },
  { id: 'blush', fieldId: 'dresscode_color_2', defaultHex: '#DDB9A9', label: 'Pentelic Blush Silk' },
  { id: 'gold', fieldId: 'dresscode_color_3', defaultHex: '#FDC763', label: 'Olympian Sun Gold' },
];

const SAMPLE_PHOTOS = {
  hero: ASSETS.heroCoupleDefault,
  bride: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=82',
  groom: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=82',
  story1: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=960&q=84',
  story2: 'https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?auto=format&fit=crop&w=960&q=84',
  story3: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=960&q=84',
  gal1: ASSETS.coupleAltPhoto,
  gal2: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=860&q=82',
  gal3: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=860&q=82',
  gal4: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=860&q=82',
  gal5: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=860&q=82',
  gal6: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=860&q=82',
};

const SAMPLE_WISHES: SiteRsvp[] = [
  {
    id: 'sample-odyssey-1',
    siteId: 'demo',
    guestName: 'Keluarga Besar Hendra & Surya',
    attendance: 'hadir',
    guestCount: 4,
    message:
      'Semoga pelayaran rumah tangga kalian senantiasa diberkahi kedamaian, cinta yang hangat, dan kebahagiaan abadi hingga berlabuh di keabadian.',
    createdAt: '2026-12-30T10:00:00.000Z',
  },
  {
    id: 'sample-odyssey-2',
    siteId: 'demo',
    guestName: 'Clarissa & Jonathan',
    attendance: 'hadir',
    guestCount: 2,
    message:
      'Selamat menempuh bahtera kehidupan baru! Semoga selalu menjadi pelabuhan paling teduh bagi satu sama lain.',
    createdAt: '2026-12-30T11:00:00.000Z',
  },
];

const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const ID_WEEKDAYS_LONG = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

const WEEKDAY_HEADERS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

const SHIP_HARBOR_COORDS: Array<{ left: string; top: string; tilt: string }> = [
  { left: 'calc(21.5 * var(--u))', top: 'calc(25.2 * var(--u))', tilt: '-2.5deg' },
  { left: 'calc(44.2 * var(--u))', top: 'calc(20.4 * var(--u))', tilt: '4deg' },
  { left: 'calc(63.5 * var(--u))', top: 'calc(24.2 * var(--u))', tilt: '-2.5deg' },
];

function parseWeddingDate(raw: string): Date {
  if (raw && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const [y, m, d] = raw.slice(0, 10).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1, 9, 0, 0);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  const fallback = new Date(2027, 4, 22, 9, 0, 0);
  if (fallback.getTime() < Date.now()) {
    const next = new Date();
    next.setDate(next.getDate() + 90);
    next.setHours(9, 0, 0, 0);
    return next;
  }
  return fallback;
}

function findScrollParent(el: HTMLElement | null): HTMLElement | Window {
  let node = el?.parentElement ?? null;
  while (node && node !== document.body && node !== document.documentElement) {
    const st = window.getComputedStyle(node);
    if (/(auto|scroll)/.test(st.overflowY) && node.clientHeight > 0) {
      return node;
    }
    node = node.parentElement;
  }
  return window;
}

function buildGoogleCalendarUrl(title: string, date: Date, venue: string, details: string): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const start = `${y}${m}${d}T090000`;
  const end = `${y}${m}${d}T210000`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${start}/${end}`,
    location: venue,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export interface GoldenOdysseyProps {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}

export default function GoldenOdyssey({ site, editorBridge }: GoldenOdysseyProps) {
  const c = (site.customization ?? {}) as Record<string, unknown>;
  const fieldFonts = (c.fieldFonts ?? {}) as Record<string, string>;

  const str = useCallback(
    (key: string, fallback: string): string => {
      const v = c[key];
      return typeof v === 'string' && v.trim().length > 0 ? v : fallback;
    },
    [c]
  );

  const rawVal = useCallback(
    (key: string): string => (typeof c[key] === 'string' ? (c[key] as string) : ''),
    [c]
  );

  const displayFontFor = useCallback(
    (fieldId: string) => {
      const override = fieldFonts?.[fieldId]?.trim();
      if (override) return `"${override}", "IM Fell French Canon SC", "Cinzel", Georgia, serif`;
      if (site.font && site.font !== 'Cormorant Garamond') {
        return `"${site.font}", "IM Fell French Canon SC", Georgia, serif`;
      }
      return '"IM Fell French Canon SC", "Cinzel", Georgia, serif';
    },
    [fieldFonts, site.font]
  );

  const bodyFontFor = useCallback(
    (fieldId: string) =>
      resolveFieldFont(
        fieldId,
        fieldFonts,
        site.font && site.font !== 'Cormorant Garamond' ? site.font : 'EB Garamond',
        '"EB Garamond", "Cormorant Garamond", Georgia, serif'
      ),
    [fieldFonts, site.font]
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<MidnightLanternAudioEngine | null>(null);
  const smoothScrollRef = useRef<InertialScrollController | null>(null);

  const sectionRefs = useRef<Record<OdysseySectionId, HTMLElement | null>>({
    gate: null,
    hero: null,
    sanctuary: null,
    houses: null,
    voyage: null,
    astrolabe: null,
    symposium: null,
    treasury: null,
  });

  const timelineTrackRef = useRef<HTMLDivElement | null>(null);
  const galleryScrollerRef = useRef<HTMLDivElement | null>(null);
  const parthenonRef = useRef<HTMLDivElement | null>(null);
  const voyageMapRef = useRef<HTMLDivElement | null>(null);
  const lastJumpedPageRef = useRef<string>('');

  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const initialOpened = Boolean(
    editorBridge && (!editorBridge.activePageId || editorBridge.activePageId !== 'gate')
  );

  const [gatePhase, setGatePhase] = useState<'closed' | 'opening' | 'opened'>(() =>
    initialOpened ? 'opened' : 'closed'
  );
  const [heroRevealed, setHeroRevealed] = useState<boolean>(() => initialOpened);

  const [revealedBlocks, setRevealedBlocks] = useState<Record<string, boolean>>(
    (): Record<string, boolean> =>
      editorBridge
        ? {
            prelude: true,
            act2Head: true,
            act2Bride: true,
            act2Groom: true,
            act3All: true,
            act4All: true,
            act4Cal: true,
            act5Head: true,
            act5Venue: true,
            act5Timeline: true,
            dresscode: true,
            gallery: true,
            act6Treasury: true,
            rsvpSec: true,
            closing: true,
          }
        : {}
  );
  const [parthenonSlammed, setParthenonSlammed] = useState<boolean>(() => Boolean(editorBridge));
  const [mapUnrolled, setMapUnrolled] = useState<boolean>(() => Boolean(editorBridge));
  const [reachedMilestones, setReachedMilestones] = useState(1);

  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [isGalleryDragging, setIsGalleryDragging] = useState(false);

  const [musicPlaying, setMusicPlaying] = useState(false);
  const [guestFromUrl, setGuestFromUrl] = useState('');
  const [activePort, setActivePort] = useState(0);
  const [selectedSwatchIdx, setSelectedSwatchIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedIngot, setCopiedIngot] = useState<number | null>(null);

  const [wishes, setWishes] = useState<SiteRsvp[]>([]);
  const [wishIdx, setWishIdx] = useState(0);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpAttendance, setRsvpAttendance] = useState<RsvpAttendanceStatus>('hadir');
  const [rsvpPax, setRsvpPax] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSealedSuccess, setRsvpSealedSuccess] = useState(false);

  const gatePhaseRef = useRef(gatePhase);
  gatePhaseRef.current = gatePhase;
  const hasEditorRef = useRef(Boolean(editorBridge));
  hasEditorRef.current = Boolean(editorBridge);

  const weddingDate = useMemo(() => parseWeddingDate(rawVal('wedding_date')), [rawVal]);
  const [countdown, setCountdown] = useState({ days: 137, hours: 12, mins: 31, secs: 20 });

  const effectiveSongUrl = useMemo(() => {
    const raw = rawVal('song').trim();
    return raw.length > 0 ? raw : DEFAULT_ORCHESTRAL_TRACK;
  }, [rawVal]);

  const effectiveSongStartSec = useMemo(() => {
    const rawStart = c.song_start;
    if (typeof rawStart === 'number' && Number.isFinite(rawStart)) return rawStart;
    if (typeof rawStart === 'string' && rawStart.trim()) return Number(rawStart) || 0;
    return rawVal('song').trim() ? 0 : DEFAULT_ORCHESTRAL_START_SEC;
  }, [c.song_start, rawVal]);

  useEffect(() => {
    const id = 'golden-odyssey-figma-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,600&family=EB+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Great+Vibes&family=IM+Fell+French+Canon+SC&family=IM+Fell+French+Canon:ital@0;1&display=swap';
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const toParam = params.get('to')?.trim() ?? '';
    if (toParam) {
      setGuestFromUrl(toParam);
      setRsvpName((prev) => (prev ? prev : toParam));
    }
  }, []);

  useEffect(() => {
    const engine = new MidnightLanternAudioEngine();
    engine.attachAudioElement(audioElRef.current);
    audioEngineRef.current = engine;
    return () => {
      engine.destroy();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioEngineRef.current || !musicPlaying) return;
    audioEngineRef.current.switchTrack(effectiveSongUrl, true, effectiveSongStartSec);
  }, [effectiveSongUrl, effectiveSongStartSec, musicPlaying]);

  useEffect(() => {
    if (!audioEngineRef.current) return;
    audioEngineRef.current.syncStartTime(effectiveSongUrl, effectiveSongStartSec);
  }, [effectiveSongUrl, effectiveSongStartSec]);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, weddingDate.getTime() - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown({ days, hours, mins, secs });
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [weddingDate]);

  useEffect(() => {
    let active = true;
    const loadRsvps = async () => {
      if (!site.id || site.id.startsWith('demo')) {
        setWishes(SAMPLE_WISHES);
        return;
      }
      try {
        const list = await storage.fetchSiteRsvps(site.id);
        if (active) {
          setWishes(list.length > 0 ? list : SAMPLE_WISHES);
        }
      } catch {
        if (active) setWishes(SAMPLE_WISHES);
      }
    };
    loadRsvps();
    return () => {
      active = false;
    };
  }, [site.id]);

  useEffect(() => {
    if (typeof editorBridge?.activeSlideIndex === 'number') {
      const clamped = Math.max(0, Math.min(2, editorBridge.activeSlideIndex));
      setActivePort(clamped);
    }
  }, [editorBridge?.activeSlideIndex]);

  // Inertial Smooth Scroll + 60fps GPU Layered Parallax + Timeline Progress Driver
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const scrollTarget = findScrollParent(rootEl);
    const isWin = scrollTarget === window;
    const parallaxNodes = Array.from(
      rootEl.querySelectorAll<HTMLElement>('[data-go-parallax]')
    );

    const updateFrameVisuals = (_scrollTop: number, viewH: number) => {
      const viewTop = isWin ? 0 : (scrollTarget as HTMLElement).getBoundingClientRect().top;

      // 1. Subtle GPU Layered Parallax on visible background/ornament layers
      for (let i = 0; i < parallaxNodes.length; i++) {
        const node = parallaxNodes[i];
        const rect = node.getBoundingClientRect();
        if (rect.bottom < viewTop - 220 || rect.top > viewTop + viewH + 220) {
          continue;
        }
        const speed = Number(node.dataset.goParallax) || 0;
        const centerOffset = rect.top + rect.height * 0.5 - (viewTop + viewH * 0.5);
        const shiftPx = Math.max(-28, Math.min(28, -centerOffset * speed));
        node.style.transform = `translate3d(0, ${shiftPx.toFixed(2)}px, 0)`;
      }

      // 2. Scroll-Driven Event Timeline Center Line + Riding Greek Shield
      const trackEl = timelineTrackRef.current;
      if (trackEl) {
        const rect = trackEl.getBoundingClientRect();
        const anchorY = viewTop + viewH * 0.56;
        const p = Math.max(0, Math.min(1, (anchorY - rect.top) / Math.max(1, rect.height)));
        trackEl.style.setProperty('--timeline-progress', p.toFixed(4));
        const nextReached =
          p >= 0.85 ? 4 : p >= 0.58 ? 3 : p >= 0.3 ? 2 : p >= 0.03 ? 1 : 0;
        setReachedMilestones((prev) => (prev === nextReached ? prev : nextReached));
      }
    };

    const controller = attachInertialSmoothScroll(scrollTarget, {
      damping: 11.5,
      wheelMultiplier: 0.94,
      isLocked: () => gatePhaseRef.current === 'closed' && !hasEditorRef.current,
      onScrollFrame: updateFrameVisuals,
    });
    smoothScrollRef.current = controller;

    return () => {
      controller.destroy();
      smoothScrollRef.current = null;
    };
  }, []);

  const lastHandledFocusSeqRef = useRef<number>(0);

  // Customizer Page & Exact-Field Jump Integration (auto-focuses edited region on every sidebar click)
  useEffect(() => {
    if (!editorBridge) return;
    const focusSeq = editorBridge.focusRequestSeq ?? 0;
    const isExplicitSidebarFocus = focusSeq > lastHandledFocusSeqRef.current;
    const targetPageId = (editorBridge.activePageId || 'gate') as OdysseySectionId;
    const selectedField = editorBridge.selectedFieldId;

    if (!isExplicitSidebarFocus) {
      // Canvas-initiated selection: never yank scroll under the user's cursor
      return;
    }
    lastHandledFocusSeqRef.current = focusSeq;

    const GATE_FIELDS = new Set([
      'couple_monogram',
      'gate_cta_label',
      'guest_greeting_label',
      'default_guest_name',
      'song_title',
      'song',
    ]);
    const isGateTarget =
      (selectedField && GATE_FIELDS.has(selectedField)) ||
      (!selectedField && targetPageId === 'gate');

    if (isGateTarget) {
      setGatePhase('closed');
      setHeroRevealed(false);
      lastJumpedPageRef.current = `gate:${focusSeq}`;
      const scrollParent = findScrollParent(rootRef.current);
      if (smoothScrollRef.current) {
        smoothScrollRef.current.scrollTo(0);
      } else if (scrollParent === window) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        (scrollParent as HTMLElement).scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setGatePhase('opened');
    setHeroRevealed(true);
    setMapUnrolled(true);
    setParthenonSlammed(true);

    // Keep interactive sub-views (Voyage Port, Dress Code Medallion, Hall of Muses Gallery) synced to clicked field
    if (selectedField) {
      const storyMatch = selectedField.match(/^story_([1-3])_/);
      if (storyMatch) {
        setActivePort(Number(storyMatch[1]) - 1);
      }
      const dressMatch = selectedField.match(/^dresscode_color_([1-3])$/);
      if (dressMatch) {
        setSelectedSwatchIdx(Number(dressMatch[1]) - 1);
      }
    }

    lastJumpedPageRef.current = `${targetPageId}:${selectedField ?? ''}:${focusSeq}`;

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const rootEl = rootRef.current;
        if (!rootEl) return;

        // If user clicked a Gallery photo field, slide horizontal carousel straight to that card
        const galMatch = selectedField?.match(/^gallery_([1-6])$/);
        if (galMatch) {
          const galIdx = Number(galMatch[1]) - 1;
          setActiveGalleryIdx(galIdx);
          const scroller = galleryScrollerRef.current;
          const card = scroller?.children[galIdx] as HTMLElement | undefined;
          if (scroller && card) {
            const targetLeft = card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
            scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
          }
        }

        // Resolve exact edited field DOM element first, then graceful section fallback
        let targetEl: HTMLElement | null = null;
        if (selectedField) {
          const fieldLookup =
            selectedField === 'calendar_mini_photo' ? 'wedding_date' : selectedField;
          targetEl = rootEl.querySelector<HTMLElement>(
            `[data-canvas-field="${fieldLookup}"]`
          );
        }
        if (!targetEl) {
          targetEl = sectionRefs.current[targetPageId];
        }
        if (!targetEl) return;

        const scrollParent = findScrollParent(rootEl);
        if (scrollParent === window) {
          const rect = targetEl.getBoundingClientRect();
          const viewH = window.innerHeight || 800;
          const isTallSection = !selectedField || rect.height > viewH * 0.65;
          const offset = isTallSection
            ? 12
            : Math.max(20, (viewH - rect.height) * 0.36);
          const top = Math.max(0, rect.top + window.scrollY - offset);
          if (smoothScrollRef.current) {
            smoothScrollRef.current.scrollTo(top);
          } else {
            window.scrollTo({ top, behavior: 'smooth' });
          }
        } else {
          const parentEl = scrollParent as HTMLElement;
          const parentRect = parentEl.getBoundingClientRect();
          const rect = targetEl.getBoundingClientRect();
          const viewH = parentEl.clientHeight || 640;
          const isTallSection = !selectedField || rect.height > viewH * 0.65;
          const offset = isTallSection
            ? 12
            : Math.max(18, (viewH - rect.height) * 0.36);
          const top = Math.max(0, rect.top - parentRect.top + parentEl.scrollTop - offset);
          if (smoothScrollRef.current) {
            smoothScrollRef.current.scrollTo(top);
          } else {
            parentEl.scrollTo({ top, behavior: 'smooth' });
          }
        }
      });
    });

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [editorBridge?.activePageId, editorBridge?.selectedFieldId, editorBridge?.focusRequestSeq]);

  // Choreographed Section IntersectionObserver
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const scrollParent = findScrollParent(rootEl);
    const observerRoot = scrollParent === window ? null : (scrollParent as Element);

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const blockId = (entry.target as HTMLElement).dataset.goReveal;
          if (blockId) {
            setRevealedBlocks((prev) => (prev[blockId] ? prev : { ...prev, [blockId]: true }));
          }
          if (entry.target === parthenonRef.current) {
            setParthenonSlammed(true);
          }
        });
      },
      { root: observerRoot, threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );

    const targets = rootEl.querySelectorAll('[data-go-reveal]');
    targets.forEach((el) => io.observe(el));
    if (parthenonRef.current) io.observe(parthenonRef.current);

    const mapIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setMapUnrolled(true);
            mapIo.disconnect();
          }
        });
      },
      { root: observerRoot, threshold: 0.22, rootMargin: '0px 0px -40px 0px' }
    );
    if (voyageMapRef.current) mapIo.observe(voyageMapRef.current);

    return () => {
      io.disconnect();
      mapIo.disconnect();
    };
  }, []);

  // Gallery Horizontal Snap-Lock Center Card Tracking
  const handleGalleryScroll = useCallback(() => {
    const scroller = galleryScrollerRef.current;
    if (!scroller) return;
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let closestIdx = 0;
    let bestDist = Infinity;
    const children = scroller.children;
    for (let i = 0; i < children.length; i++) {
      const card = children[i] as HTMLElement;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = i;
      }
    }
    setActiveGalleryIdx((prev) => (prev === closestIdx ? prev : closestIdx));
  }, []);

  const scrollToGalleryCard = useCallback((targetIdx: number) => {
    const scroller = galleryScrollerRef.current;
    if (!scroller) return;
    const clamped = Math.max(0, Math.min(5, targetIdx));
    const card = scroller.children[clamped] as HTMLElement | undefined;
    if (!card) return;
    const targetLeft = card.offsetLeft - (scroller.clientWidth - card.offsetWidth) / 2;
    scroller.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    setActiveGalleryIdx(clamped);
  }, []);

  const handleGalleryPointerDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const scroller = galleryScrollerRef.current;
    if (!scroller) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: scroller.scrollLeft,
      moved: false,
    };
    setIsGalleryDragging(true);
  }, []);

  const handleGalleryPointerMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    const scroller = galleryScrollerRef.current;
    if (!st.isDown || !scroller) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 5) st.moved = true;
    scroller.scrollLeft = st.scrollLeft - dx;
  }, []);

  const handleGalleryPointerUp = useCallback(() => {
    const st = dragStateRef.current;
    if (!st.isDown) return;
    st.isDown = false;
    setIsGalleryDragging(false);
    const scroller = galleryScrollerRef.current;
    if (!scroller) return;
    const center = scroller.scrollLeft + scroller.clientWidth / 2;
    let closestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < scroller.children.length; i++) {
      const card = scroller.children[i] as HTMLElement;
      const dist = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center);
      if (dist < bestDist) {
        bestDist = dist;
        closestIdx = i;
      }
    }
    scrollToGalleryCard(closestIdx);
  }, [scrollToGalleryCard]);

  // 3D Perspective Gatefold Unlock Handler + Choreographed Staggered Hero Reveal
  const handleUnlockGate = useCallback(() => {
    if (gatePhase !== 'closed') return;
    setGatePhase('opening');

    if (audioEngineRef.current && !musicPlaying) {
      audioEngineRef.current.play(effectiveSongUrl, effectiveSongStartSec);
      setMusicPlaying(true);
    }

    // Begin staggered typography sequence once the 3D doors part open to expose the hero sky
    window.setTimeout(() => {
      setHeroRevealed(true);
    }, 560);

    window.setTimeout(() => {
      setGatePhase('opened');
    }, 1760);
  }, [effectiveSongStartSec, effectiveSongUrl, gatePhase, musicPlaying]);

  const handleScrollToPrelude = useCallback(() => {
    const targetEl = sectionRefs.current.sanctuary;
    if (!targetEl) return;
    const scrollParent = findScrollParent(rootRef.current);
    if (scrollParent === window) {
      const top = targetEl.getBoundingClientRect().top + window.scrollY;
      if (smoothScrollRef.current) {
        smoothScrollRef.current.scrollTo(Math.max(0, top));
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      const parentEl = scrollParent as HTMLElement;
      const top =
        targetEl.getBoundingClientRect().top -
        parentEl.getBoundingClientRect().top +
        parentEl.scrollTop;
      if (smoothScrollRef.current) {
        smoothScrollRef.current.scrollTo(Math.max(0, top));
      } else {
        parentEl.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }
  }, []);

  const toggleMusic = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    if (musicPlaying) {
      engine.pause();
      setMusicPlaying(false);
    } else {
      engine.play(effectiveSongUrl, effectiveSongStartSec);
      setMusicPlaying(true);
    }
  }, [effectiveSongStartSec, effectiveSongUrl, musicPlaying]);

  const handleCopyAccount = useCallback((idx: number, rawAccount: string) => {
    const cleaned = rawAccount.replace(/\s+/g, '');
    if (!cleaned) return;
    navigator.clipboard?.writeText(cleaned).catch(() => {});
    setCopiedIngot(idx);
    window.setTimeout(() => {
      setCopiedIngot((prev) => (prev === idx ? null : prev));
    }, 2200);
  }, []);

  const handleSubmitRsvp = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmedName = rsvpName.trim();
      const trimmedMsg = rsvpMessage.trim();
      if (!trimmedName || rsvpSubmitting) return;

      setRsvpSubmitting(true);
      try {
        if (!site.id || site.id.startsWith('demo')) {
          const localEntry: SiteRsvp = {
            id: `local-${Date.now()}`,
            siteId: site.id || 'demo',
            guestName: trimmedName,
            attendance: rsvpAttendance,
            guestCount: rsvpAttendance === 'hadir' ? rsvpPax : 0,
            message: trimmedMsg || 'Semoga berbahagia selalu dalam ikatan suci yang abadi.',
            createdAt: new Date().toISOString(),
          };
          setWishes((prev) => [localEntry, ...prev]);
        } else {
          const created = await storage.submitSiteRsvp({
            siteId: site.id,
            guestName: trimmedName,
            attendance: rsvpAttendance,
            guestCount: rsvpAttendance === 'hadir' ? rsvpPax : 0,
            message: trimmedMsg || 'Semoga berbahagia selalu dalam ikatan suci yang abadi.',
          });
          setWishes((prev) => [created, ...prev]);
        }
        setWishIdx(0);
        setRsvpMessage('');
        setRsvpSealedSuccess(true);
        window.setTimeout(() => setRsvpSealedSuccess(false), 4500);
      } catch {
        // Keep form intact on network error
      } finally {
        setRsvpSubmitting(false);
      }
    },
    [rsvpAttendance, rsvpMessage, rsvpName, rsvpPax, rsvpSubmitting, site.id]
  );

  const brideNickname = str('bride_nickname', 'Mega');
  const groomNickname = str('groom_nickname', 'Abay');
  const honoredGuest = guestFromUrl || rawVal('default_guest_name').trim();

  const customMonogram = rawVal('couple_monogram').trim();
  const autoMonogramPair = useMemo(() => {
    const bInit = (brideNickname.trim()[0] || 'M').toUpperCase();
    const gInit = (groomNickname.trim()[0] || 'A').toUpperCase();
    return { bInit, gInit };
  }, [brideNickname, groomNickname]);

  const dresscodeMedallions = useMemo(
    () =>
      DEFAULT_DRESSCODE_MEDALLIONS.map((item) => {
        const raw = rawVal(item.fieldId).trim();
        const hex = /^#[0-9a-fA-F]{3,8}$/.test(raw) ? raw : item.defaultHex;
        return { ...item, hex };
      }),
    [rawVal]
  );

  const voyageChapters = useMemo(
    () => [
      {
        portField: 'story_1_port',
        portFallback: 'Pelabuhan I Awal',
        islandArt: ASSETS.island1Clean,
        posClass: styles.islandPos1,
        photoField: 'story_1_photo',
        photoFallback: SAMPLE_PHOTOS.story1,
        titleField: 'story_1_title',
        titleFallback: 'Pertemuan Di Bawah Langit Senja',
        textField: 'story_1_text',
        textFallback:
          'Dari sebuah percakapan hangat yang tak direncanakan, dua arah angin yang berbeda mulai berlayar menuju satu kompas yang sama.',
      },
      {
        portField: 'story_2_port',
        portFallback: 'Pelabuhan II Samudra',
        islandArt: ASSETS.island2Clean,
        posClass: styles.islandPos2,
        photoField: 'story_2_photo',
        photoFallback: SAMPLE_PHOTOS.story2,
        titleField: 'story_2_title',
        titleFallback: 'Mengarungi Samudra & Musim',
        textField: 'story_2_text',
        textFallback:
          'Melewati ombak rindu, jarak, dan doa yang tak pernah putus, kami belajar bahwa rumah bukanlah tempat, melainkan hati yang saling menjaga.',
      },
      {
        portField: 'story_3_port',
        portFallback: 'Pelabuhan III Ithaca',
        islandArt: ASSETS.island3Clean,
        posClass: styles.islandPos3,
        photoField: 'story_3_photo',
        photoFallback: SAMPLE_PHOTOS.story3,
        titleField: 'story_3_title',
        titleFallback: 'Berlabuh Abadi di Ithaca',
        textField: 'story_3_text',
        textFallback:
          'Kini kapal perjalanan kami menurunkan jangkar di pelabuhan suci pernikahan, mengikat janji setia di hadapan Tuhan dan keluarga tercinta.',
      },
    ],
    []
  );

  const currentStory = voyageChapters[activePort] || voyageChapters[0];
  const shipHarbor = SHIP_HARBOR_COORDS[activePort] || SHIP_HARBOR_COORDS[0];

  const calendarMeta = useMemo(() => {
    const year = weddingDate.getFullYear();
    const month = weddingDate.getMonth();
    const targetDay = weddingDate.getDate();
    const weekdayName = ID_WEEKDAYS_LONG[weddingDate.getDay()];
    const monthName = ID_MONTHS[month];
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    const fullFormatted = `${weekdayName}, ${targetDay} ${monthName} ${year}`;
    return {
      monthYearLabel: `${monthName} ${year}`,
      monthUpper: monthName.toUpperCase(),
      weekdayUpper: weekdayName.toUpperCase(),
      yearStr: String(year),
      fullFormatted,
      targetDay,
      cells,
    };
  }, [weddingDate]);

  const venueNameText = str('venue_name', 'The Grand Parthenon Ballroom, Hotel Mulia Senayan');
  const venueAddrText = str(
    'venue_address',
    'Jl. Asia Afrika, Gelora, Kecamatan Tanah Abang, Jakarta Pusat'
  );
  const mapsUrl = useMemo(() => {
    const customUrl = rawVal('venue_maps_url').trim();
    if (customUrl) return customUrl;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${venueNameText} ${venueAddrText}`
    )}`;
  }, [rawVal, venueAddrText, venueNameText]);

  const gcalUrl = useMemo(
    () =>
      buildGoogleCalendarUrl(
        `Pernikahan ${brideNickname} & ${groomNickname}`,
        weddingDate,
        `${venueNameText}, ${venueAddrText}`,
        `Undangan Pernikahan ${brideNickname} & ${groomNickname}`
      ),
    [brideNickname, groomNickname, venueAddrText, venueNameText, weddingDate]
  );

  const timelineEvents = useMemo(
    () => [
      {
        timeField: 'akad_time',
        timeFallback: '09.00',
        titleField: 'akad_title',
        titleFallback: 'Pemberkatan Suci',
        descField: 'akad_desc',
        descFallback: 'Pengucapan janji suci pernikahan di hadapan Tuhan & keluarga inti.',
      },
      {
        timeField: 'resepsi_time',
        timeFallback: '11.30',
        titleField: 'resepsi_title',
        titleFallback: 'Penyambutan Tamu',
        descField: 'resepsi_desc',
        descFallback: 'Prosesi kirab pengantin & ramah tamah kehormatan.',
      },
      {
        timeField: 'afterparty_time',
        timeFallback: '18.30',
        titleField: 'afterparty_title',
        titleFallback: 'Grand Symposium',
        descField: 'afterparty_desc',
        descFallback: 'Perjamuan makan malam agung diiringi alunan orkestra klasik.',
      },
      {
        timeField: 'event_4_time',
        timeFallback: '20.30',
        titleField: 'event_4_title',
        titleFallback: 'Toast & Starlight Dance',
        descField: 'event_4_desc',
        descFallback: 'Bersulang kebahagiaan & dansa penutup bersama sahabat.',
      },
    ],
    []
  );

  const galleryItems = useMemo(
    () => [
      { fieldId: 'gallery_1', fallback: SAMPLE_PHOTOS.gal1 },
      { fieldId: 'gallery_2', fallback: SAMPLE_PHOTOS.gal2 },
      { fieldId: 'gallery_3', fallback: SAMPLE_PHOTOS.gal3 },
      { fieldId: 'gallery_4', fallback: SAMPLE_PHOTOS.gal4 },
      { fieldId: 'gallery_5', fallback: SAMPLE_PHOTOS.gal5 },
      { fieldId: 'gallery_6', fallback: SAMPLE_PHOTOS.gal6 },
    ],
    []
  );

  const resolvedGalleryUrls = useMemo(
    () =>
      galleryItems.map((g) => {
        const val = rawVal(g.fieldId).trim();
        return val || g.fallback;
      }),
    [galleryItems, rawVal]
  );

  const hasSecondIngot = Boolean(
    rawVal('bank_2_name').trim() || rawVal('bank_2_account_number').trim()
  );

  const activeWish = wishes[wishIdx] || wishes[0] || SAMPLE_WISHES[0];

  return (
    <div
      ref={rootRef}
      className={`${styles.odysseyPage} ${
        editorBridge ? styles.odysseyEditorMode : ''
      } ${
        gatePhase === 'closed' && !editorBridge ? styles.odysseyPageLocked : ''
      }`}
    >
      <audio ref={audioElRef} className={styles.hiddenAudio} preload="none" />

      {/* =====================================================================
          AMBIENT FLOATING PETALS & WARM GOLDEN LIGHT DUST MOTES (60FPS GPU)
          ===================================================================== */}
      {gatePhase !== 'closed' && (
        <div className={styles.petalViewportLayer} aria-hidden="true">
          {AMBIENT_LIGHT_MOTES.map((m) => (
            <span
              key={`mote-${m.id}`}
              className={styles.goldenLightMote}
              style={
                {
                  left: m.left,
                  top: m.top,
                  width: `${m.size}px`,
                  height: `${m.size}px`,
                  '--mote-dur': m.dur,
                  '--mote-delay': m.delay,
                } as React.CSSProperties
              }
            />
          ))}
          {WHITE_PETALS.map((p) => (
            <img
              key={p.id}
              src={p.img}
              alt=""
              className={styles.whitePetal}
              style={
                {
                  '--petal-left': p.left,
                  '--petal-size': `${p.size}px`,
                  '--petal-dur': p.dur,
                  '--petal-delay': p.delay,
                  '--petal-sway': p.sway,
                  '--petal-op': p.op,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* Persistent Audio Toggle */}
      {gatePhase !== 'closed' && (
        <button
          type="button"
          onClick={toggleMusic}
          className={`${styles.floatingMusicBtn} ${
            musicPlaying ? styles.floatingMusicBtnSpin : ''
          }`}
          aria-label={musicPlaying ? 'Matikan musik latar' : 'Putar musik latar'}
          title={str('song_title', 'The Odyssey Orchestral Suite')}
        >
          {musicPlaying ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      )}

      {/* =====================================================================
          PROLOGUE: MINIMALIST LUXURY 3D GATEFOLD DOUBLE-DOOR COVER (100DVH)
          3D Perspective Swing + Embossed Baroque Crest Attached to Left Panel
          ===================================================================== */}
      <div
        ref={(el) => {
          sectionRefs.current.gate = el;
        }}
        className={`${styles.gateOverlay} ${
          gatePhase === 'opening'
            ? styles.gateOverlayOpening
            : gatePhase === 'opened'
              ? styles.gateOverlayHidden
              : ''
        }`}
        aria-hidden={gatePhase === 'opened'}
      >
        <div className={styles.gateStudioBackdropLeft} aria-hidden="true" />
        <div className={styles.gateStudioBackdropRight} aria-hidden="true" />

        <div className={styles.gateStageFrame}>
          <div className={styles.gateDoorsWrap}>
            {/* LEFT GATEFOLD PANEL (Carries the Embossed Monogram Crest in 3D Space!) */}
            <div className={`${styles.gateWing} ${styles.gateWingLeft}`}>
              <div className={styles.gateWingSurface} aria-hidden="true">
                <img src={ASSETS.parchmentTex} alt="" className={styles.gateWingPaperGrain} />
                <div className={styles.gateWingBlindDeboss} />
                <div className={styles.gateWingSeamShadowLeft} />
                <div className={styles.gateWingTurnShadow} />
              </div>

              {/* Ornate Die-Cut Embossed Baroque Monogram Seal Mounted on Left Panel Seam Edge */}
              <div className={styles.gateAttachedSealAnchor}>
                <button
                  type="button"
                  onClick={handleUnlockGate}
                  className={styles.gateSealButton}
                  aria-label={str('gate_cta_label', 'Sentuh Segel')}
                >
                  <img
                    src={ASSETS.baroqueSealClean}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={styles.gateSealPlaqueImg}
                  />
                  <span className={styles.gateSealMonogramBox}>
                    {customMonogram ? (
                      <span className={styles.gateSealMonogramCustom}>{customMonogram}</span>
                    ) : (
                      <span className={styles.gateSealMonogramPair} aria-hidden="true">
                        <span className={styles.gateSealInitialLead}>
                          {autoMonogramPair.bInit}
                        </span>
                        <span className={styles.gateSealInitialTrail}>
                          {autoMonogramPair.gInit}
                        </span>
                      </span>
                    )}
                  </span>
                </button>
              </div>
            </div>

            {/* RIGHT GATEFOLD PANEL */}
            <div className={`${styles.gateWing} ${styles.gateWingRight}`} aria-hidden="true">
              <div className={styles.gateWingSurface}>
                <img src={ASSETS.parchmentTex} alt="" className={styles.gateWingPaperGrain} />
                <div className={styles.gateWingBlindDeboss} />
                <div className={styles.gateWingSeamShadowRight} />
                <div className={styles.gateWingTurnShadow} />
              </div>
            </div>
          </div>

          {/* Understated Minimalist Prompt & Honored Guest Line Below Seal */}
          <div className={styles.gateBottomPromptWrap}>
            <button
              type="button"
              onClick={handleUnlockGate}
              className={styles.gateWhisperOpenBtn}
            >
              {str('gate_cta_label', 'Sentuh Segel')}
            </button>
            {honoredGuest && (
              <p className={styles.gateWhisperGuest}>
                {str('guest_greeting_label', 'Kepada Yth.')}{' '}
                <strong>{honoredGuest}</strong>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          PROPORTIONAL INVITATION COLUMN (SEAMLESS CONTINUOUS PARCHMENT GROUND)
          ===================================================================== */}
      <main className={styles.invitationColumn}>
        {/* ===================================================================
            SECTION 1: DEDICATED FULL-VIEWPORT LIVING HERO (100SVH / 100DVH)
            Strictly Separated in DOM — Couple Names are 100% Primary Highlight!
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.hero = el;
          }}
          aria-label="Pembuka Undangan Pernikahan"
          className={`${styles.heroSection} ${heroRevealed ? styles.heroIsRevealed : ''}`}
        >
          {/* Living Parallax Classical Harbour & Sunlit Sanctuary Backdrop */}
          <div className={styles.heroBackdropClip} aria-hidden="true">
            <div className={styles.heroPanoramaParallax} data-go-parallax="0.14">
              <img
                src={ASSETS.olympusPanorama}
                alt=""
                className={styles.heroPanoramaImg}
              />
            </div>
            <div className={styles.heroAtmosphericSkyVeil} />

            {/* Twinkling Golden Celestial Stars / Sun-Glints */}
            <div className={styles.heroStarfieldLayer}>
              {HERO_CELESTIAL_STARS.map((st) => (
                <span
                  key={st.id}
                  className={styles.heroTwinkleStar}
                  style={
                    {
                      left: st.left,
                      top: st.top,
                      width: `${st.size}px`,
                      height: `${st.size}px`,
                      '--twinkle-dur': st.dur,
                      '--twinkle-delay': st.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            {/* Calm Golden Harbour Water Reflection Shimmer */}
            <div className={styles.heroWaterReflectionZone}>
              <div className={styles.heroWaterShimmerA} />
              <div className={styles.heroWaterShimmerB} />
            </div>

            {/* Slowly Gliding Foreground Classical Sailing Barque Across Water */}
            <div className={styles.heroGlidingVesselTrack}>
              <div className={styles.heroGlidingVesselGlide}>
                <div className={styles.heroGlidingVesselBuoyancy}>
                  <div className={styles.heroVesselWakeLine} />
                  <div className={styles.heroVesselWaterGlow} />
                  <img
                    src={ASSETS.royalBarqueClean}
                    alt=""
                    draggable={false}
                    className={styles.heroVesselImg}
                  />
                  <img
                    src={ASSETS.royalBarqueClean}
                    alt=""
                    draggable={false}
                    className={styles.heroVesselReflectionImg}
                  />
                </div>
              </div>
            </div>

            {/* Classical Sanctuary Columns Softly Framing Hero Edges */}
            <div className={styles.heroEdgePillarLeft} data-go-parallax="0.06">
              <img src={ASSETS.olympusPillar} alt="" />
            </div>
            <div className={styles.heroEdgePillarRight} data-go-parallax="0.06">
              <img src={ASSETS.olympusPillar} alt="" />
            </div>

            {/* Top Whispering Botanical Blossoms Framing Upper Corners */}
            <div className={styles.heroTopCornerBlossomLeft}>
              <div
                className={styles.windSwaySlow}
                style={
                  {
                    '--sway-origin': '50% 0%',
                    '--sway-dur': '6.4s',
                    '--sway-amp': '2.2deg',
                  } as React.CSSProperties
                }
              >
                <img src={ASSETS.hangingBlossom} alt="" />
              </div>
            </div>
            <div className={styles.heroTopCornerBlossomRight}>
              <div
                className={styles.windSwaySlow}
                style={
                  {
                    '--sway-origin': '50% 0%',
                    '--sway-dur': '7s',
                    '--sway-delay': '-2.1s',
                    '--sway-amp': '2.2deg',
                  } as React.CSSProperties
                }
              >
                <img src={ASSETS.hangingBlossom} alt="" />
              </div>
            </div>

            {/* 240px 9-Stop Smoothstep Bottom Bridge Into Exact #F4EEE8 */}
            <div className={styles.heroBottomSeamlessBridge} />
          </div>

          {/* Choreographed 3-Step Staggered Typography Centerpiece */}
          <div className={styles.heroTypographyContent}>
            {/* STEP 1 (0ms): Couple Names — Primary Visual Focal Point */}
            <div className={`${styles.heroNamesBlock} ${styles.heroStaggerStep1}`}>
              <CanvasEditableText
                fieldId="bride_nickname"
                value={rawVal('bride_nickname')}
                fallback="Mega"
                fontFamily={displayFontFor('bride_nickname')}
                tag="h1"
                maxLength={26}
                className={styles.heroCoupleNameText}
                bridge={editorBridge}
              />
              <span className={styles.heroAmpersandLine} aria-hidden="true">
                <span className={styles.heroAmpersandRule} />
                <span className={styles.heroAmpersandGlyph}>&amp;</span>
                <span className={styles.heroAmpersandRule} />
              </span>
              <CanvasEditableText
                fieldId="groom_nickname"
                value={rawVal('groom_nickname')}
                fallback="Abay"
                fontFamily={displayFontFor('groom_nickname')}
                tag="p"
                maxLength={26}
                className={styles.heroCoupleNameText}
                bridge={editorBridge}
              />
            </div>

            {/* STEP 2 (220ms): Introductory Invitation Sub-Text */}
            <div className={`${styles.heroIntroWrap} ${styles.heroStaggerStep2}`}>
              <CanvasEditableText
                fieldId="hero_kicker"
                value={rawVal('hero_kicker')}
                fallback="Dengan penuh rasa syukur mengundang Anda pada perayaan pernikahan kami"
                fontFamily={bodyFontFor('hero_kicker')}
                tag="p"
                maxLength={90}
                className={styles.heroIntroSubtext}
                bridge={editorBridge}
              />
            </div>

            {/* STEP 3 (440ms): Date Trio, Venue Location, & Gentle Scroll Cue */}
            <div className={`${styles.heroDetailsWrap} ${styles.heroStaggerStep3}`}>
              <div className={styles.heroEditorialDateRow}>
                <span className={styles.heroDateSideCell}>{calendarMeta.monthUpper}</span>
                <span className={styles.heroDateDayNum}>{calendarMeta.targetDay}</span>
                <span className={styles.heroDateSideCell}>{calendarMeta.yearStr}</span>
              </div>
              <p className={styles.heroWeekdayTrack}>{calendarMeta.weekdayUpper}</p>
              <p className={styles.heroVenueSummary}>{venueNameText}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleScrollToPrelude}
            className={`${styles.heroScrollCueBtn} ${styles.heroStaggerStep3}`}
            aria-label="Gulir ke bagian berikutnya"
          >
            <ChevronDown size={18} strokeWidth={1.6} />
          </button>
        </section>

        {/* ===================================================================
            SECTION 2: PRELUDE — SANCTUARY PORTRAIT & SABDA CINTA (DEDICATED)
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.sanctuary = el;
          }}
          data-go-reveal="prelude"
          className={`${styles.preludeSection} ${
            revealedBlocks.prelude ? styles.isRevealed : ''
          }`}
        >
          <div className={styles.preludeColonnadeBackdrop} aria-hidden="true">
            <div className={styles.parallaxFill} data-go-parallax="0.1">
              <img src={ASSETS.colonnadeGardenClean} alt="" />
            </div>
          </div>

          {/* Classical Olympus Columns & Floral Urns Enriching Sanctuary Framing */}
          <div className={styles.preludePillarLeft} data-go-parallax="0.07" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>
          <div className={styles.preludePillarRight} data-go-parallax="0.07" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>
          <div className={styles.preludeUrnLeft} aria-hidden="true">
            <img src={ASSETS.floralUrn} alt="" />
          </div>
          <div className={styles.preludeUrnRight} aria-hidden="true">
            <img src={ASSETS.floralUrn} alt="" />
          </div>
          <div className={styles.preludeCornerStoneLeft} aria-hidden="true">
            <img src={ASSETS.cornerStonePillar} alt="" />
          </div>
          <div className={styles.preludeCornerStoneRight} aria-hidden="true">
            <img src={ASSETS.cornerStonePillar} alt="" />
          </div>

          <div
            className={styles.preludeHeader}
            style={{ '--stagger': '0ms' } as React.CSSProperties}
          >
            <p className={`${styles.actEyebrow} ${styles.staggerReveal}`}>
              Prelude • Oracle Sanctuary
            </p>
          </div>

          {/* Framed Couple Sanctuary Portrait */}
          <div
            className={`${styles.preludePortraitFrameBox} ${styles.staggerReveal}`}
            style={{ '--stagger': '160ms' } as React.CSSProperties}
          >
            <CanvasEditablePhoto
              fieldId="couple_hero_photo"
              className={styles.preludePortraitPhotoHole}
              bridge={editorBridge}
            >
              <img
                src={str('couple_hero_photo', SAMPLE_PHOTOS.hero)}
                alt={`${brideNickname} & ${groomNickname}`}
                className={styles.preludePortraitImg}
              />
            </CanvasEditablePhoto>
            <img
              src={ASSETS.galleryFrameClean}
              alt=""
              aria-hidden="true"
              className={styles.preludePortraitGoldRim}
            />
          </div>

          {/* Shaped Verse Plaque Card (clean_verse_plaque.webp) */}
          <div
            className={`${styles.act1VersePlaqueWrap} ${styles.staggerReveal}`}
            style={{ '--stagger': '320ms' } as React.CSSProperties}
          >
            <img
              src={ASSETS.versePlaqueHoriz}
              alt=""
              aria-hidden="true"
              className={styles.act1VersePlaqueBg}
            />
            <div className={styles.act1VerseVectorRotator} aria-hidden="true">
              <img src={ASSETS.verseVectorBorder} alt="" />
            </div>

            <div className={styles.act1VerseOrnamentRow} aria-hidden="true">
              <span className={styles.act1VerseHairline} />
              <img
                src={ASSETS.verseCrestRing}
                alt=""
                className={styles.act1VerseCenterCrest}
              />
              <span
                className={`${styles.act1VerseHairline} ${styles.act1VerseHairlineRight}`}
              />
            </div>

            <div className={styles.act1VerseContent}>
              <CanvasEditableText
                fieldId="opening_quote"
                value={rawVal('opening_quote')}
                fallback="Sebagaimana pelayaran panjang mengarungi samudra dan gugusan bintang akhirnya menemukan pelabuhan sejatinya di Ithaca, demikianlah dua perjalanan hidup kami berlabuh dalam satu ikatan suci yang abadi"
                fontFamily={bodyFontFor('opening_quote')}
                tag="p"
                multiline
                maxLength={380}
                className={styles.act1VerseQuote}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="opening_quote_source"
                value={rawVal('opening_quote_source')}
                fallback="Kidung Cinta & Kesetiaan • Homeric Blessing"
                fontFamily={displayFontFor('opening_quote_source')}
                tag="p"
                maxLength={70}
                className={styles.act1VerseSource}
                bridge={editorBridge}
              />
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 3: ACT II — THE TWO NOBLE HOUSES (ZERO SEAM MULTI-STOP BLEND)
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.houses = el;
          }}
          className={styles.act2NobleHouses}
        >
          {/* Seamless Multi-Stop Masked Watercolor Wash (Zero Hard Edge!) */}
          <div className={styles.act2WatercolorBg} aria-hidden="true">
            <div className={styles.parallaxFill} data-go-parallax="0.09">
              <img src={ASSETS.act2WashClean} alt="" />
            </div>
          </div>

          <header
            data-go-reveal="act2Head"
            className={`${styles.act2HeaderBlock} ${
              revealedBlocks.act2Head ? styles.isRevealed : ''
            }`}
          >
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="sanctuary_subtitle"
                value={rawVal('sanctuary_subtitle')}
                fallback="Act II • The Two Noble Houses"
                fontFamily={displayFontFor('sanctuary_subtitle')}
                tag="p"
                maxLength={70}
                className={styles.actEyebrow}
                bridge={editorBridge}
              />
            </div>
            <h2
              className={`${styles.sectionHeading} ${styles.staggerReveal}`}
              style={{ '--stagger': '160ms' } as React.CSSProperties}
            >
              Mempelai Yang Berbahagia
            </h2>
          </header>

          {/* BRIDE PORTRAIT SHOWCASE */}
          <div
            data-go-reveal="act2Bride"
            className={`${styles.noblePortraitStage} ${
              revealedBlocks.act2Bride ? styles.isRevealed : ''
            }`}
          >
            <div
              className={styles.nobleStaticPillarLeft}
              data-go-parallax="0.07"
              aria-hidden="true"
            >
              <img src={ASSETS.noblePillar} alt="" />
            </div>
            <div
              className={styles.nobleStaticPillarRight}
              data-go-parallax="0.07"
              aria-hidden="true"
            >
              <img src={ASSETS.noblePillar} alt="" />
            </div>

            <div className={styles.pillarVineClusterLeft} aria-hidden="true">
              <img src={ASSETS.vineClusterLarge} alt="" />
            </div>
            <div className={styles.pillarVineClusterRight} aria-hidden="true">
              <img src={ASSETS.vineClusterLarge} alt="" />
            </div>

            <div
              className={`${styles.ambientButterfly} ${styles.butterflyPathB}`}
              style={{
                left: 'calc(14 * var(--u))',
                top: 'calc(6 * var(--u))',
                width: 'calc(8 * var(--u))',
              }}
              aria-hidden="true"
            >
              <img src={ASSETS.butterfly2} alt="" />
            </div>

            <div
              className={`${styles.coupleOvalFrameBox} ${styles.staggerReveal}`}
              style={{ '--stagger': '80ms' } as React.CSSProperties}
            >
              <div className={styles.ovalLilyBranchUpperLeft} aria-hidden="true">
                <img src={ASSETS.ovalYellowLily} alt="" />
              </div>
              <div className={styles.ovalLilyBranchLowerRight} aria-hidden="true">
                <img src={ASSETS.ovalYellowLily} alt="" />
              </div>

              <CanvasEditablePhoto
                fieldId="bride_photo"
                className={styles.coupleOvalPhotoHole}
                bridge={editorBridge}
              >
                <img
                  src={str('bride_photo', SAMPLE_PHOTOS.bride)}
                  alt={str('bride_full_name', 'Aurelia Larasati')}
                  className={styles.coupleOvalPhotoImg}
                />
              </CanvasEditablePhoto>
              <img
                src={ASSETS.coupleOvalFrame}
                alt=""
                aria-hidden="true"
                className={styles.coupleOvalGoldRim}
              />
            </div>

            <div
              className={`${styles.nobleMetaStack} ${styles.staggerReveal}`}
              style={{ '--stagger': '240ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="bride_title_badge"
                value={rawVal('bride_title_badge')}
                fallback="The Bride"
                fontFamily={displayFontFor('bride_title_badge')}
                tag="p"
                maxLength={44}
                className={styles.nobleRoleBadge}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="bride_full_name"
                value={rawVal('bride_full_name')}
                fallback="Aurelia Larasati"
                fontFamily={displayFontFor('bride_full_name')}
                tag="h3"
                maxLength={75}
                className={styles.noblePersonName}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="bride_parents"
                value={rawVal('bride_parents')}
                fallback="Putri Pertama dari Bapak Hendra Wijaya & Ibu Ratna Kusuma"
                fontFamily={bodyFontFor('bride_parents')}
                tag="p"
                multiline
                maxLength={150}
                className={styles.nobleParentsLineage}
                bridge={editorBridge}
              />
            </div>
          </div>

          {/* GROOM PORTRAIT SHOWCASE */}
          <div
            data-go-reveal="act2Groom"
            className={`${styles.noblePortraitStage} ${
              revealedBlocks.act2Groom ? styles.isRevealed : ''
            }`}
          >
            <div
              className={styles.nobleStaticPillarLeft}
              data-go-parallax="0.07"
              aria-hidden="true"
            >
              <img src={ASSETS.noblePillar} alt="" />
            </div>
            <div
              className={styles.nobleStaticPillarRight}
              data-go-parallax="0.07"
              aria-hidden="true"
            >
              <img src={ASSETS.noblePillar} alt="" />
            </div>

            <div className={styles.pillarSprigEdgeLeft} aria-hidden="true">
              <img src={ASSETS.vineSprigSmall} alt="" />
            </div>
            <div className={styles.pillarSprigEdgeRight} aria-hidden="true">
              <img src={ASSETS.vineSprigSmall} alt="" />
            </div>

            <div className={styles.pillarVineClusterLeft} aria-hidden="true">
              <img src={ASSETS.vineClusterLarge} alt="" />
            </div>
            <div className={styles.pillarVineClusterRight} aria-hidden="true">
              <img src={ASSETS.vineClusterLarge} alt="" />
            </div>

            <div
              className={`${styles.coupleOvalFrameBox} ${styles.staggerReveal}`}
              style={{ '--stagger': '80ms' } as React.CSSProperties}
            >
              <div className={styles.ovalLilyBranchUpperLeft} aria-hidden="true">
                <img src={ASSETS.ovalYellowLily} alt="" />
              </div>
              <div className={styles.ovalLilyBranchLowerRight} aria-hidden="true">
                <img src={ASSETS.ovalYellowLily} alt="" />
              </div>

              <CanvasEditablePhoto
                fieldId="groom_photo"
                className={styles.coupleOvalPhotoHole}
                bridge={editorBridge}
              >
                <img
                  src={str('groom_photo', SAMPLE_PHOTOS.groom)}
                  alt={str('groom_full_name', 'Damian Prakoso')}
                  className={styles.coupleOvalPhotoImg}
                />
              </CanvasEditablePhoto>
              <img
                src={ASSETS.coupleOvalFrame}
                alt=""
                aria-hidden="true"
                className={styles.coupleOvalGoldRim}
              />
            </div>

            <div
              className={`${styles.nobleMetaStack} ${styles.staggerReveal}`}
              style={{ '--stagger': '240ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="groom_title_badge"
                value={rawVal('groom_title_badge')}
                fallback="The Groom"
                fontFamily={displayFontFor('groom_title_badge')}
                tag="p"
                maxLength={44}
                className={styles.nobleRoleBadge}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="groom_full_name"
                value={rawVal('groom_full_name')}
                fallback="Damian Prakoso"
                fontFamily={displayFontFor('groom_full_name')}
                tag="h3"
                maxLength={75}
                className={styles.noblePersonName}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="groom_parents"
                value={rawVal('groom_parents')}
                fallback="Putra Kedua dari Bapak Surya Atmaja & Ibu Dewi Lestari"
                fontFamily={bodyFontFor('groom_parents')}
                tag="p"
                multiline
                maxLength={150}
                className={styles.nobleParentsLineage}
                bridge={editorBridge}
              />
            </div>
          </div>

          {/* Softly Feathered Classical Dentil Cornice Divider */}
          <div className={styles.act2CorniceBand} aria-hidden="true">
            <img src={ASSETS.corniceBeamClean} alt="" />
          </div>
        </section>

        {/* ===================================================================
            SECTION 4: ACT III — "THE ODYSSEY OF US" (PRECISION FRAME & SHIP)
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.voyage = el;
          }}
          data-go-reveal="act3All"
          className={`${styles.act3VoyageSection} ${
            revealedBlocks.act3All ? styles.isRevealed : ''
          }`}
        >
          <div className={styles.act3FrescoBackdrop} aria-hidden="true">
            <div className={styles.parallaxFill} data-go-parallax="0.11">
              <img src={ASSETS.aegeanFrescoBg} alt="" />
            </div>
          </div>

          <header className={styles.act3HeaderStack}>
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Act III • The Aegean Sea Voyage
            </p>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '150ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="voyage_heading"
                value={rawVal('voyage_heading')}
                fallback="The Odyssey of Us"
                fontFamily={displayFontFor('voyage_heading')}
                tag="h2"
                maxLength={55}
                className={styles.sectionHeading}
                bridge={editorBridge}
              />
            </div>
            <p
              className={`${styles.bodyLead} ${styles.staggerReveal}`}
              style={{ '--stagger': '280ms' } as React.CSSProperties}
            >
              Sentuh pulau di peta untuk melayarkan bahtera klasik menyusuri kisah perjalanan kami.
            </p>
          </header>

          {/* Interactive Aegean Parchment Scroll Map (Animated Roll Unfurling!) */}
          <div
            ref={voyageMapRef}
            className={`${styles.voyageScrollStage} ${
              mapUnrolled ? styles.voyageScrollUnrolled : ''
            }`}
          >
            {/* Synchronized Clip Layer Unrolling Outward From Behind Both Scroll Rods */}
            <div className={styles.voyageMapUnrollClip}>
              <img
                src={ASSETS.voyageMapHoriz}
                alt=""
                aria-hidden="true"
                className={styles.voyageScrollPaperImg}
              />

              <div className={styles.voyageMapContentLayer}>
                <img
                  src={ASSETS.compassRose}
                  alt=""
                  aria-hidden="true"
                  className={styles.voyageCompass}
                />

                <img
                  src={ASSETS.mapCloud}
                  alt=""
                  aria-hidden="true"
                  className={styles.voyageCloudLeft}
                />
                <img
                  src={ASSETS.mapCloud}
                  alt=""
                  aria-hidden="true"
                  className={styles.voyageCloudRight}
                />

                <img
                  src={ASSETS.routeDash1}
                  alt=""
                  aria-hidden="true"
                  className={`${styles.voyageRoute1} ${
                    activePort >= 1 ? styles.voyageRouteActive : ''
                  }`}
                />
                <div
                  aria-hidden="true"
                  className={`${styles.voyageRoute2} ${
                    activePort >= 2 ? styles.voyageRouteActive : ''
                  }`}
                >
                  <img
                    src={ASSETS.routeDash2}
                    alt=""
                    className={styles.voyageRoute2Inner}
                  />
                </div>

                {voyageChapters.map((ch, idx) => (
                  <button
                    key={ch.portField}
                    type="button"
                    data-canvas-field={ch.portField}
                    onClick={() => {
                      setActivePort(idx);
                      editorBridge?.onActiveSlideChange?.(idx);
                      editorBridge?.onSelectField(ch.portField);
                    }}
                    className={`${styles.islandHotspotBtn} ${ch.posClass} ${
                      activePort === idx ? styles.islandHotspotActive : ''
                    }`}
                    aria-label={str(ch.portField, ch.portFallback)}
                  >
                    {activePort === idx && <span className={styles.islandBeaconPulse} />}
                    <img src={ch.islandArt} alt="" className={styles.islandArtImg} />
                    <div className={styles.portRibbonBadge}>
                      <img
                        src={ASSETS.portRibbonHoriz}
                        alt=""
                        aria-hidden="true"
                        className={styles.portRibbonBgImg}
                      />
                      <span className={styles.portRibbonText}>
                        {str(ch.portField, ch.portFallback)}
                      </span>
                    </div>
                  </button>
                ))}

                {/* High-Resolution Editorial Royal Barque (Zero Clipart / Zero Watermark!) */}
                <div
                  className={styles.sailingShipMover}
                  style={{
                    left: shipHarbor.left,
                    top: shipHarbor.top,
                    transform: `rotate(${shipHarbor.tilt})`,
                  }}
                  aria-hidden="true"
                >
                  <div className={styles.sailingShipRocking}>
                    <img src={ASSETS.royalBarqueClean} alt="" />
                  </div>
                </div>

                <span className={styles.mapTapHintPlain}>Klik Pelabuhan Yang Dituju</span>
              </div>
            </div>

            {/* Two Physical Wooden Scroll Rods Unrolling Outward in 60fps Lockstep */}
            <img
              src={ASSETS.scrollRodClean}
              alt=""
              aria-hidden="true"
              className={styles.voyageScrollRodLeft}
            />
            <img
              src={ASSETS.scrollRodClean}
              alt=""
              aria-hidden="true"
              className={styles.voyageScrollRodRight}
            />
          </div>

          {/* Soft Feathered Framing Pillars Flanking the Odyssey Story Niche */}
          <div className={styles.sectionFlankPillarLeft} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>
          <div className={styles.sectionFlankPillarRight} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>

          {/* Precision Baroque Gold Story Frame (1600:1143 + Exact Zero-Gap Alpha Mask!) */}
          <div
            className={`${styles.storyBaroqueFrameBox} ${styles.staggerReveal}`}
            style={{ '--stagger': '480ms' } as React.CSSProperties}
          >
            <CanvasEditablePhoto
              key={currentStory.photoField}
              fieldId={currentStory.photoField}
              className={styles.storyPhotoHole}
              bridge={editorBridge}
            >
              <img
                src={str(currentStory.photoField, currentStory.photoFallback)}
                alt={str(currentStory.titleField, currentStory.titleFallback)}
                className={styles.storyPhotoImg}
              />
            </CanvasEditablePhoto>
            <img
              src={ASSETS.storyGoldFrame}
              alt=""
              aria-hidden="true"
              className={styles.storyGoldFrameImg}
            />
          </div>

          <div key={`story-copy-${activePort}`} className={styles.storyCopyBlock}>
            <CanvasEditableText
              fieldId={currentStory.titleField}
              value={rawVal(currentStory.titleField)}
              fallback={currentStory.titleFallback}
              fontFamily={displayFontFor(currentStory.titleField)}
              tag="h3"
              maxLength={65}
              className={styles.storyChapterTitle}
              bridge={editorBridge}
            />
            <CanvasEditableText
              fieldId={currentStory.textField}
              value={rawVal(currentStory.textField)}
              fallback={currentStory.textFallback}
              fontFamily={bodyFontFor(currentStory.textField)}
              tag="p"
              multiline
              maxLength={290}
              className={styles.bodyLead}
              bridge={editorBridge}
            />
          </div>

          <img
            src={ASSETS.floralGarlandClean}
            alt=""
            aria-hidden="true"
            className={styles.floralGarlandDivider}
          />
        </section>

        {/* ===================================================================
            SECTION 5: ACT IV — THE CELESTIAL ASTROLABE ("HARI PENYATUAN AGUNG")
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.astrolabe = el;
          }}
          data-go-reveal="act4All"
          className={`${styles.act4AstrolabeSection} ${
            revealedBlocks.act4All ? styles.isRevealed : ''
          }`}
        >
          <div
            className={styles.act4WatermarkClockWrap}
            data-go-parallax="0.1"
            aria-hidden="true"
          >
            <img
              src={ASSETS.watermarkClock}
              alt=""
              className={styles.act4WatermarkClock}
            />
          </div>

          <div className={styles.act4IonicSketchRight} aria-hidden="true">
            <img src={ASSETS.ionicLineArt} alt="" />
          </div>
          <div className={styles.act4IonicSketchLeft} aria-hidden="true">
            <img src={ASSETS.ionicLineArt} alt="" />
          </div>

          <div className={styles.act4SwayLeafLeft} aria-hidden="true">
            <img src={ASSETS.ovalYellowLily} alt="" />
          </div>
          <div className={styles.act4SwayLeafRight} aria-hidden="true">
            <img src={ASSETS.ovalYellowLily} alt="" />
          </div>

          <header className={styles.act4HeaderBlock}>
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Act IV • The Celestial Astrolabe
            </p>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '160ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="savedate_headline"
                value={rawVal('savedate_headline')}
                fallback="Hari Penyatuan Agung"
                fontFamily={displayFontFor('savedate_headline')}
                tag="h2"
                maxLength={55}
                className={styles.sectionHeading}
                bridge={editorBridge}
              />
            </div>
          </header>

          <div
            className={`${styles.romanClockStage} ${styles.staggerReveal}`}
            style={{ '--stagger': '280ms' } as React.CSSProperties}
            aria-hidden="true"
          >
            <div className={styles.romanClockDialGold} />
            <div className={styles.romanClockHandMinute} />
            <div className={styles.romanClockHandHour} />
            <div className={styles.romanClockPin} />
          </div>

          <div
            className={`${styles.countdownGrid} ${styles.staggerReveal}`}
            style={{ '--stagger': '380ms' } as React.CSSProperties}
            aria-label="Hitung Mundur Hari Pernikahan"
          >
            <div className={styles.countdownCell}>
              <span className={styles.countdownNumber}>{countdown.days}</span>
              <span className={styles.countdownUnit}>Hari</span>
            </div>
            <div className={styles.countdownCell}>
              <span className={styles.countdownNumber}>
                {String(countdown.hours).padStart(2, '0')}
              </span>
              <span className={styles.countdownUnit}>Jam</span>
            </div>
            <div className={styles.countdownCell}>
              <span className={styles.countdownNumber}>
                {String(countdown.mins).padStart(2, '0')}
              </span>
              <span className={styles.countdownUnit}>Menit</span>
            </div>
            <div className={styles.countdownCell}>
              <span className={styles.countdownNumber}>
                {String(countdown.secs).padStart(2, '0')}
              </span>
              <span className={styles.countdownUnit}>Detik</span>
            </div>
          </div>

          <div
            data-go-reveal="act4Cal"
            data-canvas-field="wedding_date"
            className={`${styles.calendarParchmentWrap} ${styles.staggerReveal} ${
              revealedBlocks.act4Cal ? styles.isRevealed : ''
            }`}
            style={{ '--stagger': '160ms' } as React.CSSProperties}
          >
            <img
              src={ASSETS.parchmentBodyClean}
              alt=""
              aria-hidden="true"
              className={styles.calendarParchmentTex}
            />

            <img
              src={ASSETS.cornerFiligreeCal}
              alt=""
              aria-hidden="true"
              className={`${styles.calCorner} ${styles.calCornerTL}`}
            />
            <img
              src={ASSETS.cornerFiligreeCal}
              alt=""
              aria-hidden="true"
              className={`${styles.calCorner} ${styles.calCornerTR}`}
            />
            <img
              src={ASSETS.cornerFiligreeCal}
              alt=""
              aria-hidden="true"
              className={`${styles.calCorner} ${styles.calCornerBL}`}
            />
            <img
              src={ASSETS.cornerFiligreeCal}
              alt=""
              aria-hidden="true"
              className={`${styles.calCorner} ${styles.calCornerBR}`}
            />

            <div className={styles.calendarInnerContent}>
              <h3 className={styles.calendarMonthTitle}>{calendarMeta.monthYearLabel}</h3>
              <p className={styles.calendarFullDateSub}>{calendarMeta.fullFormatted}</p>

              <div className={styles.calendarWeekGrid}>
                {WEEKDAY_HEADERS.map((wd) => (
                  <div key={wd} className={styles.calendarWeekday}>
                    {wd}
                  </div>
                ))}
                {calendarMeta.cells.map((day, i) => {
                  const isTarget = day === calendarMeta.targetDay;
                  return (
                    <div
                      key={i}
                      className={`${styles.calendarDayCell} ${
                        day === null ? styles.calendarDayEmpty : ''
                      } ${isTarget ? styles.calendarDayTarget : ''}`}
                    >
                      {day !== null ? (
                        isTarget ? (
                          <span className={styles.calendarDayTargetBadge}>{day}</span>
                        ) : (
                          day
                        )
                      ) : (
                        ''
                      )}
                    </div>
                  );
                })}
              </div>

              <a
                href={gcalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.calendarSaveBtn}
              >
                <img
                  src={ASSETS.calGoldBtnClean}
                  alt=""
                  aria-hidden="true"
                  className={styles.calendarSaveBtnBg}
                />
                <span className={styles.calendarSaveBtnLabel}>Simpan Tanggal</span>
              </a>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 6: ACT V — KUIL PERJAMUAN & RANGKAIAN ACARA (DEDICATED)
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.symposium = el;
          }}
          className={styles.act5SymposiumSection}
        >
          <div className={styles.act5SkyTextureMask} aria-hidden="true">
            <div className={styles.parallaxFill} data-go-parallax="0.1">
              <img src={ASSETS.templeSkyTexture} alt="" />
            </div>
          </div>

          <header
            data-go-reveal="act5Head"
            className={`${styles.act5HeaderStack} ${
              revealedBlocks.act5Head ? styles.isRevealed : ''
            }`}
          >
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Act V • The Grand Symposium
            </p>
            <h2
              className={`${styles.sectionHeading} ${styles.staggerReveal}`}
              style={{ '--stagger': '160ms' } as React.CSSProperties}
            >
              Kuil Perjamuan &amp; Rangkaian Acara
            </h2>
          </header>

          <div
            ref={parthenonRef}
            className={`${styles.parthenonStage} ${
              parthenonSlammed ? styles.parthenonSlammed : ''
            }`}
          >
            <img
              src={ASSETS.parthenonTemple}
              alt=""
              aria-hidden="true"
              className={styles.parthenonMainImg}
            />

            <div className={styles.skySlamPillarLeft} aria-hidden="true">
              <div className={styles.skySlamPillarMaskInner}>
                <img src={ASSETS.skySlamPillar} alt="" />
              </div>
            </div>

            <div className={styles.skySlamPillarRight} aria-hidden="true">
              <div className={styles.skySlamPillarMaskInner}>
                <img src={ASSETS.skySlamPillar} alt="" />
              </div>
            </div>

            <div className={styles.pillarImpactDust} aria-hidden="true" />
          </div>

          <div
            data-go-reveal="act5Venue"
            className={`${styles.venueInfoStack} ${
              revealedBlocks.act5Venue ? styles.isRevealed : ''
            }`}
          >
            <p
              className={`${styles.venueSubEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Tempat Pelaksanaan
            </p>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '140ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="venue_name"
                value={rawVal('venue_name')}
                fallback="The Grand Parthenon Ballroom, Hotel Mulia Senayan"
                fontFamily={displayFontFor('venue_name')}
                tag="h3"
                maxLength={75}
                className={styles.venueMainName}
                bridge={editorBridge}
              />
            </div>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '260ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="venue_address"
                value={rawVal('venue_address')}
                fallback="Jl. Asia Afrika, Gelora, Kecamatan Tanah Abang, Jakarta Pusat"
                fontFamily={bodyFontFor('venue_address')}
                tag="p"
                multiline
                maxLength={190}
                className={styles.venueAddressText}
                bridge={editorBridge}
              />
            </div>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-canvas-field="venue_maps_url"
              className={`${styles.tornMapsBtn} ${styles.staggerReveal}`}
              style={{ '--stagger': '380ms' } as React.CSSProperties}
            >
              <img
                src={ASSETS.tornMapsBtnClean}
                alt=""
                aria-hidden="true"
                className={styles.tornMapsBtnBg}
              />
              <span className={styles.tornMapsBtnText}>Arahkan Ke Lokasi</span>
            </a>
          </div>

          {/* RANGKAIAN ACARA — PARCHMENT TIMELINE SLAB */}
          <div
            data-go-reveal="act5Timeline"
            className={`${styles.timelineSlabCard} ${styles.staggerReveal} ${
              revealedBlocks.act5Timeline ? styles.isRevealed : ''
            }`}
            style={{ '--stagger': '120ms' } as React.CSSProperties}
          >
            <img
              src={ASSETS.parchmentBodyClean}
              alt=""
              aria-hidden="true"
              className={styles.timelineSlabBg}
            />

            <img
              src={ASSETS.acanthusCrestClean}
              alt=""
              aria-hidden="true"
              className={styles.timelineTopCrest}
            />

            <div
              className={`${styles.timelineDoveTopLeft} ${styles.doveGlideLeft}`}
              aria-hidden="true"
            >
              <img src={ASSETS.doveWithRoseClean} alt="" />
            </div>

            <div className={styles.timelineCherubRight} aria-hidden="true">
              <img src={ASSETS.cherubClean} alt="" />
            </div>

            <div ref={timelineTrackRef} className={styles.timelineTrackArea}>
              <div className={styles.timelineSpineRail} aria-hidden="true">
                <div className={styles.timelineSpineFill} />
                <div className={styles.timelineShieldFollower}>
                  <img src={ASSETS.greekShield} alt="" />
                </div>
              </div>

              <div className={styles.timelineRowsList}>
                {timelineEvents.map((ev, idx) => (
                  <div key={ev.titleField} className={styles.timelineRow}>
                    <div className={styles.timelineTimeCol}>
                      <CanvasEditableText
                        fieldId={ev.timeField}
                        value={rawVal(ev.timeField)}
                        fallback={ev.timeFallback}
                        fontFamily={displayFontFor(ev.timeField)}
                        tag="p"
                        maxLength={40}
                        className={styles.timelineTimeText}
                        bridge={editorBridge}
                      />
                    </div>

                    <div className={styles.timelineNodeCol} aria-hidden="true">
                      <span
                        className={`${styles.timelineDiamond} ${
                          reachedMilestones >= idx + 1 ? styles.timelineDiamondReached : ''
                        }`}
                      />
                    </div>

                    <div className={styles.timelineDetailCol}>
                      <CanvasEditableText
                        fieldId={ev.titleField}
                        value={rawVal(ev.titleField)}
                        fallback={ev.titleFallback}
                        fontFamily={displayFontFor(ev.titleField)}
                        tag="h3"
                        maxLength={55}
                        className={styles.timelineEventTitle}
                        bridge={editorBridge}
                      />
                      <CanvasEditableText
                        fieldId={ev.descField}
                        value={rawVal(ev.descField)}
                        fallback={ev.descFallback}
                        fontFamily={bodyFontFor(ev.descField)}
                        tag="p"
                        multiline
                        maxLength={160}
                        className={styles.timelineEventDesc}
                        bridge={editorBridge}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            SECTION 7: DEDICATED DRESS CODE SECTION (SEPARATED IN DOM!)
            =================================================================== */}
        <section
          data-go-reveal="dresscode"
          className={`${styles.dresscodeSection} ${
            revealedBlocks.dresscode ? styles.isRevealed : ''
          }`}
        >
          <div className={styles.sectionFlankPillarLeft} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.noblePillar} alt="" />
          </div>
          <div className={styles.sectionFlankPillarRight} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.noblePillar} alt="" />
          </div>

          <div className={styles.dressRibbonRight} data-go-parallax="0.09" aria-hidden="true">
            <img src={ASSETS.silkRibbonFloat} alt="" />
          </div>
          <div className={styles.dressRibbonLeft} data-go-parallax="-0.08" aria-hidden="true">
            <img src={ASSETS.silkRibbonFloat} alt="" />
          </div>

          <header className={styles.dresscodeHeader}>
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Attire Harmony
            </p>
            <h2
              className={`${styles.sectionHeading} ${styles.staggerReveal}`}
              style={{ '--stagger': '140ms' } as React.CSSProperties}
            >
              Dress Code
            </h2>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '260ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="dresscode_note"
                value={rawVal('dresscode_note')}
                fallback="Kami mengundang Bapak/Ibu/Saudara/i untuk mengenakan busana bernuansa klasik nan anggun sesuai palet warna berikut:"
                fontFamily={bodyFontFor('dresscode_note')}
                tag="p"
                multiline
                maxLength={210}
                className={styles.bodyLead}
                bridge={editorBridge}
              />
            </div>
          </header>

          <div
            className={`${styles.dressMedallionTriangle} ${styles.staggerReveal}`}
            style={{ '--stagger': '380ms' } as React.CSSProperties}
            role="group"
            aria-label="Palet Warna Dress Code"
          >
            <div className={styles.dressMedallionTopRow}>
              {dresscodeMedallions.slice(0, 2).map((sw, idx) => (
                <button
                  key={sw.id}
                  type="button"
                  data-canvas-field={sw.fieldId}
                  onClick={() => {
                    setSelectedSwatchIdx(idx);
                    if (editorBridge) {
                      editorBridge.onSelectField(sw.fieldId);
                    }
                  }}
                  className={`${styles.dressMedallionBtn} ${
                    selectedSwatchIdx === idx ? styles.dressMedallionBtnActive : ''
                  }`}
                  aria-label={sw.label}
                  title={sw.label}
                >
                  <span
                    className={styles.dressColorCore}
                    style={{ backgroundColor: sw.hex }}
                  >
                    <span
                      className={styles.dressColorShine}
                      style={{ '--shine-delay': `${idx * 1.1}s` } as React.CSSProperties}
                    />
                  </span>
                  <img
                    src={ASSETS.dressMedallionRing}
                    alt=""
                    aria-hidden="true"
                    className={styles.dressGoldFrameRing}
                  />
                </button>
              ))}
            </div>

            {dresscodeMedallions[2] && (
              <button
                type="button"
                data-canvas-field={dresscodeMedallions[2].fieldId}
                onClick={() => {
                  setSelectedSwatchIdx(2);
                  if (editorBridge) {
                    editorBridge.onSelectField(dresscodeMedallions[2].fieldId);
                  }
                }}
                className={`${styles.dressMedallionBtn} ${
                  selectedSwatchIdx === 2 ? styles.dressMedallionBtnActive : ''
                }`}
                aria-label={dresscodeMedallions[2].label}
                title={dresscodeMedallions[2].label}
              >
                <span
                  className={styles.dressColorCore}
                  style={{ backgroundColor: dresscodeMedallions[2].hex }}
                >
                  <span
                    className={styles.dressColorShine}
                    style={{ '--shine-delay': '2.2s' } as React.CSSProperties}
                  />
                </span>
                <img
                  src={ASSETS.dressMedallionRing}
                  alt=""
                  aria-hidden="true"
                  className={styles.dressGoldFrameRing}
                />
              </button>
            )}
          </div>

          <div
            className={styles.staggerReveal}
            style={{ '--stagger': '480ms' } as React.CSSProperties}
          >
            <CanvasEditableText
              fieldId="dresscode_colors_label"
              value={rawVal('dresscode_colors_label')}
              fallback="Terracotta Rose • Blush Silk • Champagne Gold"
              fontFamily={bodyFontFor('dresscode_colors_label')}
              tag="p"
              maxLength={95}
              className={styles.dressPaletteCaption}
              bridge={editorBridge}
            />
          </div>

          <img
            src={ASSETS.floralGarlandClean}
            alt=""
            aria-hidden="true"
            className={styles.floralGarlandDivider}
          />
        </section>

        {/* ===================================================================
            SECTION 8: DEDICATED WEDDING GALLERY SECTION (SEPARATED IN DOM!)
            =================================================================== */}
        <section
          data-go-reveal="gallery"
          className={`${styles.gallerySectionWrap} ${
            revealedBlocks.gallery ? styles.isRevealed : ''
          }`}
        >
          <header className={styles.galleryHeaderBlock}>
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              Hall of Muses
            </p>
            <h2
              className={`${styles.sectionHeading} ${styles.staggerReveal}`}
              style={{ '--stagger': '140ms' } as React.CSSProperties}
            >
              Wedding Gallery
            </h2>
            <p
              className={`${styles.gallerySubHint} ${styles.staggerReveal}`}
              style={{ '--stagger': '260ms' } as React.CSSProperties}
            >
              Geser ke kiri atau ke kanan untuk menelusuri potret kami
            </p>
          </header>

          <div
            ref={galleryScrollerRef}
            onScroll={handleGalleryScroll}
            onMouseDown={handleGalleryPointerDown}
            onMouseMove={handleGalleryPointerMove}
            onMouseUp={handleGalleryPointerUp}
            onMouseLeave={handleGalleryPointerUp}
            className={`${styles.gallerySnapScroller} ${styles.staggerReveal} ${
              isGalleryDragging ? styles.gallerySnapScrollerDragging : ''
            }`}
            style={{ '--stagger': '360ms' } as React.CSSProperties}
          >
            {galleryItems.map((item, idx) => {
              const poseClass =
                idx === activeGalleryIdx
                  ? styles.galleryCardCenter
                  : idx < activeGalleryIdx
                    ? styles.galleryCardLeftPeek
                    : styles.galleryCardRightPeek;

              return (
                <div
                  key={item.fieldId}
                  className={`${styles.galleryCardItem} ${poseClass}`}
                >
                  <CanvasEditablePhoto
                    fieldId={item.fieldId}
                    className={styles.galleryCardPhotoHole}
                    bridge={editorBridge}
                    onNormalClick={() => {
                      if (dragStateRef.current.moved) return;
                      if (idx !== activeGalleryIdx) {
                        scrollToGalleryCard(idx);
                      } else {
                        setLightboxIdx(idx);
                      }
                    }}
                  >
                    <img
                      src={str(item.fieldId, item.fallback)}
                      alt={`Potret Galeri ${idx + 1}`}
                      className={styles.galleryCardPhotoImg}
                      draggable={false}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src={ASSETS.galleryFrameClean}
                    alt=""
                    aria-hidden="true"
                    className={styles.galleryCardFrameImg}
                  />
                </div>
              );
            })}
          </div>

          <div className={styles.galleryBottomDecorRow} aria-hidden="true">
            <div className={styles.galleryRingBoxLeft}>
              <img src={ASSETS.ringBoxClean} alt="" />
            </div>
            <div className={styles.galleryFloralSwagCenter}>
              <img src={ASSETS.floralSwagClean} alt="" />
            </div>
            <div className={styles.galleryHeartLocketRight}>
              <img src={ASSETS.heartLocketClean} alt="" />
            </div>
          </div>

          <div className={styles.galleryNavFooter}>
            <button
              type="button"
              onClick={() => scrollToGalleryCard(activeGalleryIdx - 1)}
              className={styles.galleryArrowBtn}
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft size={17} />
            </button>
            <div className={styles.galleryDotsRow} role="tablist" aria-label="Pilih foto galeri">
              {galleryItems.map((g, idx) => (
                <button
                  key={g.fieldId}
                  type="button"
                  role="tab"
                  aria-selected={activeGalleryIdx === idx}
                  aria-label={`Foto ${idx + 1}`}
                  onClick={() => scrollToGalleryCard(idx)}
                  className={`${styles.galleryDotBtn} ${
                    activeGalleryIdx === idx ? styles.galleryDotBtnActive : ''
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => scrollToGalleryCard(activeGalleryIdx + 1)}
              className={styles.galleryArrowBtn}
              aria-label="Foto berikutnya"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </section>

        {/* ===================================================================
            SECTION 9: ACT VI — DEDICATED ROYAL TREASURY SECTION (SEPARATED!)
            =================================================================== */}
        <section
          ref={(el) => {
            sectionRefs.current.treasury = el;
          }}
          data-go-reveal="act6Treasury"
          className={`${styles.treasurySection} ${
            revealedBlocks.act6Treasury ? styles.isRevealed : ''
          }`}
        >
          <div className={styles.treasuryTempleRuinsMask} aria-hidden="true">
            <div className={styles.parallaxFill} data-go-parallax="0.1">
              <img src={ASSETS.templeRuinsBg} alt="" />
            </div>
          </div>

          <div className={styles.sectionFlankPillarLeft} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>
          <div className={styles.sectionFlankPillarRight} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.olympusPillar} alt="" />
          </div>

          <div
            className={`${styles.treasureChestBox} ${styles.staggerReveal}`}
            style={{ '--stagger': '0ms' } as React.CSSProperties}
            aria-hidden="true"
          >
            <img src={ASSETS.treasureChestClean} alt="" />
          </div>

          <header className={styles.treasuryHeaderStack}>
            <p
              className={`${styles.actEyebrow} ${styles.staggerReveal}`}
              style={{ '--stagger': '120ms' } as React.CSSProperties}
            >
              Act VI • The Royal Treasury
            </p>
            <h2
              className={`${styles.sectionHeading} ${styles.staggerReveal}`}
              style={{ '--stagger': '240ms' } as React.CSSProperties}
            >
              Peti Persembahan Kasih
            </h2>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '340ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="gift_intro"
                value={rawVal('gift_intro')}
                fallback="Kehadiran dan doa restu Anda adalah karunia terbesar bagi pelayaran baru kami. Namun apabila ingin mengirimkan tanda kasih, dapat melalui lempeng emas digital berikut:"
                fontFamily={bodyFontFor('gift_intro')}
                tag="p"
                multiline
                maxLength={210}
                className={styles.bodyLead}
                bridge={editorBridge}
              />
            </div>
          </header>

          <div
            className={`${styles.ingotCardsList} ${styles.staggerReveal}`}
            style={{ '--stagger': '460ms' } as React.CSSProperties}
          >
            <div className={styles.goldIngotCard}>
              <img
                src={ASSETS.goldIngotHoriz}
                alt=""
                aria-hidden="true"
                className={styles.goldIngotBgImg}
              />
              <img
                src={ASSETS.ingotCornerFiligree}
                alt=""
                aria-hidden="true"
                className={`${styles.ingotCorner} ${styles.ingotCornerTL}`}
              />
              <img
                src={ASSETS.ingotCornerFiligree}
                alt=""
                aria-hidden="true"
                className={`${styles.ingotCorner} ${styles.ingotCornerTR}`}
              />
              <img
                src={ASSETS.ingotCornerFiligree}
                alt=""
                aria-hidden="true"
                className={`${styles.ingotCorner} ${styles.ingotCornerBL}`}
              />
              <img
                src={ASSETS.ingotCornerFiligree}
                alt=""
                aria-hidden="true"
                className={`${styles.ingotCorner} ${styles.ingotCornerBR}`}
              />

              <CanvasEditableText
                fieldId="bank_name"
                value={rawVal('bank_name')}
                fallback="Bank Central Asia (BCA)"
                fontFamily={displayFontFor('bank_name')}
                tag="p"
                maxLength={45}
                className={styles.ingotBankName}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="bank_account_number"
                value={rawVal('bank_account_number')}
                fallback="8240 9182 77"
                fontFamily={displayFontFor('bank_account_number')}
                tag="p"
                maxLength={45}
                className={styles.ingotAccountNum}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="bank_account_holder"
                value={rawVal('bank_account_holder')}
                fallback="a.n. Aurelia Larasati / Damian Prakoso"
                fontFamily={bodyFontFor('bank_account_holder')}
                tag="p"
                maxLength={70}
                className={styles.ingotAccountHolder}
                bridge={editorBridge}
              />

              <button
                type="button"
                onClick={() =>
                  handleCopyAccount(1, str('bank_account_number', '8240 9182 77'))
                }
                className={styles.ingotCopyBtn}
              >
                <img
                  src={ASSETS.ingotCopyBtnClean}
                  alt=""
                  aria-hidden="true"
                  className={styles.ingotCopyBtnBg}
                />
                <span className={styles.ingotCopyBtnLabel}>
                  {copiedIngot === 1 ? (
                    <>
                      <Check size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                      Tersalin
                    </>
                  ) : (
                    <>
                      <Copy size={11} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                      Salin no rek
                    </>
                  )}
                </span>
              </button>
            </div>

            {hasSecondIngot && (
              <div className={styles.goldIngotCard}>
                <img
                  src={ASSETS.goldIngotHoriz}
                  alt=""
                  aria-hidden="true"
                  className={styles.goldIngotBgImg}
                />
                <img
                  src={ASSETS.ingotCornerFiligree}
                  alt=""
                  aria-hidden="true"
                  className={`${styles.ingotCorner} ${styles.ingotCornerTL}`}
                />
                <img
                  src={ASSETS.ingotCornerFiligree}
                  alt=""
                  aria-hidden="true"
                  className={`${styles.ingotCorner} ${styles.ingotCornerTR}`}
                />
                <img
                  src={ASSETS.ingotCornerFiligree}
                  alt=""
                  aria-hidden="true"
                  className={`${styles.ingotCorner} ${styles.ingotCornerBL}`}
                />
                <img
                  src={ASSETS.ingotCornerFiligree}
                  alt=""
                  aria-hidden="true"
                  className={`${styles.ingotCorner} ${styles.ingotCornerBR}`}
                />

                <CanvasEditableText
                  fieldId="bank_2_name"
                  value={rawVal('bank_2_name')}
                  fallback="Bank Mandiri"
                  fontFamily={displayFontFor('bank_2_name')}
                  tag="p"
                  maxLength={45}
                  className={styles.ingotBankName}
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="bank_2_account_number"
                  value={rawVal('bank_2_account_number')}
                  fallback="1370 0192 8834"
                  fontFamily={displayFontFor('bank_2_account_number')}
                  tag="p"
                  maxLength={45}
                  className={styles.ingotAccountNum}
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="bank_2_account_holder"
                  value={rawVal('bank_2_account_holder')}
                  fallback="a.n. Damian Prakoso"
                  fontFamily={bodyFontFor('bank_2_account_holder')}
                  tag="p"
                  maxLength={70}
                  className={styles.ingotAccountHolder}
                  bridge={editorBridge}
                />

                <button
                  type="button"
                  onClick={() =>
                    handleCopyAccount(2, str('bank_2_account_number', '1370 0192 8834'))
                  }
                  className={styles.ingotCopyBtn}
                >
                  <img
                    src={ASSETS.ingotCopyBtnClean}
                    alt=""
                    aria-hidden="true"
                    className={styles.ingotCopyBtnBg}
                  />
                  <span className={styles.ingotCopyBtnLabel}>
                    {copiedIngot === 2 ? 'Tersalin' : 'Salin no rek'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* ===================================================================
            SECTION 10: DEDICATED RSVP & GULUNGAN DOA TAMU SECTION (SEPARATED!)
            =================================================================== */}
        <section
          data-go-reveal="rsvpSec"
          className={`${styles.rsvpSection} ${
            revealedBlocks.rsvpSec ? styles.isRevealed : ''
          }`}
        >
          <div
            className={`${styles.rsvpTabletStage} ${styles.staggerReveal}`}
            style={{ '--stagger': '80ms' } as React.CSSProperties}
          >
            <div className={styles.rsvpShoulderUrnLeft} aria-hidden="true">
              <img src={ASSETS.floralUrnTilted} alt="" />
            </div>
            <div className={styles.rsvpShoulderUrnRight} aria-hidden="true">
              <img src={ASSETS.floralUrnTilted} alt="" />
            </div>

            <div
              className={`${styles.ambientButterfly} ${styles.butterflyPathA}`}
              style={{
                right: 'calc(5 * var(--u))',
                top: 'calc(5 * var(--u))',
                width: 'calc(8 * var(--u))',
              }}
              aria-hidden="true"
            >
              <img src={ASSETS.butterfly1} alt="" />
            </div>

            <img
              src={ASSETS.rsvpBotanicalFrame}
              alt=""
              aria-hidden="true"
              className={styles.rsvpBotanicalFrameBg}
            />

            <div className={styles.rsvpInnerLedger}>
              <p className={styles.actEyebrow}>RSVP</p>
              <h2 className={styles.rsvpTitleHeading}>Kehadiran &amp; Doa</h2>
              <img
                src={ASSETS.floralGarlandClean}
                alt=""
                aria-hidden="true"
                className={styles.rsvpSmallGarland}
              />

              <form onSubmit={handleSubmitRsvp} className={styles.rsvpForm}>
                <div className={styles.rsvpFieldGroup}>
                  <label htmlFor="go-rsvp-name" className={styles.rsvpFieldLabel}>
                    Nama Tamu / Keluarga
                  </label>
                  <input
                    id="go-rsvp-name"
                    type="text"
                    required
                    maxLength={80}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Tuliskan nama lengkap Anda..."
                    className={styles.rsvpVellumInput}
                  />
                </div>

                <div className={styles.rsvpFieldGroup}>
                  <span className={styles.rsvpFieldLabel}>Konfirmasi Kehadiran</span>
                  <div
                    className={styles.rsvpAttendanceGrid}
                    role="radiogroup"
                    aria-label="Konfirmasi Kehadiran"
                  >
                    {(
                      [
                        { val: 'hadir', label: 'Hadir' },
                        { val: 'ragu', label: 'Masih Ragu' },
                        { val: 'tidak_hadir', label: 'Berhalangan' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        role="radio"
                        aria-checked={rsvpAttendance === opt.val}
                        onClick={() => setRsvpAttendance(opt.val)}
                        className={`${styles.rsvpAttendPill} ${
                          rsvpAttendance === opt.val ? styles.rsvpAttendPillActive : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {rsvpAttendance === 'hadir' && (
                  <div className={styles.rsvpFieldGroup}>
                    <span className={styles.rsvpFieldLabel}>Jumlah Kehadiran</span>
                    <div className={styles.rsvpPaxRow}>
                      <button
                        type="button"
                        disabled={rsvpPax <= 1}
                        onClick={() => setRsvpPax((p) => Math.max(1, p - 1))}
                        className={styles.rsvpPaxBtn}
                        aria-label="Kurangi jumlah tamu"
                      >
                        −
                      </button>
                      <span className={styles.rsvpPaxValue}>{rsvpPax} Orang</span>
                      <button
                        type="button"
                        disabled={rsvpPax >= 6}
                        onClick={() => setRsvpPax((p) => Math.min(6, p + 1))}
                        className={styles.rsvpPaxBtn}
                        aria-label="Tambah jumlah tamu"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                <div className={styles.rsvpFieldGroup}>
                  <label htmlFor="go-rsvp-wish" className={styles.rsvpFieldLabel}>
                    Untaian Doa &amp; Ucapan
                  </label>
                  <textarea
                    id="go-rsvp-wish"
                    maxLength={360}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Tuliskan doa restu terbaik untuk kedua mempelai..."
                    className={styles.rsvpVellumTextarea}
                  />
                </div>

                <button
                  type="submit"
                  disabled={rsvpSubmitting || !rsvpName.trim()}
                  className={styles.rsvpSubmitBtn}
                >
                  {rsvpSubmitting ? 'Menyematkan Doa...' : 'Kirim Konfirmasi & Doa'}
                </button>

                {rsvpSealedSuccess && (
                  <div className={styles.rsvpSuccessBanner}>
                    Terima kasih, doa dan konfirmasi kehadiran Anda telah tersemat.
                  </div>
                )}
              </form>

              {/* Full-Span Horizontal Papyrus Scroll ("Gulungan Doa Tamu") */}
              <div className={styles.wishScrollBlock}>
                <p className={styles.wishScrollTitle}>Gulungan Doa Tamu</p>

                <div className={styles.papyrusScrollContainer}>
                  <img
                    src={ASSETS.papyrusHorizClean}
                    alt=""
                    aria-hidden="true"
                    className={styles.papyrusScrollBgImg}
                  />
                  <img
                    src={ASSETS.scrollRodClean}
                    alt=""
                    aria-hidden="true"
                    className={styles.papyrusRollerLeft}
                  />
                  <img
                    src={ASSETS.scrollRodClean}
                    alt=""
                    aria-hidden="true"
                    className={styles.papyrusRollerRight}
                  />

                  {activeWish && (
                    <div key={activeWish.id} className={styles.papyrusWishCard}>
                      <div className={styles.papyrusWishMeta}>
                        <span className={styles.papyrusWishAuthor}>
                          {activeWish.guestName}
                        </span>
                        <span className={styles.papyrusWishBadge}>
                          {activeWish.attendance === 'hadir'
                            ? 'Hadir'
                            : activeWish.attendance === 'ragu'
                              ? 'Ragu'
                              : 'Doa Restu'}
                        </span>
                      </div>
                      <p className={styles.papyrusWishText}>
                        &ldquo;{activeWish.message}&rdquo;
                      </p>
                    </div>
                  )}
                </div>

                {wishes.length > 1 && (
                  <div className={styles.papyrusNavRow}>
                    <button
                      type="button"
                      onClick={() =>
                        setWishIdx((i) => (i - 1 + wishes.length) % wishes.length)
                      }
                      className={styles.papyrusMiniNavBtn}
                      aria-label="Ucapan sebelumnya"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span className={styles.papyrusCountText}>
                      {wishIdx + 1} / {wishes.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setWishIdx((i) => (i + 1) % wishes.length)}
                      className={styles.papyrusMiniNavBtn}
                      aria-label="Ucapan berikutnya"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={styles.sealedScrollBelow} aria-hidden="true">
            <img src={ASSETS.sealedRedScroll} alt="" />
          </div>
        </section>

        {/* ===================================================================
            FOOTER: DEDICATED TOP-LEVEL CLOSING BLESSING STAGE (SEPARATED!)
            =================================================================== */}
        <footer
          data-go-reveal="closing"
          className={`${styles.closingBlessingStage} ${
            revealedBlocks.closing ? styles.isRevealed : ''
          }`}
        >
          <div className={styles.closingStatueLeft} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.statueLeft} alt="" />
          </div>
          <div className={styles.closingStatueRight} data-go-parallax="0.06" aria-hidden="true">
            <img src={ASSETS.statueRight} alt="" />
          </div>

          <div className={styles.closingTextStack}>
            <div
              className={styles.staggerReveal}
              style={{ '--stagger': '0ms' } as React.CSSProperties}
            >
              <CanvasEditableText
                fieldId="closing_message"
                value={rawVal('closing_message')}
                fallback="Merupakan suatu kehormatan dan kebahagiaan yang tiada tara apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi perjalanan abadi kami."
                fontFamily={bodyFontFor('closing_message')}
                tag="p"
                multiline
                maxLength={260}
                className={styles.bodyLead}
                bridge={editorBridge}
              />
            </div>

            <p
              className={`${styles.closingSignoffKicker} ${styles.staggerReveal}`}
              style={{ '--stagger': '160ms' } as React.CSSProperties}
            >
              Kami yang berbahagia
            </p>
            <p
              className={`${styles.closingCoupleSignature} ${styles.staggerReveal}`}
              style={{ '--stagger': '300ms' } as React.CSSProperties}
            >
              {brideNickname} &amp; {groomNickname}
            </p>
          </div>
        </footer>
      </main>

      {/* =====================================================================
          GALLERY LIGHTBOX MODAL
          ===================================================================== */}
      {lightboxIdx !== null && (
        <div
          className={styles.lightboxOverlay}
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Foto Galeri"
        >
          <div
            className={styles.lightboxInner}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolvedGalleryUrls[lightboxIdx]}
              alt={`Potret ${lightboxIdx + 1}`}
              className={styles.lightboxImg}
            />
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className={styles.lightboxCloseBtn}
              aria-label="Tutup pratinjau"
            >
              <X size={18} />
            </button>
            <button
              type="button"
              onClick={() =>
                setLightboxIdx(
                  (i) => ((i ?? 0) - 1 + resolvedGalleryUrls.length) % resolvedGalleryUrls.length
                )
              }
              className={styles.lightboxPrevBtn}
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((i) => ((i ?? 0) + 1) % resolvedGalleryUrls.length)
              }
              className={styles.lightboxNextBtn}
              aria-label="Foto berikutnya"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
