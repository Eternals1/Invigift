'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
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
  mountGoldenOdysseyCanvas,
  type OdysseyCanvasController,
} from '@/lib/goldenOdysseyCanvas';
import {
  CelestialAstrolabeDial,
  GoldenLaurelCrest,
  GreekMeanderDivider,
  InteractiveAegeanVoyageMap,
  NobleAttireSilhouettes,
  SymposiumEventMedallion,
} from './golden-odyssey/OdysseyGraphics';
import styles from './GoldenOdyssey.module.css';

export type OdysseySectionId =
  | 'gate'
  | 'sanctuary'
  | 'houses'
  | 'voyage'
  | 'astrolabe'
  | 'symposium'
  | 'treasury';

const SECTION_IDS: OdysseySectionId[] = [
  'gate',
  'sanctuary',
  'houses',
  'voyage',
  'astrolabe',
  'symposium',
  'treasury',
];

const ASSET_BASE = '/templates/golden-odyssey/assets';
const DEFAULT_ORCHESTRAL_TRACK = 'yt:jYEp86vn9EM';
const DEFAULT_ORCHESTRAL_START_SEC = 38;

const OLYMPIAN_SWATCHES = [
  { id: 'ivory', hex: '#EDE3CE', label: 'Pentelic Ivory Marble' },
  { id: 'gold', hex: '#D4A54B', label: '24K Champagne Gold' },
  { id: 'olive', hex: '#63704D', label: 'Sacred Olive Laurel' },
  { id: 'aegean', hex: '#1B3B5C', label: 'Aegean Royal Sapphire' },
  { id: 'bronze', hex: '#8F5F34', label: 'Corinthian Bronze' },
  { id: 'obsidian', hex: '#1E2430', label: 'Nocturnal Obsidian' },
];

const SAMPLE_PHOTOS = {
  hero: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=960&q=84',
  bride: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=82',
  groom: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=82',
  story1: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=860&q=82',
  story2: 'https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?auto=format&fit=crop&w=860&q=82',
  story3: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=860&q=82',
  calendar: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=700&q=80',
  gal1: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=860&q=82',
  gal2: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=860&q=82',
  gal3: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=860&q=82',
  gal4: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=860&q=82',
  gal5: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=860&q=82',
  gal6: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=860&q=82',
};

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

const WEEKDAY_LABELS = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];

function parseWeddingDate(raw: string): Date {
  if (raw && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const [y, m, d] = raw.slice(0, 10).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1, 9, 0, 0);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 60);
  fallback.setHours(9, 0, 0, 0);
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

  const fontFor = useCallback(
    (fieldId: string) => {
      const override = fieldFonts?.[fieldId]?.trim();
      if (override) return `"${override}", "Cinzel", Georgia, serif`;
      if (site.font && site.font !== 'Cormorant Garamond') {
        return `"${site.font}", "Cinzel", Georgia, serif`;
      }
      return '"Cinzel", "Cormorant Garamond", Georgia, serif';
    },
    [fieldFonts, site.font]
  );

  const bodyFontFor = useCallback(
    (fieldId: string) =>
      resolveFieldFont(
        fieldId,
        fieldFonts,
        site.font || 'Cormorant Garamond',
        '"Cormorant Garamond", Georgia, serif'
      ),
    [fieldFonts, site.font]
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCtrlRef = useRef<OdysseyCanvasController | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<MidnightLanternAudioEngine | null>(null);
  const sectionRefs = useRef<Record<OdysseySectionId, HTMLElement | null>>({
    gate: null,
    sanctuary: null,
    houses: null,
    voyage: null,
    astrolabe: null,
    symposium: null,
    treasury: null,
  });
  const lastJumpedPageRef = useRef<string>('');

  const [gateOpened, setGateOpened] = useState(Boolean(editorBridge));
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [guestFromUrl, setGuestFromUrl] = useState('');
  const [activePort, setActivePort] = useState(0);
  const [selectedSwatchIdx, setSelectedSwatchIdx] = useState(1);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [copiedIngot, setCopiedIngot] = useState<number | null>(null);

  // RSVP States
  const [wishes, setWishes] = useState<SiteRsvp[]>([]);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpAttendance, setRsvpAttendance] = useState<RsvpAttendanceStatus>('hadir');
  const [rsvpPax, setRsvpPax] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSealedSuccess, setRsvpSealedSuccess] = useState(false);

  const weddingDate = useMemo(
    () => parseWeddingDate(rawVal('wedding_date')),
    [rawVal]
  );

  const [countdown, setCountdown] = useState({ days: 60, hours: 0, mins: 0, secs: 0 });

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
    const id = 'golden-odyssey-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700;800&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&display=swap';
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
    if (!canvasRef.current) return;
    const ctrl = mountGoldenOdysseyCanvas(canvasRef.current);
    canvasCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      canvasCtrlRef.current = null;
    };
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
  }, [effectiveSongUrl]);

  useEffect(() => {
    if (!audioEngineRef.current) return;
    audioEngineRef.current.syncStartTime(effectiveSongUrl, effectiveSongStartSec);
  }, [effectiveSongUrl, effectiveSongStartSec]);

  useEffect(() => {
    if (typeof editorBridge?.activeSlideIndex === 'number') {
      const clamped = Math.max(0, Math.min(2, editorBridge.activeSlideIndex));
      setActivePort(clamped);
    }
  }, [editorBridge?.activeSlideIndex]);

  useEffect(() => {
    if (!editorBridge?.activePageId) return;
    const targetId = editorBridge.activePageId as OdysseySectionId;
    if (lastJumpedPageRef.current === targetId) return;
    lastJumpedPageRef.current = targetId;

    const targetEl = sectionRefs.current[targetId];
    if (!targetEl) return;
    const scrollParent = findScrollParent(rootRef.current);
    if (scrollParent === window) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const parentEl = scrollParent as HTMLElement;
      const top =
        targetEl.getBoundingClientRect().top -
        parentEl.getBoundingClientRect().top +
        parentEl.scrollTop;
      parentEl.scrollTo({ top: Math.max(0, top - 12), behavior: 'smooth' });
    }
  }, [editorBridge?.activePageId]);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    const scrollTarget = findScrollParent(rootEl);
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const isWin = scrollTarget === window;
      const viewTop = isWin ? 0 : (scrollTarget as HTMLElement).getBoundingClientRect().top;
      const viewH = isWin
        ? window.innerHeight || 800
        : (scrollTarget as HTMLElement).clientHeight || 800;

      const rect = rootEl.getBoundingClientRect();
      const totalScrollable = Math.max(1, rect.height - viewH);
      const scrolled = Math.max(0, Math.min(totalScrollable, viewTop - rect.top));
      const progress = scrolled / totalScrollable;
      canvasCtrlRef.current?.setScrollProgress(progress);

      if (editorBridge) {
        let bestId: OdysseySectionId = 'gate';
        let bestDist = Infinity;
        const anchorLine = viewTop + viewH * 0.34;
        for (const id of SECTION_IDS) {
          const sec = sectionRefs.current[id];
          if (!sec) continue;
          const r = sec.getBoundingClientRect();
          const dist = Math.abs(r.top - anchorLine);
          if (dist < bestDist) {
            bestDist = dist;
            bestId = id;
          }
        }
        if (bestId !== editorBridge.activePageId) {
          lastJumpedPageRef.current = bestId;
          editorBridge.onActivePageChange(bestId);
        }
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [editorBridge]);

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const scrollParent = findScrollParent(rootEl);
    const ioRoot = scrollParent === window ? null : (scrollParent as Element);
    const targets = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-go-reveal]'));
    if (targets.length === 0) return;

    rootEl.dataset.goArmed = '1';

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            (entry.target as HTMLElement).dataset.goIn = '1';
            observer.unobserve(entry.target);
          }
        }
      },
      { root: ioRoot, threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [gateOpened]);

  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, weddingDate.getTime() - Date.now());
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [weddingDate]);

  useEffect(() => {
    let active = true;
    const defaultSeed: SiteRsvp[] = [
      {
        id: 'odyssey-seed-1',
        siteId: site.id,
        guestName: 'Keluarga Besar Hendrawan',
        attendance: 'hadir',
        guestCount: 2,
        message:
          'Selamat berlabuh dalam ikatan suci yang abadi! Semoga rumah tangga kalian selalu diberkahi kedamaian, cinta, dan kemuliaan.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'odyssey-seed-2',
        siteId: site.id,
        guestName: 'Clarissa & Jonathan',
        attendance: 'hadir',
        guestCount: 2,
        message:
          'Perjalanan panjang kalian akhirnya tiba di Ithaca yang paling indah. Bahagia selamanya untuk kalian berdua!',
        createdAt: new Date().toISOString(),
      },
    ];

    if (site.id === 'preview-mock' || site.id.startsWith('demo-')) {
      setWishes(defaultSeed);
      return;
    }

    storage.fetchSiteRsvps(site.id).then((list) => {
      if (!active) return;
      setWishes(list.length > 0 ? list : defaultSeed);
    });

    return () => {
      active = false;
    };
  }, [site.id]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((curr) => (curr === null ? null : (curr + 1) % 6));
      if (e.key === 'ArrowLeft') setLightboxIdx((curr) => (curr === null ? null : (curr + 5) % 6));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx]);

  const handleUnlockOlympusGate = () => {
    setGateOpened(true);
    canvasCtrlRef.current?.triggerGoldenBurst(0.5, 0.48);
    if (audioEngineRef.current) {
      audioEngineRef.current.unlockAndPlay(effectiveSongUrl, effectiveSongStartSec);
      setMusicPlaying(true);
    }
  };

  const handleToggleMusic = () => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    if (musicPlaying) {
      engine.pause();
      setMusicPlaying(false);
    } else {
      engine.play(effectiveSongUrl, effectiveSongStartSec);
      setMusicPlaying(true);
    }
  };

  const handleSelectVoyagePort = (idx: number) => {
    setActivePort(idx);
    canvasCtrlRef.current?.triggerGoldenBurst(0.5, 0.45);
    editorBridge?.onActiveSlideChange?.(idx);
  };

  const handleCopyAccount = async (ingotNum: number, accountNumber: string) => {
    const clean = accountNumber.replace(/\s+/g, '');
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedIngot(ingotNum);
      window.setTimeout(() => setCopiedIngot(null), 2400);
    } catch {}
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = rsvpName.trim();
    const trimmedMsg = rsvpMessage.trim();
    if (!trimmedName || !trimmedMsg || rsvpSubmitting) return;

    setRsvpSubmitting(true);
    try {
      if (site.id === 'preview-mock' || site.id.startsWith('demo-')) {
        const mockEntry: SiteRsvp = {
          id: `local-${Date.now()}`,
          siteId: site.id,
          guestName: trimmedName,
          attendance: rsvpAttendance,
          guestCount: rsvpAttendance === 'tidak_hadir' ? 0 : rsvpPax,
          message: trimmedMsg,
          createdAt: new Date().toISOString(),
        };
        setWishes((prev) => [mockEntry, ...prev]);
      } else {
        const saved = await storage.submitSiteRsvp({
          siteId: site.id,
          guestName: trimmedName,
          attendance: rsvpAttendance,
          guestCount: rsvpAttendance === 'tidak_hadir' ? 0 : rsvpPax,
          message: trimmedMsg,
        });
        if (saved) {
          setWishes((prev) => [saved, ...prev]);
        }
      }
      setRsvpMessage('');
      setRsvpSealedSuccess(true);
      canvasCtrlRef.current?.triggerGoldenBurst(0.5, 0.72);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const brideNick = str('bride_nickname', 'Aurelia');
  const groomNick = str('groom_nickname', 'Damian');
  const monogram = str(
    'couple_monogram',
    `${brideNick.charAt(0).toUpperCase()}&${groomNick.charAt(0).toUpperCase()}`
  );

  const voyagePorts = useMemo(
    () => [
      {
        portId: 'story_1_port',
        photoId: 'story_1_photo',
        titleId: 'story_1_title',
        textId: 'story_1_text',
        portFallback: 'PELABUHAN I • AWAL PELAYARAN',
        titleFallback: 'Pertemuan di Bawah Langit Senja',
        textFallback:
          'Dari sebuah percakapan hangat yang tak direncanakan, dua arah angin yang berbeda mulai berlayar menuju satu kompas yang sama.',
        photoFallback: SAMPLE_PHOTOS.story1,
      },
      {
        portId: 'story_2_port',
        photoId: 'story_2_photo',
        titleId: 'story_2_title',
        textId: 'story_2_text',
        portFallback: 'PELABUHAN II • MENGARUNGI SAMUDRA',
        titleFallback: 'Menjaga Kompas di Tengah Ombak',
        textFallback:
          'Tahun demi tahun menguji jarak dan kesabaran, namun layaknya bintang penuntun di langit Aegea, keyakinan kami tak pernah berpaling.',
        photoFallback: SAMPLE_PHOTOS.story2,
      },
      {
        portId: 'story_3_port',
        photoId: 'story_3_photo',
        titleId: 'story_3_title',
        textId: 'story_3_text',
        portFallback: 'PELABUHAN III • BERLABUH DI ITHACA',
        titleFallback: 'Sumpah Suci Menuju Keabadian',
        textFallback:
          'Di hadapan semesta dan restu keluarga, kami menambatkan jangkar terakhir untuk membangun rumah dan masa depan bersama selamanya.',
        photoFallback: SAMPLE_PHOTOS.story3,
      },
    ],
    []
  );

  const activeVoyage = voyagePorts[activePort] ?? voyagePorts[0];

  const calendarCells = useMemo(() => {
    const year = weddingDate.getFullYear();
    const month = weddingDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return {
      monthLabel: `${ID_MONTHS[month]} ${year}`,
      targetDay: weddingDate.getDate(),
      cells,
    };
  }, [weddingDate]);

  const galleryItems = useMemo(
    () => [
      { id: 'gallery_1', src: str('gallery_1', SAMPLE_PHOTOS.gal1) },
      { id: 'gallery_2', src: str('gallery_2', SAMPLE_PHOTOS.gal2) },
      { id: 'gallery_3', src: str('gallery_3', SAMPLE_PHOTOS.gal3) },
      { id: 'gallery_4', src: str('gallery_4', SAMPLE_PHOTOS.gal4) },
      { id: 'gallery_5', src: str('gallery_5', SAMPLE_PHOTOS.gal5) },
      { id: 'gallery_6', src: str('gallery_6', SAMPLE_PHOTOS.gal6) },
    ],
    [str]
  );

  const hasSecondIngot =
    Boolean(editorBridge) ||
    rawVal('bank_2_name').trim().length > 0 ||
    rawVal('bank_2_account_number').trim().length > 0;

  const activeSwatch = OLYMPIAN_SWATCHES[selectedSwatchIdx] ?? OLYMPIAN_SWATCHES[1];

  const gcalUrl = useMemo(
    () =>
      buildGoogleCalendarUrl(
        `The Wedding of ${brideNick} & ${groomNick}`,
        weddingDate,
        str('venue_name', 'The Grand Parthenon Ballroom, Hotel Mulia Senayan'),
        str('venue_address', 'Jl. Asia Afrika, Gelora, Jakarta Pusat')
      ),
    [brideNick, groomNick, weddingDate, str]
  );

  const isLockedPublic = !gateOpened && !editorBridge;

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${isLockedPublic ? styles.rootLocked : ''} ${
        editorBridge ? styles.rootInEditor : ''
      }`}
    >
      <audio ref={audioElRef} preload="auto" style={{ display: 'none' }} />
      <canvas ref={canvasRef} className={styles.ambientCanvas} aria-hidden="true" />

      {/* =====================================================================
          PROLOGUE — MOBILE-RATIO TEMPLE GATE OF OLYMPUS (WITH DESKTOP SIDE FADE)
         ===================================================================== */}
      <section
        ref={(el) => {
          sectionRefs.current.gate = el;
        }}
        className={`${styles.gateOverlay} ${
          editorBridge ? styles.gateOverlayInEditor : ''
        } ${gateOpened && !editorBridge ? styles.gateOverlayOpened : ''}`}
      >
        <div className={styles.gateMobileFrame}>
          <div className={styles.gateDoorLeft} aria-hidden="true">
            <div className={styles.gateDoorCoffer} />
          </div>
          <div className={styles.gateDoorRight} aria-hidden="true">
            <div className={styles.gateDoorCoffer} />
          </div>
          <div className={styles.gatePanoramaTint} aria-hidden="true" />

          {/* Twin 3D Sculpted Olympus Marble & 24K Gold Pillars Framing the Gate */}
          <img
            src={`${ASSET_BASE}/olympus-gold-pillar.webp`}
            alt=""
            aria-hidden="true"
            className={styles.gatePillarLeft}
          />
          <img
            src={`${ASSET_BASE}/olympus-gold-pillar.webp`}
            alt=""
            aria-hidden="true"
            className={styles.gatePillarRight}
          />

          {/* Grecian White-Gold Blossoms Anchored Directly onto the Pillar Capitals */}
          <img
            src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
            alt=""
            aria-hidden="true"
            className={styles.gateCapitalFloralLeft}
          />
          <img
            src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
            alt=""
            aria-hidden="true"
            className={styles.gateCapitalFloralRight}
          />

          <div className={styles.gateCenterColumn}>
            <img
              src={`${ASSET_BASE}/odyssey-floral-crest.webp`}
              alt=""
              aria-hidden="true"
              className={styles.gateFloralCrest}
            />

            <CanvasEditableText
              fieldId="hero_kicker"
              value={rawVal('hero_kicker')}
              fallback="THE GOLDEN ODYSSEY OF"
              fontFamily={fontFor('hero_kicker')}
              tag="p"
              maxLength={55}
              className={styles.gateKicker}
              bridge={editorBridge}
            />

            <h1 className={styles.gateCoupleNames}>
              <CanvasEditableText
                fieldId="bride_nickname"
                value={rawVal('bride_nickname')}
                fallback="Aurelia"
                fontFamily={fontFor('bride_nickname')}
                tag="span"
                maxLength={26}
                bridge={editorBridge}
              />
              <span className={styles.gateAmpersand}>&amp;</span>
              <CanvasEditableText
                fieldId="groom_nickname"
                value={rawVal('groom_nickname')}
                fallback="Damian"
                fontFamily={fontFor('groom_nickname')}
                tag="span"
                maxLength={26}
                bridge={editorBridge}
              />
            </h1>

            {/* Bespoke 3D Cast-Bronze, Sapphire Enamel & 24K Gold Greek-Meander Shield Seal */}
            <button
              type="button"
              onClick={handleUnlockOlympusGate}
              className={styles.sealMedallionBtn}
              aria-label="Buka Gerbang Olympus"
            >
              <span className={styles.sealHalo} />
              <img
                src={`${ASSET_BASE}/odyssey-gate-seal.webp`}
                alt=""
                aria-hidden="true"
                className={styles.sealShieldImg}
              />
              <span className={styles.sealMonogramText}>{monogram}</span>
            </button>

            {/* Bespoke 3D Chiseled Pentelic Marble & Gold Guest Plaque */}
            <div className={styles.guestMarblePlaque}>
              <img
                src={`${ASSET_BASE}/odyssey-marble-plaque.webp`}
                alt=""
                aria-hidden="true"
                className={styles.guestPlaqueBgImg}
              />
              <div className={styles.guestPlaqueInner}>
                <CanvasEditableText
                  fieldId="guest_greeting_label"
                  value={rawVal('guest_greeting_label')}
                  fallback="Kepada Yang Terhormat"
                  fontFamily={fontFor('guest_greeting_label')}
                  tag="p"
                  maxLength={40}
                  className={styles.guestLabel}
                  bridge={editorBridge}
                />
                {guestFromUrl && !editorBridge ? (
                  <p className={styles.guestName}>{guestFromUrl}</p>
                ) : (
                  <CanvasEditableText
                    fieldId="default_guest_name"
                    value={rawVal('default_guest_name')}
                    fallback="Tamu Kehormatan & Rekan"
                    fontFamily={bodyFontFor('default_guest_name')}
                    tag="p"
                    maxLength={60}
                    className={styles.guestName}
                    bridge={editorBridge}
                  />
                )}
              </div>
            </div>

            {/* Bespoke 3D Sculpted Gold & Marble Temple Button */}
            <button
              type="button"
              onClick={handleUnlockOlympusGate}
              className={styles.gateUnlockCta}
            >
              <img
                src={`${ASSET_BASE}/odyssey-gold-cta.webp`}
                alt=""
                aria-hidden="true"
                className={styles.gateUnlockCtaBg}
              />
              <CanvasEditableText
                fieldId="gate_cta_label"
                value={rawVal('gate_cta_label')}
                fallback="Buka Gerbang Olympus"
                fontFamily={fontFor('gate_cta_label')}
                tag="span"
                maxLength={36}
                className={styles.gateUnlockCtaText}
                bridge={editorBridge}
              />
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MOBILE-RATIO LONG-SCROLL INVITATION STAGE (SOFT LEFT-RIGHT DESKTOP FADE)
         ===================================================================== */}
      <main className={styles.sectionsFlow}>
        {/* REALM I, ACT I: THE ORACLE'S SANCTUARY (3D TEMPLE ARCH + OLYMPUS PILLARS) */}
        <section
          ref={(el) => {
            sectionRefs.current.sanctuary = el;
          }}
          className={styles.realmSection}
        >
          <div
            className={`${styles.realmBackdrop} ${styles.backdropOlympusDay}`}
            aria-hidden="true"
          />

          {/* Architectural 3D Olympus Gold Pillars Framing the Sanctuary Terrace */}
          <img
            src={`${ASSET_BASE}/olympus-gold-pillar.webp`}
            alt=""
            aria-hidden="true"
            className={styles.sanctuaryPillarLeft}
          />
          <img
            src={`${ASSET_BASE}/olympus-gold-pillar.webp`}
            alt=""
            aria-hidden="true"
            className={styles.sanctuaryPillarRight}
          />

          <div className={`${styles.container} ${styles.sanctuaryStage}`}>
            <p className={styles.actEyebrow} data-go-reveal>
              ACT I • MOUNT OLYMPUS SANCTUARY
            </p>
            <h2 className={styles.sectionTitle} data-go-reveal>
              {brideNick} <span className={styles.gateAmpersand}>&amp;</span> {groomNick}
            </h2>
            <CanvasEditableText
              fieldId="sanctuary_subtitle"
              value={rawVal('sanctuary_subtitle')}
              fallback="Pelabuhan Suci Penyatuan Dua Jiwa"
              fontFamily={bodyFontFor('sanctuary_subtitle')}
              tag="p"
              maxLength={70}
              className={styles.sectionSubtitle}
              bridge={editorBridge}
            />

            {/* Bespoke 3D Greek-Meander Marble-Gold Temple Arch Frame + Anchored Grecian Florals */}
            <div className={styles.templeArchWrap} data-go-reveal>
              <CanvasEditablePhoto
                fieldId="couple_hero_photo"
                bridge={editorBridge}
                className={styles.templeArchPhotoInner}
              >
                <img
                  src={str('couple_hero_photo', SAMPLE_PHOTOS.hero)}
                  alt={`${brideNick} & ${groomNick}`}
                  className={styles.photoFill}
                />
              </CanvasEditablePhoto>

              <img
                src={`${ASSET_BASE}/odyssey-temple-arch-frame.webp`}
                alt=""
                aria-hidden="true"
                className={styles.templeArchFrameImg}
              />

              {/* Grecian White-Gold Flowers Anchored to Arch Shoulder & Temple Sill */}
              <img
                src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
                alt=""
                aria-hidden="true"
                className={styles.archShoulderFloral}
              />
              <img
                src={`${ASSET_BASE}/odyssey-floral-crest.webp`}
                alt=""
                aria-hidden="true"
                className={styles.archSillFloralCrest}
              />
            </div>

            {/* Chiseled Pentelic Marble Sacred Verse Tablet */}
            <div className={styles.marbleVerseTablet} data-go-reveal>
              <GreekMeanderDivider />
              <CanvasEditableText
                fieldId="opening_quote"
                value={rawVal('opening_quote')}
                fallback={
                  '"Sebagaimana pelayaran panjang mengarungi samudra dan gugusan bintang akhirnya menemukan pelabuhan sejatinya di Ithaca, demikianlah dua perjalanan hidup kami berlabuh dalam satu ikatan suci yang abadi."'
                }
                fontFamily={bodyFontFor('opening_quote')}
                tag="p"
                multiline
                maxLength={380}
                className={styles.verseQuoteText}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="opening_quote_source"
                value={rawVal('opening_quote_source')}
                fallback="Kidung Cinta & Kesetiaan • Homeric Blessing"
                fontFamily={fontFor('opening_quote_source')}
                tag="p"
                maxLength={70}
                className={styles.verseQuoteSource}
                bridge={editorBridge}
              />
            </div>
          </div>
        </section>

        {/* REALM I -> II BRIDGE, ACT II: THE TWO NOBLE HOUSES (3D GOLD LAUREL MEDALLIONS) */}
        <section
          ref={(el) => {
            sectionRefs.current.houses = el;
          }}
          className={styles.realmSection}
        >
          <div className={styles.container}>
            <header className={styles.sectionHeader} data-go-reveal>
              <p className={styles.actEyebrow}>ACT II • THE TWO NOBLE HOUSES</p>
              <h2 className={styles.sectionTitle}>Mempelai Yang Berbahagia</h2>
              <GreekMeanderDivider />
            </header>

            <div className={styles.housesStack}>
              {/* Bride Marble Pedestal + Bespoke 3D 24K Gold Laurel Oval Medallion */}
              <article className={styles.housePedestalCard} data-go-reveal>
                <img
                  src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
                  alt=""
                  aria-hidden="true"
                  className={styles.houseCornerFloralLeft}
                />
                <img
                  src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
                  alt=""
                  aria-hidden="true"
                  className={styles.houseCornerFloralRight}
                />

                <div className={styles.houseMedallionFrame}>
                  <CanvasEditablePhoto
                    fieldId="bride_photo"
                    bridge={editorBridge}
                    className={styles.housePhotoInner}
                  >
                    <img
                      src={str('bride_photo', SAMPLE_PHOTOS.bride)}
                      alt={str('bride_full_name', 'Aurelia Larasati, S.Ars.')}
                      className={styles.photoFill}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src={`${ASSET_BASE}/odyssey-noble-medallion.webp`}
                    alt=""
                    aria-hidden="true"
                    className={styles.houseMedallionOverlay}
                  />
                </div>

                <CanvasEditableText
                  fieldId="bride_title_badge"
                  value={rawVal('bride_title_badge')}
                  fallback="THE BRIDE • HOUSE OF AURELIA"
                  fontFamily={fontFor('bride_title_badge')}
                  tag="p"
                  maxLength={44}
                  className={styles.houseBadge}
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="bride_full_name"
                  value={rawVal('bride_full_name')}
                  fallback="Aurelia Larasati, S.Ars."
                  fontFamily={fontFor('bride_full_name')}
                  tag="h3"
                  maxLength={75}
                  className={styles.houseFullName}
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
                  className={styles.houseParents}
                  bridge={editorBridge}
                />
              </article>

              {/* Groom Marble Pedestal + Bespoke 3D 24K Gold Laurel Oval Medallion */}
              <article className={styles.housePedestalCard} data-go-reveal>
                <img
                  src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
                  alt=""
                  aria-hidden="true"
                  className={styles.houseCornerFloralLeft}
                />
                <img
                  src={`${ASSET_BASE}/odyssey-floral-corner.webp`}
                  alt=""
                  aria-hidden="true"
                  className={styles.houseCornerFloralRight}
                />

                <div className={styles.houseMedallionFrame}>
                  <CanvasEditablePhoto
                    fieldId="groom_photo"
                    bridge={editorBridge}
                    className={styles.housePhotoInner}
                  >
                    <img
                      src={str('groom_photo', SAMPLE_PHOTOS.groom)}
                      alt={str('groom_full_name', 'Damian Prakoso, M.B.A.')}
                      className={styles.photoFill}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src={`${ASSET_BASE}/odyssey-noble-medallion.webp`}
                    alt=""
                    aria-hidden="true"
                    className={styles.houseMedallionOverlay}
                  />
                </div>

                <CanvasEditableText
                  fieldId="groom_title_badge"
                  value={rawVal('groom_title_badge')}
                  fallback="THE GROOM • HOUSE OF DAMIAN"
                  fontFamily={fontFor('groom_title_badge')}
                  tag="p"
                  maxLength={44}
                  className={styles.houseBadge}
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="groom_full_name"
                  value={rawVal('groom_full_name')}
                  fallback="Damian Prakoso, M.B.A."
                  fontFamily={fontFor('groom_full_name')}
                  tag="h3"
                  maxLength={75}
                  className={styles.houseFullName}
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
                  className={styles.houseParents}
                  bridge={editorBridge}
                />
              </article>
            </div>
          </div>
        </section>

        {/* REALM II, ACT III: THE AEGEAN VOYAGE LOVE STORY MAP */}
        <section
          ref={(el) => {
            sectionRefs.current.voyage = el;
          }}
          className={styles.realmSection}
        >
          <div
            className={`${styles.realmBackdrop} ${styles.backdropAegeanSunset}`}
            aria-hidden="true"
          />

          <div className={styles.container}>
            <header className={styles.sectionHeader} data-go-reveal>
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                ACT III • THE AEGEAN SEA VOYAGE
              </p>
              <CanvasEditableText
                fieldId="voyage_heading"
                value={rawVal('voyage_heading')}
                fallback="The Odyssey of Us"
                fontFamily={fontFor('voyage_heading')}
                tag="h2"
                maxLength={55}
                className={`${styles.sectionTitle} ${styles.sectionTitleLight}`}
                bridge={editorBridge}
              />
              <p className={`${styles.sectionSubtitle} ${styles.sectionSubtitleLight}`}>
                Sentuh pulau di peta untuk melayarkan kapal emas Trireme menyusuri kisah perjalanan kami.
              </p>
            </header>

            <div className={styles.voyageChartShell} data-go-reveal>
              <InteractiveAegeanVoyageMap
                activePort={activePort}
                portLabels={[
                  str('story_1_port', 'PELABUHAN I • AWAL'),
                  str('story_2_port', 'PELABUHAN II • SAMUDRA'),
                  str('story_3_port', 'PELABUHAN III • ITHACA'),
                ]}
                onSelectPort={handleSelectVoyagePort}
                className={styles.voyageMapSvg}
              />

              <div className={styles.voyageTabsRow}>
                {voyagePorts.map((vp, idx) => (
                  <button
                    key={vp.portId}
                    type="button"
                    onClick={() => handleSelectVoyagePort(idx)}
                    className={`${styles.voyagePortTab} ${
                      activePort === idx ? styles.voyagePortTabActive : ''
                    }`}
                  >
                    {idx === 0 ? 'Pelabuhan I' : idx === 1 ? 'Pelabuhan II' : 'Ithaca III'}
                  </button>
                ))}
              </div>

              <div key={activeVoyage.portId} className={styles.voyageStoryCard}>
                <CanvasEditablePhoto
                  fieldId={activeVoyage.photoId}
                  bridge={editorBridge}
                  className={styles.voyagePhotoFrame}
                >
                  <img
                    src={str(activeVoyage.photoId, activeVoyage.photoFallback)}
                    alt={str(activeVoyage.titleId, activeVoyage.titleFallback)}
                    className={styles.photoFill}
                  />
                </CanvasEditablePhoto>

                <div className={styles.voyageStoryBody}>
                  <CanvasEditableText
                    fieldId={activeVoyage.portId}
                    value={rawVal(activeVoyage.portId)}
                    fallback={activeVoyage.portFallback}
                    fontFamily={fontFor(activeVoyage.portId)}
                    tag="p"
                    maxLength={42}
                    className={styles.voyagePortKicker}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId={activeVoyage.titleId}
                    value={rawVal(activeVoyage.titleId)}
                    fallback={activeVoyage.titleFallback}
                    fontFamily={fontFor(activeVoyage.titleId)}
                    tag="h3"
                    maxLength={65}
                    className={styles.voyageStoryTitle}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId={activeVoyage.textId}
                    value={rawVal(activeVoyage.textId)}
                    fallback={activeVoyage.textFallback}
                    fontFamily={bodyFontFor(activeVoyage.textId)}
                    tag="p"
                    multiline
                    maxLength={290}
                    className={styles.voyageStoryText}
                    bridge={editorBridge}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* REALM II -> III, ACT IV: CELESTIAL ASTROLABE & MARBLE CALENDAR STELE */}
        <section
          ref={(el) => {
            sectionRefs.current.astrolabe = el;
          }}
          className={styles.realmSection}
        >
          <div className={styles.container}>
            <header className={styles.sectionHeader} data-go-reveal>
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                ACT IV • THE CELESTIAL ASTROLABE
              </p>
              <CanvasEditableText
                fieldId="savedate_headline"
                value={rawVal('savedate_headline')}
                fallback="Hari Penyatuan Agung"
                fontFamily={fontFor('savedate_headline')}
                tag="h2"
                maxLength={55}
                className={`${styles.sectionTitle} ${styles.sectionTitleLight}`}
                bridge={editorBridge}
              />
              <GreekMeanderDivider tone="light-gold" />
            </header>

            <div className={styles.astrolabeStack}>
              <div className={styles.astrolabeDialPanel} data-go-reveal>
                <div className={styles.astrolabeWheelWrap}>
                  <CelestialAstrolabeDial
                    secondsProgress={countdown.secs}
                    className={styles.astrolabeSvg}
                  />
                </div>

                <div className={styles.countdownPillGrid}>
                  <div className={styles.countdownUnitBox}>
                    <span className={styles.countdownNumber}>{countdown.days}</span>
                    <span className={styles.countdownLabel}>Hari</span>
                  </div>
                  <div className={styles.countdownUnitBox}>
                    <span className={styles.countdownNumber}>
                      {String(countdown.hours).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownLabel}>Jam</span>
                  </div>
                  <div className={styles.countdownUnitBox}>
                    <span className={styles.countdownNumber}>
                      {String(countdown.mins).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownLabel}>Menit</span>
                  </div>
                  <div className={styles.countdownUnitBox}>
                    <span className={styles.countdownNumber}>
                      {String(countdown.secs).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownLabel}>Detik</span>
                  </div>
                </div>
              </div>

              <div className={styles.calendarSteleCard} data-go-reveal>
                {/* Grecian Floral Crest Anchored Snugly on the Top Rim of the Marble Calendar Stele */}
                <img
                  src={`${ASSET_BASE}/odyssey-floral-crest.webp`}
                  alt=""
                  aria-hidden="true"
                  className={styles.cardCrownFloral}
                />

                <CanvasEditablePhoto
                  fieldId="calendar_mini_photo"
                  bridge={editorBridge}
                  className={styles.calendarMiniBanner}
                >
                  <img
                    src={str('calendar_mini_photo', SAMPLE_PHOTOS.calendar)}
                    alt="Save the Date"
                    className={styles.photoFill}
                  />
                </CanvasEditablePhoto>

                <h3 className={styles.calendarMonthTitle}>{calendarCells.monthLabel}</h3>

                <div className={styles.calendarWeekdays}>
                  {WEEKDAY_LABELS.map((wd) => (
                    <span key={wd} className={styles.calendarWeekday}>
                      {wd}
                    </span>
                  ))}
                </div>

                <div className={styles.calendarDaysGrid}>
                  {calendarCells.cells.map((day, idx) => (
                    <div
                      key={idx}
                      className={`${styles.calendarDayCell} ${
                        day === calendarCells.targetDay ? styles.calendarDayActive : ''
                      }`}
                    >
                      {day ?? ''}
                    </div>
                  ))}
                </div>

                <a
                  href={gcalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.saveCalendarBtn}
                >
                  <Calendar size={15} strokeWidth={1.8} />
                  <span>Simpan ke Google Calendar</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* REALM III, ACT V: NOCTURNAL GRAND SYMPOSIUM, NOBLE ATTIRE & HALL OF MUSES */}
        <section
          ref={(el) => {
            sectionRefs.current.symposium = el;
          }}
          className={styles.realmSection}
        >
          <div
            className={`${styles.realmBackdrop} ${styles.backdropAcropolisNight}`}
            aria-hidden="true"
          />

          <div className={styles.container}>
            <header className={styles.sectionHeader} data-go-reveal>
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                ACT V • THE GRAND AGORA &amp; SYMPOSIUM
              </p>
              <h2 className={`${styles.sectionTitle} ${styles.sectionTitleLight}`}>
                Kuil Perjamuan &amp; Rangkaian Acara
              </h2>
              <GreekMeanderDivider tone="light-gold" />
            </header>

            {/* 1. Venue Temple Painting + 3-Act Symposium Timeline */}
            <div className={styles.nocturnalSlab} data-go-reveal>
              <div className={styles.venueEngravingFrame}>
                <img
                  src={`${ASSET_BASE}/acropolis-venue-engraving.webp`}
                  alt="The Acropolis & Parthenon of Athens"
                  className={styles.venueEngravingImg}
                />
              </div>

              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                TEMPAT PELAKSANAAN
              </p>
              <CanvasEditableText
                fieldId="venue_name"
                value={rawVal('venue_name')}
                fallback="The Grand Parthenon Ballroom, Hotel Mulia Senayan"
                fontFamily={fontFor('venue_name')}
                tag="h3"
                maxLength={75}
                className={styles.venueNameTitle}
                bridge={editorBridge}
              />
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
              <a
                href={str(
                  'venue_maps_url',
                  'https://maps.google.com/?q=Hotel+Mulia+Senayan+Jakarta'
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.mapsCompassBtn}
              >
                <Compass size={15} strokeWidth={1.9} />
                <span>Arahkan Kompas ke Lokasi</span>
              </a>

              <div className={styles.eventsTimelineStack}>
                <div className={styles.eventStageCard}>
                  <SymposiumEventMedallion kind="vows" className={styles.eventMedallionIcon} />
                  <CanvasEditableText
                    fieldId="akad_time"
                    value={rawVal('akad_time')}
                    fallback="09.00 – 10.30 WIB"
                    fontFamily={fontFor('akad_time')}
                    tag="span"
                    maxLength={40}
                    className={styles.eventTimePill}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="akad_title"
                    value={rawVal('akad_title')}
                    fallback="Sacred Vows (Akad / Pemberkatan)"
                    fontFamily={fontFor('akad_title')}
                    tag="h3"
                    maxLength={55}
                    className={styles.eventStageTitle}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="akad_desc"
                    value={rawVal('akad_desc')}
                    fallback="Upacara pengucapan janji suci pernikahan yang khidmat dihadiri keluarga inti & kerabat."
                    fontFamily={bodyFontFor('akad_desc')}
                    tag="p"
                    multiline
                    maxLength={160}
                    className={styles.eventStageDesc}
                    bridge={editorBridge}
                  />
                </div>

                <div className={styles.eventStageCard}>
                  <SymposiumEventMedallion kind="symposium" className={styles.eventMedallionIcon} />
                  <CanvasEditableText
                    fieldId="resepsi_time"
                    value={rawVal('resepsi_time')}
                    fallback="18.30 – 21.00 WIB"
                    fontFamily={fontFor('resepsi_time')}
                    tag="span"
                    maxLength={40}
                    className={styles.eventTimePill}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="resepsi_title"
                    value={rawVal('resepsi_title')}
                    fallback="The Grand Symposium (Resepsi)"
                    fontFamily={fontFor('resepsi_title')}
                    tag="h3"
                    maxLength={55}
                    className={styles.eventStageTitle}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="resepsi_desc"
                    value={rawVal('resepsi_desc')}
                    fallback="Perjamuan malam megah di bawah cahaya obor dan alunan orkestra bersama tamu kehormatan."
                    fontFamily={bodyFontFor('resepsi_desc')}
                    tag="p"
                    multiline
                    maxLength={160}
                    className={styles.eventStageDesc}
                    bridge={editorBridge}
                  />
                </div>

                <div className={styles.eventStageCard}>
                  <SymposiumEventMedallion kind="banquet" className={styles.eventMedallionIcon} />
                  <CanvasEditableText
                    fieldId="afterparty_time"
                    value={rawVal('afterparty_time')}
                    fallback="21.00 WIB – Selesai"
                    fontFamily={fontFor('afterparty_time')}
                    tag="span"
                    maxLength={40}
                    className={styles.eventTimePill}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="afterparty_title"
                    value={rawVal('afterparty_title')}
                    fallback="Starlight Banquet (Soiree)"
                    fontFamily={fontFor('afterparty_title')}
                    tag="h3"
                    maxLength={55}
                    className={styles.eventStageTitle}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="afterparty_desc"
                    value={rawVal('afterparty_desc')}
                    fallback="Toast kemenangan, dansa malam di bawah rasi bintang, dan ramah tamah hangat bersama sahabat."
                    fontFamily={bodyFontFor('afterparty_desc')}
                    tag="p"
                    multiline
                    maxLength={160}
                    className={styles.eventStageDesc}
                    bridge={editorBridge}
                  />
                </div>
              </div>
            </div>

            {/* 2. Interactive Noble Attire Dresscode Try-On */}
            <div className={styles.nocturnalSlab} data-go-reveal>
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                ATTIRE OF THE NOBLES • DRESSCODE
              </p>
              <h3 className={styles.venueNameTitle}>Simulasi Palet Busana Tamu</h3>
              <CanvasEditableText
                fieldId="dresscode_note"
                value={rawVal('dresscode_note')}
                fallback="Kami mengundang Bapak/Ibu/Saudara/i untuk mengenakan busana bernuansa klasik nan anggun sesuai palet warna Olympus berikut:"
                fontFamily={bodyFontFor('dresscode_note')}
                tag="p"
                multiline
                maxLength={210}
                className={styles.venueAddressText}
                bridge={editorBridge}
              />

              <div className={styles.attireSvgStage}>
                <NobleAttireSilhouettes
                  swatchHex={activeSwatch.hex}
                  swatchName={activeSwatch.label}
                />
              </div>

              <div className={styles.swatchMedallionRow}>
                {OLYMPIAN_SWATCHES.map((sw, idx) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setSelectedSwatchIdx(idx)}
                    style={{ backgroundColor: sw.hex }}
                    className={`${styles.swatchMedallionBtn} ${
                      selectedSwatchIdx === idx ? styles.swatchMedallionBtnActive : ''
                    }`}
                    aria-label={sw.label}
                    title={sw.label}
                  />
                ))}
              </div>

              <p className={styles.activeSwatchCaption}>
                Warna Terpilih: <strong>{activeSwatch.label}</strong>
              </p>
              <CanvasEditableText
                fieldId="dresscode_colors_label"
                value={rawVal('dresscode_colors_label')}
                fallback="Ivory Marble • Champagne Gold • Olive Laurel • Aegean Navy • Bronze"
                fontFamily={bodyFontFor('dresscode_colors_label')}
                tag="p"
                maxLength={95}
                className={styles.eventStageDesc}
                style={{ marginTop: '0.55rem' }}
                bridge={editorBridge}
              />
            </div>

            {/* 3. Hall of Muses — 6 Bespoke 3D Greek-Meander Temple Arch Frames */}
            <header className={styles.sectionHeader} data-go-reveal>
              <img
                src={`${ASSET_BASE}/odyssey-floral-crest.webp`}
                alt=""
                aria-hidden="true"
                className={styles.musesFloralHeaderCrest}
              />
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                THE HALL OF MUSES
              </p>
              <h3 className={`${styles.sectionTitle} ${styles.sectionTitleLight}`}>
                Galeri Potret Keabadian
              </h3>
            </header>

            <div className={styles.musesArchGrid} data-go-reveal>
              {galleryItems.map((item, idx) => (
                <div key={item.id} className={styles.museArchItem}>
                  <CanvasEditablePhoto
                    fieldId={item.id}
                    bridge={editorBridge}
                    className={styles.museArchInner}
                    onNormalClick={() => setLightboxIdx(idx)}
                  >
                    <img
                      src={item.src}
                      alt={`Hall of Muses ${idx + 1}`}
                      className={styles.photoFill}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src={`${ASSET_BASE}/odyssey-temple-arch-frame.webp`}
                    alt=""
                    aria-hidden="true"
                    className={styles.museArchSculptedOverlay}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* REALM III, ACT VI: 3D GREEK TREASURY KIBOTOS CHEST & RSVP STELE */}
        <section
          ref={(el) => {
            sectionRefs.current.treasury = el;
          }}
          className={styles.realmSection}
        >
          <div className={styles.container}>
            {/* 1. Bespoke 3D Greek Marble & 24K Gold Treasury Kibotos Chest + Ingots */}
            <div className={styles.nocturnalSlab} data-go-reveal>
              <img
                src={`${ASSET_BASE}/odyssey-treasury-kibotos.webp`}
                alt=""
                aria-hidden="true"
                className={styles.treasuryChestHero}
              />
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                ACT VI • THE ROYAL TREASURY
              </p>
              <h2 className={`${styles.sectionTitle} ${styles.sectionTitleLight}`}>
                Peti Persembahan Kasih
              </h2>
              <CanvasEditableText
                fieldId="gift_intro"
                value={rawVal('gift_intro')}
                fallback="Kehadiran dan doa restu Anda adalah karunia terbesar bagi pelayaran baru kami. Namun apabila ingin mengirimkan tanda kasih, dapat melalui lempeng emas digital berikut:"
                fontFamily={bodyFontFor('gift_intro')}
                tag="p"
                multiline
                maxLength={210}
                className={`${styles.sectionSubtitle} ${styles.sectionSubtitleLight}`}
                bridge={editorBridge}
              />

              <div className={styles.ingotsStack}>
                <div className={styles.goldIngotCard}>
                  <img
                    src={`${ASSET_BASE}/odyssey-gate-seal.webp`}
                    alt=""
                    aria-hidden="true"
                    className={styles.ingotCornerSeal}
                  />
                  <CanvasEditableText
                    fieldId="bank_name"
                    value={rawVal('bank_name')}
                    fallback="Bank Central Asia (BCA)"
                    fontFamily={fontFor('bank_name')}
                    tag="p"
                    maxLength={45}
                    className={styles.ingotBankLabel}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="bank_account_number"
                    value={rawVal('bank_account_number')}
                    fallback="8240 9182 77"
                    fontFamily={fontFor('bank_account_number')}
                    tag="p"
                    maxLength={45}
                    className={styles.ingotAccountNumber}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="bank_account_holder"
                    value={rawVal('bank_account_holder')}
                    fallback="a.n. Aurelia Larasati / Damian Prakoso"
                    fontFamily={bodyFontFor('bank_account_holder')}
                    tag="p"
                    maxLength={70}
                    className={styles.ingotHolderName}
                    bridge={editorBridge}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyAccount(1, str('bank_account_number', '8240918277'))
                    }
                    className={styles.ingotCopyBtn}
                  >
                    {copiedIngot === 1 ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedIngot === 1 ? 'Nomor Tersalin' : 'Salin Nomor Rekening'}</span>
                  </button>
                </div>

                {hasSecondIngot && (
                  <div className={styles.goldIngotCard}>
                    <img
                      src={`${ASSET_BASE}/odyssey-gate-seal.webp`}
                      alt=""
                      aria-hidden="true"
                      className={styles.ingotCornerSeal}
                    />
                    <CanvasEditableText
                      fieldId="bank_2_name"
                      value={rawVal('bank_2_name')}
                      fallback="Bank Mandiri"
                      fontFamily={fontFor('bank_2_name')}
                      tag="p"
                      maxLength={45}
                      className={styles.ingotBankLabel}
                      bridge={editorBridge}
                    />
                    <CanvasEditableText
                      fieldId="bank_2_account_number"
                      value={rawVal('bank_2_account_number')}
                      fallback="1240 0098 4412 0"
                      fontFamily={fontFor('bank_2_account_number')}
                      tag="p"
                      maxLength={45}
                      className={styles.ingotAccountNumber}
                      bridge={editorBridge}
                    />
                    <CanvasEditableText
                      fieldId="bank_2_account_holder"
                      value={rawVal('bank_2_account_holder')}
                      fallback="a.n. Damian Prakoso"
                      fontFamily={bodyFontFor('bank_2_account_holder')}
                      tag="p"
                      maxLength={70}
                      className={styles.ingotHolderName}
                      bridge={editorBridge}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyAccount(2, str('bank_2_account_number', '1240009844120'))
                      }
                      className={styles.ingotCopyBtn}
                    >
                      {copiedIngot === 2 ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedIngot === 2 ? 'Nomor Tersalin' : 'Salin Nomor Rekening'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Papyrus & Marble RSVP Stele Crowned by Grecian Floral Crest */}
            <div className={styles.rsvpPapyrusStele} data-go-reveal>
              <img
                src={`${ASSET_BASE}/odyssey-floral-crest.webp`}
                alt=""
                aria-hidden="true"
                className={styles.cardCrownFloral}
              />

              <header className={styles.sectionHeader} style={{ marginBottom: '1.4rem' }}>
                <p className={styles.actEyebrow}>STELE OF BLESSINGS • RSVP</p>
                <h2 className={styles.sectionTitle}>Prasasti Kehadiran &amp; Doa</h2>
                <GreekMeanderDivider />
              </header>

              <div className={styles.rsvpStack}>
                <form onSubmit={handleSubmitRsvp}>
                  <div className={styles.rsvpFormGroup}>
                    <label className={styles.rsvpFieldLabel} htmlFor="go-rsvp-name">
                      Nama Tamu / Keluarga
                    </label>
                    <input
                      id="go-rsvp-name"
                      type="text"
                      required
                      maxLength={70}
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Tuliskan nama lengkap Anda..."
                      className={styles.rsvpInput}
                    />
                  </div>

                  <div className={styles.rsvpFormGroup}>
                    <span className={styles.rsvpFieldLabel}>Konfirmasi Kehadiran</span>
                    <div className={styles.rsvpAttendancePills}>
                      {(
                        [
                          { id: 'hadir', label: 'Hadir' },
                          { id: 'ragu', label: 'Masih Ragu' },
                          { id: 'tidak_hadir', label: 'Berhalangan' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setRsvpAttendance(opt.id)}
                          className={`${styles.rsvpStatusBtn} ${
                            rsvpAttendance === opt.id ? styles.rsvpStatusBtnActive : ''
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {rsvpAttendance !== 'tidak_hadir' && (
                    <div className={styles.rsvpFormGroup}>
                      <label className={styles.rsvpFieldLabel} htmlFor="go-rsvp-pax">
                        Jumlah Kehadiran
                      </label>
                      <select
                        id="go-rsvp-pax"
                        value={rsvpPax}
                        onChange={(e) => setRsvpPax(Number(e.target.value) || 1)}
                        className={styles.rsvpSelect}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} Orang
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className={styles.rsvpFormGroup}>
                    <label className={styles.rsvpFieldLabel} htmlFor="go-rsvp-msg">
                      Untaian Doa &amp; Ucapan
                    </label>
                    <textarea
                      id="go-rsvp-msg"
                      rows={3}
                      required
                      maxLength={320}
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Tuliskan doa terbaik untuk perjalanan baru kami..."
                      className={styles.rsvpTextarea}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className={styles.rsvpSubmitBtn}
                  >
                    {rsvpSubmitting ? 'Menyegel Prasasti...' : 'Segel Kehadiran & Kirim Doa'}
                  </button>

                  {rsvpSealedSuccess && (
                    <div className={styles.waxStampedBanner}>
                      <img
                        src={`${ASSET_BASE}/odyssey-gate-seal.webp`}
                        alt=""
                        aria-hidden="true"
                        className={styles.waxSealDrop}
                      />
                      <div>
                        <strong className={styles.wishGuestStrong}>
                          Tersegel dengan Perisai Emas Olympus
                        </strong>
                        <p className={styles.wishMessageBody}>
                          Terima kasih! Konfirmasi &amp; doa Anda telah terukir di prasasti kami.
                        </p>
                      </div>
                    </div>
                  )}
                </form>

                <div>
                  <span className={styles.rsvpFieldLabel} style={{ textAlign: 'left' }}>
                    Gulungan Doa Tamu Kehormatan ({wishes.length})
                  </span>
                  <div className={styles.wishesScrollList}>
                    {wishes.map((w) => (
                      <div key={w.id} className={styles.wishScrollItem}>
                        <div className={styles.wishItemHeader}>
                          <strong className={styles.wishGuestStrong}>{w.guestName}</strong>
                          <span className={styles.wishBadgeTag}>
                            {w.attendance === 'hadir'
                              ? `Hadir • ${Math.max(1, w.guestCount)} org`
                              : w.attendance === 'ragu'
                                ? 'Masih Menimbang'
                                : 'Doa dari Jauh'}
                          </span>
                        </div>
                        <p className={styles.wishMessageBody}>{w.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Closing Olympian Sanctuary Blessing */}
            <footer className={styles.closingFooter} data-go-reveal>
              <GoldenLaurelCrest monogram={monogram} size={120} />
              <CanvasEditableText
                fieldId="closing_message"
                value={rawVal('closing_message')}
                fallback="Merupakan suatu kehormatan dan kebahagiaan yang tiada tara apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu bagi perjalanan abadi kami."
                fontFamily={bodyFontFor('closing_message')}
                tag="p"
                multiline
                maxLength={260}
                className={styles.closingBlessingText}
                bridge={editorBridge}
              />
              <p className={`${styles.actEyebrow} ${styles.actEyebrowLight}`}>
                KAMI YANG BERBAHAGIA
              </p>
              <p className={styles.closingCoupleSign}>
                {brideNick} &amp; {groomNick}
              </p>
            </footer>
          </div>
        </section>
      </main>

      {/* Persistent Floating Golden Audio Medallion */}
      {(gateOpened || Boolean(editorBridge)) && (
        <button
          type="button"
          onClick={handleToggleMusic}
          className={styles.floatingMusicBtn}
          aria-label={musicPlaying ? 'Jeda Musik Latar' : 'Putar Musik Latar'}
          title={str('song_title', 'The Odyssey — Orchestral Suite')}
        >
          {musicPlaying ? (
            <Volume2 size={19} className={styles.floatingMusicSpin} />
          ) : (
            <VolumeX size={19} />
          )}
        </button>
      )}

      {/* Museum Lightbox Modal for Hall of Muses */}
      {lightboxIdx !== null && (
        <div
          className={styles.lightboxBackdrop}
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={styles.lightboxStage}
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={galleryItems[lightboxIdx]?.src}
              alt={`Hall of Muses ${lightboxIdx + 1}`}
              className={styles.lightboxImg}
            />
            <div className={styles.lightboxControls}>
              <button
                type="button"
                className={styles.lightboxNavBtn}
                onClick={() => setLightboxIdx((lightboxIdx + 5) % 6)}
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className={styles.lightboxNavBtn}
                onClick={() => setLightboxIdx(null)}
                aria-label="Tutup pratinjau"
              >
                <X size={18} />
              </button>
              <button
                type="button"
                className={styles.lightboxNavBtn}
                onClick={() => setLightboxIdx((lightboxIdx + 1) % 6)}
                aria-label="Foto berikutnya"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
