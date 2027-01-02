'use client';

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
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
import SageLilyOutfits from './SageLilyOutfits';
import styles from './SageLily.module.css';

export type SageSectionId =
  | 'hero'
  | 'opening'
  | 'couple'
  | 'savedate'
  | 'venue'
  | 'story'
  | 'dresscode'
  | 'gallery'
  | 'rsvp';

const SECTION_IDS: SageSectionId[] = [
  'hero',
  'opening',
  'couple',
  'savedate',
  'venue',
  'story',
  'dresscode',
  'gallery',
  'rsvp',
];

const PETAL_IMGS = [
  '/images/sage-lily/petal-white-1.png',
  '/images/sage-lily/petal-pink-1.png',
  '/images/sage-lily/petal-white-2.png',
  '/images/sage-lily/petal-pink-2.png',
];

const AMBIENT_PETALS = [
  { id: 0, img: PETAL_IMGS[0], left: 2.5, size: 19, dur: 12.8, delay: -1.4, sway: 18, op: 0.7 },
  { id: 1, img: PETAL_IMGS[1], left: 7.2, size: 17, dur: 14.2, delay: -5.8, sway: -16, op: 0.64 },
  { id: 2, img: PETAL_IMGS[2], left: 13.5, size: 18, dur: 11.9, delay: -3.2, sway: 22, op: 0.62 },
  { id: 3, img: PETAL_IMGS[3], left: 21, size: 15, dur: 15.1, delay: -9.4, sway: -19, op: 0.5 },
  { id: 4, img: PETAL_IMGS[0], left: 34, size: 14, dur: 16.0, delay: -7.1, sway: 15, op: 0.4 },
  { id: 5, img: PETAL_IMGS[1], left: 66, size: 14, dur: 15.4, delay: -4.3, sway: -15, op: 0.4 },
  { id: 6, img: PETAL_IMGS[2], left: 79, size: 16, dur: 13.8, delay: -10.5, sway: 20, op: 0.52 },
  { id: 7, img: PETAL_IMGS[3], left: 86.5, size: 18, dur: 12.4, delay: -2.7, sway: -18, op: 0.64 },
  { id: 8, img: PETAL_IMGS[0], left: 92, size: 20, dur: 11.6, delay: -6.9, sway: 17, op: 0.7 },
  { id: 9, img: PETAL_IMGS[1], left: 96, size: 16, dur: 13.5, delay: -11.2, sway: -14, op: 0.66 },
];

const DRESSCODE_SWATCHES = [
  { id: 'sage', hex: '#7D8E74', label: 'Sage Green' },
  { id: 'olive', hex: '#4F5D46', label: 'Deep Olive' },
  { id: 'blush', hex: '#DFB8BC', label: 'Soft Blush Pink' },
  { id: 'cream', hex: '#EAE1D0', label: 'Warm Cream' },
  { id: 'taupe', hex: '#9E8F80', label: 'Champagne Taupe' },
  { id: 'charcoal', hex: '#333633', label: 'Classic Charcoal' },
];

const SAMPLE_PHOTOS = {
  hero: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=82',
  bride: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
  groom: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  calendar: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?auto=format&fit=crop&w=600&q=80',
  story1: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80',
  story2: 'https://images.unsplash.com/photo-1529634806980-85c3dd6d34ac?auto=format&fit=crop&w=800&q=80',
  story3: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=800&q=80',
  gal1: 'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=800&q=80',
  gal2: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80',
  gal3: 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=800&q=80',
  gal4: 'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=800&q=80',
  gal5: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=800&q=80',
  gal6: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=800&q=80',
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

function parseWeddingDate(raw: string): Date {
  if (raw && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const [y, m, d] = raw.slice(0, 10).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1, 9, 0, 0);
    if (!Number.isNaN(dt.getTime())) return dt;
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 45);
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

/**
 * Computes a smooth initial font scale factor (1 -> minScale) as text length grows,
 * counting explicit line breaks so multi-line inputs shrink gracefully.
 */
function calcTextScale(
  rawText: string,
  softLimit: number,
  hardLimit: number,
  minScale = 0.6
): number {
  const safe = rawText || '';
  const lineBreaks = Math.max(0, safe.split('\n').length - 1);
  const effectiveLen = safe.length + lineBreaks * 26;
  if (effectiveLen <= softLimit) return 1;
  const ratio = Math.min(
    1,
    (effectiveLen - softLimit) / Math.max(1, hardLimit - softLimit)
  );
  return Number((1 - ratio * (1 - minScale)).toFixed(3));
}

interface AutoFitBoxProps {
  textKey: string;
  baseScale?: number;
  minScale?: number;
  isEditingInside?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Measures actual rendered text height inside fixed-ratio illustrated cards and
 * automatically steps down `--fit` whenever content would exceed the safe area.
 */
function AutoFitBox({
  textKey,
  baseScale = 1,
  minScale = 0.48,
  isEditingInside = false,
  className,
  style,
  children,
}: AutoFitBoxProps) {
  const boxRef = useRef<HTMLDivElement>(null);

  const fitNow = useCallback(() => {
    const el = boxRef.current;
    if (!el || isEditingInside) return;

    let current = baseScale;
    el.style.setProperty('--fit', String(current));

    let guard = 0;
    while (
      (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 4) &&
      current > minScale &&
      guard < 22
    ) {
      current = Math.max(minScale, Number((current * 0.93).toFixed(3)));
      el.style.setProperty('--fit', String(current));
      guard += 1;
    }
  }, [baseScale, minScale, isEditingInside]);

  useLayoutEffect(() => {
    fitNow();
  }, [fitNow, textKey]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      fitNow();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitNow]);

  return (
    <div
      ref={boxRef}
      className={className}
      style={{ ...style, '--fit': baseScale } as React.CSSProperties}
    >
      {children}
    </div>
  );
}

interface SageLilyProps {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}

export default function SageLily({ site, editorBridge }: SageLilyProps) {
  const c = (site.customization || {}) as Record<string, any>;
  const fieldFonts = (c.fieldFonts || {}) as Record<string, string>;
  const globalFont = !site.font || site.font === 'Gilroy' ? 'Adelora' : site.font;

  const rootRef = useRef<HTMLDivElement>(null);
  const editorBridgeRef = useRef(editorBridge);
  editorBridgeRef.current = editorBridge;
  const programmaticScrollUntilRef = useRef(0);
  const sectionRefs = useRef<Record<SageSectionId, HTMLElement | null>>({
    hero: null,
    opening: null,
    couple: null,
    savedate: null,
    venue: null,
    story: null,
    dresscode: null,
    gallery: null,
    rsvp: null,
  });

  // Animated DOM refs
  const heroBgRef = useRef<HTMLDivElement>(null);
  const heroLeftLeafRef = useRef<HTMLImageElement>(null);
  const heroRightLeafRef = useRef<HTMLImageElement>(null);
  const heroDoveLeftRef = useRef<HTMLImageElement>(null);
  const heroDoveRightRef = useRef<HTMLImageElement>(null);
  const heroArchRef = useRef<HTMLDivElement>(null);
  const rangkaianAtasRef = useRef<HTMLDivElement>(null);
  const brideCardRef = useRef<HTMLDivElement>(null);
  const groomCardRef = useRef<HTMLDivElement>(null);
  const venueSketchRef = useRef<HTMLDivElement>(null);
  const timelineSectionRef = useRef<HTMLDivElement>(null);
  const timelineSpineFillRef = useRef<HTMLDivElement>(null);
  const storyRowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const scrapItemRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Guest greeting from ?to=Nama+Tamu
  const [guestFromUrl, setGuestFromUrl] = useState('');

  // Calendar heart reveal & Live countdown
  const [calendarMarked, setCalendarMarked] = useState(false);
  const [countdown, setCountdown] = useState({ days: 44, hours: 0, mins: 0, secs: 0 });

  // Interactive Dresscode swatch & scroll sway
  const [selectedSwatchIdx, setSelectedSwatchIdx] = useState(0);
  const [hangerSway, setHangerSway] = useState(0);

  // Gallery Lightbox
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Bank Copy & RSVP state
  const [copiedBank, setCopiedBank] = useState(false);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpAttendance, setRsvpAttendance] = useState<RsvpAttendanceStatus>('hadir');
  const [rsvpPax, setRsvpPax] = useState(2);
  const [rsvpMessage, setRsvpMessage] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpSuccess, setRsvpSuccess] = useState(false);
  const [wishes, setWishes] = useState<SiteRsvp[]>([]);

  const fontFor = useCallback(
    (fieldId: string, fallbackStack = "'Adelora', Georgia, serif") =>
      resolveFieldFont(fieldId, fieldFonts, globalFont, fallbackStack),
    [fieldFonts, globalFont]
  );

  // Match Figma's Orange Avenue typeface on the Quran quote unless explicitly overridden
  const quoteFontFor = useCallback(
    (fieldId: string) => {
      if (fieldFonts?.[fieldId]?.trim()) {
        return resolveFieldFont(fieldId, fieldFonts, globalFont, "'Orange Avenue', Georgia, serif");
      }
      if (globalFont === 'Adelora') {
        return "'Orange Avenue', 'Adelora', Georgia, serif";
      }
      return resolveFieldFont(fieldId, fieldFonts, globalFont, "'Orange Avenue', Georgia, serif");
    },
    [fieldFonts, globalFont]
  );

  const str = (key: string, fallback = ''): string => {
    const v = c[key];
    return typeof v === 'string' && v.trim().length > 0 ? v : fallback;
  };

  const brideNickname = str('bride_nickname', 'Alya');
  const groomNickname = str('groom_nickname', 'Reza');
  const brideFullName = str('bride_full_name', 'Alya Nirmala');
  const brideParents = str('bride_parents', 'Putri pertama dari Bapak Darmawan & Ibu Sofia');
  const groomFullName = str('groom_full_name', 'Reza Mahendra');
  const groomParents = str('groom_parents', 'Putra kedua dari Bapak Hendra & Ibu Ratna Sari');

  const rawDate = typeof c.wedding_date === 'string' ? c.wedding_date : '';
  const weddingDate = useMemo(() => parseWeddingDate(rawDate), [rawDate]);

  const formattedDateDots = useMemo(() => {
    const dd = String(weddingDate.getDate()).padStart(2, '0');
    const mm = String(weddingDate.getMonth() + 1).padStart(2, '0');
    const yyyy = weddingDate.getFullYear();
    return `${dd}.${mm}.${yyyy}`;
  }, [weddingDate]);

  const formattedDatePlaque = useMemo(() => {
    const d = weddingDate.getDate();
    const monthName = ID_MONTHS[weddingDate.getMonth()];
    const y = weddingDate.getFullYear();
    return `${d} ${monthName} ${y}`;
  }, [weddingDate]);

  const calendarCells = useMemo(() => {
    const year = weddingDate.getFullYear();
    const month = weddingDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const mondayOffset = (firstWeekday + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < mondayOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return {
      monthLabel: `${ID_MONTHS[month]} ${year}`,
      targetDay: weddingDate.getDate(),
      cells,
    };
  }, [weddingDate]);

  const heroPhoto = str('couple_hero_photo', SAMPLE_PHOTOS.hero);
  const bridePhoto = str('bride_photo', SAMPLE_PHOTOS.bride);
  const groomPhoto = str('groom_photo', SAMPLE_PHOTOS.groom);
  const calendarMiniPhoto = str('calendar_mini_photo', SAMPLE_PHOTOS.calendar);

  const galleryPhotos = useMemo(
    () => [
      { id: 'gallery_1', src: str('gallery_1', SAMPLE_PHOTOS.gal1), kind: 'coupleOval' as const },
      { id: 'gallery_2', src: str('gallery_2', SAMPLE_PHOTOS.gal2), kind: 'polaroid' as const },
      { id: 'gallery_3', src: str('gallery_3', SAMPLE_PHOTOS.gal3), kind: 'polaroid' as const },
      { id: 'gallery_4', src: str('gallery_4', SAMPLE_PHOTOS.gal4), kind: 'polaroid' as const },
      { id: 'gallery_5', src: str('gallery_5', SAMPLE_PHOTOS.gal5), kind: 'polaroid' as const },
      { id: 'gallery_6', src: str('gallery_6', SAMPLE_PHOTOS.gal6), kind: 'polaroid' as const },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [c.gallery_1, c.gallery_2, c.gallery_3, c.gallery_4, c.gallery_5, c.gallery_6]
  );

  const monogramPair = useMemo(() => {
    const raw = typeof c.couple_monogram === 'string' ? c.couple_monogram.trim() : '';
    const lettersOnly = raw.replace(/[^A-Za-z]/g, '').toUpperCase();
    if (lettersOnly.length >= 2) {
      return [lettersOnly[0], lettersOnly[1]] as const;
    }
    const b = brideNickname.charAt(0).toUpperCase() || 'A';
    const g = groomNickname.charAt(0).toUpperCase() || 'R';
    return [b, g] as const;
  }, [c.couple_monogram, brideNickname, groomNickname]);

  const coupleMonogramLabel = `${monogramPair[0]} & ${monogramPair[1]}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const toParam = (params.get('to') || params.get('kepada') || '').trim();
    if (toParam) {
      setGuestFromUrl(toParam);
      setRsvpName((prev) => (prev ? prev : toParam));
    }
  }, []);

  useEffect(() => {
    const updateClock = () => {
      const diff = Math.max(0, weddingDate.getTime() - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown({ days, hours, mins, secs });
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [weddingDate]);

  useEffect(() => {
    let active = true;
    const defaultSeed: SiteRsvp[] = [
      {
        id: 'seed-1',
        siteId: site.id,
        guestName: 'Keluarga Budi Santoso',
        attendance: 'hadir',
        guestCount: 2,
        message:
          'Selamat menempuh hidup baru! Semoga menjadi keluarga yang selalu hangat dan diberkahi kebahagiaan.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'seed-2',
        siteId: site.id,
        guestName: 'Nadia & Dimas',
        attendance: 'hadir',
        guestCount: 2,
        message: 'Lancar sampai hari H ya kalian berdua, bahagia selalu selamanya!',
        createdAt: new Date().toISOString(),
      },
    ];

    if (site.id === 'preview-mock') {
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

  // Continuous Scroll-Driven Choreography (preserving exact Figma rest transforms when p = 0!)
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const scrollTarget = findScrollParent(rootEl);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let lastScrollTop = 0;
    let swayVelocity = 0;
    let settleTimer: number | null = null;

    const readScrollMetrics = () => {
      if (scrollTarget === window) {
        return {
          scrollTop: window.scrollY || window.pageYOffset || 0,
          viewH: window.innerHeight || 800,
          viewTop: 0,
        };
      }
      const box = scrollTarget as HTMLElement;
      const rect = box.getBoundingClientRect();
      return {
        scrollTop: box.scrollTop,
        viewH: box.clientHeight || 700,
        viewTop: rect.top,
      };
    };

    const updateFrame = () => {
      rafId = 0;
      const { scrollTop, viewH, viewTop } = readScrollMetrics();

      const delta = scrollTop - lastScrollTop;
      lastScrollTop = scrollTop;
      if (!reducedMotion && Math.abs(delta) > 0.5) {
        swayVelocity = Math.max(-5.5, Math.min(5.5, delta * 0.14));
        setHangerSway(swayVelocity);
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => setHangerSway(0), 190);
      }

      if (!reducedMotion) {
        const heroEl = sectionRefs.current.hero;
        if (heroEl) {
          const rect = heroEl.getBoundingClientRect();
          const relTop = rect.top - viewTop;
          const p = Math.max(0, Math.min(1, -relTop / Math.max(380, rect.height * 0.74)));
          const eased = p * p * (3 - 2 * p);

          if (heroLeftLeafRef.current) {
            heroLeftLeafRef.current.style.transform = `translate3d(${(-eased * 54).toFixed(
              1
            )}px, ${(eased * 14).toFixed(1)}px, 0) rotate(${(-11.5 - eased * 6).toFixed(2)}deg)`;
          }
          if (heroRightLeafRef.current) {
            heroRightLeafRef.current.style.transform = `translate3d(${(eased * 54).toFixed(
              1
            )}px, ${(eased * 14).toFixed(1)}px, 0) rotate(${(28.73 + eased * 6).toFixed(2)}deg)`;
          }
          if (heroDoveLeftRef.current) {
            heroDoveLeftRef.current.style.transform = `translate3d(${(-eased * 42).toFixed(
              1
            )}px, ${(-eased * 48).toFixed(1)}px, 0)`;
          }
          if (heroDoveRightRef.current) {
            heroDoveRightRef.current.style.transform = `translate3d(${(eased * 46).toFixed(
              1
            )}px, ${(-eased * 52).toFixed(1)}px, 0) rotate(-8deg)`;
          }
          if (heroArchRef.current) {
            heroArchRef.current.style.transform = `translate3d(0, ${(eased * 18).toFixed(
              1
            )}px, 0)`;
          }
          if (rangkaianAtasRef.current) {
            rangkaianAtasRef.current.style.transform = `translate3d(0, ${(-eased * 10).toFixed(
              1
            )}px, 0)`;
          }
          if (heroBgRef.current) {
            heroBgRef.current.style.transform = `translate3d(0, ${(eased * 38).toFixed(
              1
            )}px, 0) scale(${(1.01 + eased * 0.03).toFixed(3)})`;
          }
        }

        const coupleEl = sectionRefs.current.couple;
        if (coupleEl && brideCardRef.current && groomCardRef.current) {
          const rect = coupleEl.getBoundingClientRect();
          const centerOffset = (rect.top - viewTop + rect.height * 0.5 - viewH * 0.5) / viewH;
          const clamped = Math.max(-1, Math.min(1, centerOffset));
          brideCardRef.current.style.transform = `translate3d(0, ${(clamped * -10).toFixed(
            1
          )}px, 0)`;
          groomCardRef.current.style.transform = `translate3d(0, ${(clamped * 10).toFixed(
            1
          )}px, 0)`;
        }

        const saveEl = sectionRefs.current.savedate;
        if (saveEl) {
          const rect = saveEl.getBoundingClientRect();
          if (rect.top - viewTop < viewH * 0.72) {
            setCalendarMarked(true);
          }
        }

        if (venueSketchRef.current) {
          const rect = venueSketchRef.current.getBoundingClientRect();
          const reveal = Math.max(
            0,
            Math.min(1, (viewH * 0.9 - (rect.top - viewTop)) / (viewH * 0.42))
          );
          venueSketchRef.current.style.opacity = (0.28 + reveal * 0.72).toFixed(3);
          venueSketchRef.current.style.transform = `translate3d(0, ${(
            (1 - reveal) *
            20
          ).toFixed(1)}px, 0) scale(${(0.97 + reveal * 0.03).toFixed(3)})`;
        }

        if (timelineSectionRef.current && timelineSpineFillRef.current) {
          const rect = timelineSectionRef.current.getBoundingClientRect();
          const tlProg = Math.max(
            0.14,
            Math.min(1, (viewH * 0.74 - (rect.top - viewTop)) / Math.max(220, rect.height * 0.82))
          );
          timelineSpineFillRef.current.style.setProperty(
            '--tl-fill',
            `${(tlProg * 100).toFixed(1)}%`
          );
        }

        storyRowRefs.current.forEach((rowEl, idx) => {
          if (!rowEl) return;
          const rect = rowEl.getBoundingClientRect();
          const settle = Math.max(
            0,
            Math.min(1, (viewH * 0.9 - (rect.top - viewTop)) / (viewH * 0.4))
          );
          const startTilt = idx % 2 === 0 ? -1.4 : 1.4;
          const deg = (1 - settle) * startTilt;
          const lift = (1 - settle) * 12;
          rowEl.style.transform = `translate3d(0, ${lift.toFixed(1)}px, 0) rotate(${deg.toFixed(
            2
          )}deg)`;
          rowEl.style.opacity = (0.42 + settle * 0.58).toFixed(3);
        });

        const baseRot = [-8.03, 8.96, -3.22, 5.05, 7.5, -3.22];
        const speedFactor = [-7, 8, -6, 9, 7, -6];
        scrapItemRefs.current.forEach((el, idx) => {
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const norm = Math.max(
            -1,
            Math.min(1, (rect.top - viewTop + rect.height * 0.5 - viewH * 0.5) / viewH)
          );
          const yShift = norm * speedFactor[idx];
          el.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) rotate(${
            baseRot[idx]
          }deg)`;
        });
      } else {
        setCalendarMarked(true);
      }

      const activeBridge = editorBridgeRef.current;
      if (activeBridge && Date.now() >= programmaticScrollUntilRef.current) {
        let bestId: SageSectionId = 'hero';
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
        if (bestId !== activeBridge.activePageId) {
          activeBridge.onActivePageChange(bestId);
        }
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFrame);
      }
    };

    updateFrame();
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      scrollTarget.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, []);

  const lastHandledFocusSeqRef = useRef(0);

  // Customizer Sidebar Click -> Smooth Auto-Scroll to Exact Field or Section
  useEffect(() => {
    if (!editorBridge) return;
    const focusSeq = editorBridge.focusRequestSeq ?? 0;
    if (focusSeq <= lastHandledFocusSeqRef.current) return;
    lastHandledFocusSeqRef.current = focusSeq;

    const rootEl = rootRef.current;
    if (!rootEl) return;

    const selectedField = editorBridge.selectedFieldId;
    const targetPageId = editorBridge.activePageId as SageSectionId;

    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        let targetEl: HTMLElement | null = null;
        if (selectedField) {
          targetEl = rootEl.querySelector<HTMLElement>(
            `[data-canvas-field="${selectedField}"]`
          );
        }
        if (!targetEl && targetPageId) {
          targetEl = sectionRefs.current[targetPageId] ?? null;
        }
        if (!targetEl) return;

        programmaticScrollUntilRef.current = Date.now() + 850;
        const scrollParent = findScrollParent(rootEl);
        if (scrollParent === window) {
          const rect = targetEl.getBoundingClientRect();
          const viewH = window.innerHeight || 800;
          const isTallSection = !selectedField || rect.height > viewH * 0.65;
          const offset = isTallSection ? 16 : Math.max(20, (viewH - rect.height) * 0.36);
          window.scrollTo({
            top: Math.max(0, rect.top + window.scrollY - offset),
            behavior: 'smooth',
          });
        } else {
          const parentEl = scrollParent as HTMLElement;
          const parentRect = parentEl.getBoundingClientRect();
          const rect = targetEl.getBoundingClientRect();
          const viewH = parentEl.clientHeight || 640;
          const isTallSection = !selectedField || rect.height > viewH * 0.65;
          const offset = isTallSection ? 16 : Math.max(18, (viewH - rect.height) * 0.36);
          parentEl.scrollTo({
            top: Math.max(0, rect.top - parentRect.top + parentEl.scrollTop - offset),
            behavior: 'smooth',
          });
        }
      });
    });

    return () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [editorBridge?.focusRequestSeq, editorBridge?.activePageId, editorBridge?.selectedFieldId]);

  // Botanical & Editorial Scroll-Reveal Choreography:
  // Uses CSS individual `translate` + `scale` + `opacity` properties so 1:1 Figma `transform`
  // rotations, flips, and scroll parallax remain completely untouched at rest.
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const scrollParent = findScrollParent(rootEl);
    const ioRoot = scrollParent === window ? null : (scrollParent as Element);

    const targets = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-sl-motion]'));
    if (targets.length === 0) return;

    rootEl.dataset.slArmed = '1';

    const viewTop = ioRoot ? ioRoot.getBoundingClientRect().top : 0;
    const viewBottom = ioRoot
      ? ioRoot.getBoundingClientRect().bottom
      : window.innerHeight || 800;

    let raf1 = 0;
    let raf2 = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.dataset.slIn = '1';
            observer.unobserve(el);
          }
        }
      },
      {
        root: ioRoot,
        rootMargin: '0px 0px -6% 0px',
        threshold: 0.06,
      }
    );

    const pendingVisible: HTMLElement[] = [];
    for (const el of targets) {
      if (el.dataset.slIn === '1') continue;
      const r = el.getBoundingClientRect();
      if (r.top < viewBottom * 0.96 && r.bottom > viewTop) {
        pendingVisible.push(el);
      } else {
        observer.observe(el);
      }
    }

    if (pendingVisible.length > 0) {
      raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          for (const el of pendingVisible) {
            el.dataset.slIn = '1';
          }
        });
      });
    }

    return () => {
      observer.disconnect();
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [wishes.length]);

  const stopSynth = useCallback(() => {
    if (synthTimerRef.current) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  }, []);

  const startGentleSynth = useCallback(() => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const notes = [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0];
    let step = 0;
    stopSynth();
    const playPluck = () => {
      if (!audioCtxRef.current) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.5);
      step += 1;
    };
    playPluck();
    synthTimerRef.current = window.setInterval(playPluck, 680);
  }, [stopSynth]);

  useEffect(() => {
    return () => {
      stopSynth();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopSynth]);

  const songUrl = typeof c.song === 'string' ? c.song.trim() : '';

  const toggleMusic = () => {
    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      stopSynth();
      setIsPlaying(false);
    } else {
      if (songUrl && audioRef.current) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            startGentleSynth();
            setIsPlaying(true);
          });
      } else {
        startGentleSynth();
        setIsPlaying(true);
      }
    }
  };

  const mapsHref = useMemo(() => {
    const rawLink = str('venue_maps_url', '');
    if (rawLink && /^https?:\/\//i.test(rawLink)) return rawLink;
    const query = `${str('venue_name', 'Glasshouse Botanical Garden')} ${str(
      'venue_address',
      'Bandung'
    )}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.venue_maps_url, c.venue_name, c.venue_address]);

  const handleCopyBank = () => {
    const acc = str('bank_account_number', '1234567890');
    navigator.clipboard?.writeText(acc).then(() => {
      setCopiedBank(true);
      setTimeout(() => setCopiedBank(false), 2000);
    });
  };

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = rsvpName.trim();
    if (!trimmedName) return;
    setRsvpSubmitting(true);
    try {
      const saved = await storage.submitSiteRsvp({
        siteId: site.id,
        guestName: trimmedName,
        attendance: rsvpAttendance,
        guestCount: rsvpAttendance === 'tidak_hadir' ? 0 : rsvpPax,
        message: rsvpMessage.trim(),
      });
      setWishes((prev) => [saved, ...prev.filter((w) => w.id !== saved.id)]);
      setRsvpMessage('');
      setRsvpSuccess(true);
      setTimeout(() => setRsvpSuccess(false), 4000);
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const dresscodeSwatches = useMemo(
    () =>
      DRESSCODE_SWATCHES.map((sw, idx) => {
        const fieldId = `dresscode_color_${idx + 1}`;
        const raw = typeof c[fieldId] === 'string' ? (c[fieldId] as string).trim() : '';
        const hex = /^#[0-9a-fA-F]{3,8}$/.test(raw) ? raw : sw.hex;
        return { ...sw, fieldId, hex };
      }),
    [c]
  );

  const activeSwatch = dresscodeSwatches[selectedSwatchIdx] || dresscodeSwatches[0];

  const storyChapters = [
    {
      photoId: 'story_1_photo',
      photoSrc: str('story_1_photo', SAMPLE_PHOTOS.story1),
      titleId: 'story_1_title',
      titleFallback: 'Pertemuan Pertama — 2021',
      bodyId: 'story_1_text',
      bodyFallback:
        'Berawal dari obrolan sederhana di sore yang teduh, kami menemukan kenyamanan dalam tawa dan cerita yang tak pernah habis.',
    },
    {
      photoId: 'story_2_photo',
      photoSrc: str('story_2_photo', SAMPLE_PHOTOS.story2),
      titleId: 'story_2_title',
      titleFallback: 'Tumbuh Bersama — 2023',
      bodyId: 'story_2_text',
      bodyFallback:
        'Melalui musim-musim perjalanan, mimpi, dan doa baik, kami belajar saling menguatkan dan menjadi rumah bagi satu sama lain.',
    },
    {
      photoId: 'story_3_photo',
      photoSrc: str('story_3_photo', SAMPLE_PHOTOS.story3),
      titleId: 'story_3_title',
      titleFallback: 'Lamaran & Janji Suci — 2026',
      bodyId: 'story_3_text',
      bodyFallback:
        'Di hadapan kedua keluarga tercinta, kami memantapkan hati untuk melangkah menuju ikatan pernikahan yang penuh berkah.',
    },
  ];

  const rundownEvents = [
    {
      icon: '/images/sage-lily/icon-akad.png',
      timeId: 'akad_time',
      timeFallback: '08.00 — 10.00 WIB',
      titleId: 'akad_title',
      titleFallback: 'Akad Nikah / Pemberkatan',
      descId: 'akad_desc',
      descFallback: 'Prosesi janji suci pernikahan dihadiri keluarga inti dan kerabat terdekat.',
    },
    {
      icon: '/images/sage-lily/icon-resepsi.png',
      timeId: 'resepsi_time',
      timeFallback: '11.00 — 14.00 WIB',
      titleId: 'resepsi_title',
      titleFallback: 'Resepsi & Ramah Tamah',
      descId: 'resepsi_desc',
      descFallback:
        'Jamuan makan siang hangat, doa restu, dan sesi foto bersama para tamu undangan.',
    },
    {
      icon: '/images/sage-lily/icon-afterparty.png',
      timeId: 'afterparty_time',
      timeFallback: '16.00 — 18.30 WIB',
      titleId: 'afterparty_title',
      titleFallback: 'Intimate Garden Soiree',
      descId: 'afterparty_desc',
      descFallback: 'Alunan musik akustik sore hari dan perayaan santai bersama sahabat.',
    },
  ];

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${editorBridge ? styles.rootInEditor : ''}`}
    >
      {songUrl && <audio ref={audioRef} src={songUrl} loop preload="none" />}

      {/* Ambient Drifting White & Blush Lily Petals */}
      <div className={styles.ambientPetalField} aria-hidden="true">
        {AMBIENT_PETALS.map((p) => (
          <div
            key={p.id}
            className={styles.ambientPetal}
            style={
              {
                '--p-left': `${p.left}%`,
                '--p-size': `${p.size}px`,
                '--p-dur': `${p.dur}s`,
                '--p-delay': `${p.delay}s`,
                '--p-sway': `${p.sway}px`,
                '--p-op': p.op,
              } as React.CSSProperties
            }
          >
            <img src={p.img} alt="" />
          </div>
        ))}
      </div>

      {/* Persistent Floating Mini Turntable Dock */}
      <div className={styles.floatingVinylWrap}>
        <button
          type="button"
          onClick={toggleMusic}
          className={styles.vinylFloatBtn}
          aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
          title={isPlaying ? 'Jeda Musik' : 'Putar Musik'}
        >
          <span className={styles.floatTurntableInner}>
            <img
              src="/images/sage-lily/figma-music-disc.png"
              alt=""
              className={`${styles.floatDiscImg} ${
                isPlaying ? styles.turntableDiscPlaying : ''
              }`}
            />
            <img
              src="/images/sage-lily/figma-music-arm.png"
              alt=""
              className={`${styles.floatArmImg} ${isPlaying ? styles.floatArmPlaying : ''}`}
            />
          </span>
        </button>
      </div>

      <div className={styles.sectionsFlow}>
        {/* =========================================================
            SECTION 1 — GARDEN GATE & HERO OPENING (1:1 FIGMA 34:9)
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.hero = el;
          }}
          data-sage-section="hero"
          className={styles.heroSection}
        >
          {/* Faded Hero Garden Photo (blends transparently into uniform cream paper) */}
          <div className={styles.heroBgFadeShell} aria-hidden="true">
            <div ref={heroBgRef} className={styles.heroBgLayer} />
            <div className={styles.heroSoftVeil} />
          </div>

          {/* 34:27 & 34:26 Top-Left & Top-Right White_Lily_1 */}
          <img
            src="/images/sage-lily/white-lily-1.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-corner-left"
            style={{ '--sl-d': '40ms' } as React.CSSProperties}
            className={styles.heroTopLilyLeft}
          />
          <img
            src="/images/sage-lily/white-lily-1.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-corner-right"
            style={{ '--sl-d': '100ms' } as React.CSSProperties}
            className={styles.heroTopLilyRight}
          />

          <div className={styles.heroCenterColumn}>
            <CanvasEditableText
              fieldId="hero_title"
              value={typeof c.hero_title === 'string' ? c.hero_title : ''}
              fallback="The Wedding Of"
              fontFamily={fontFor('hero_title')}
              tag="p"
              maxLength={50}
              className={styles.heroKicker}
              style={
                {
                  '--fit': calcTextScale(str('hero_title', 'The Wedding Of'), 20, 50, 0.72),
                } as React.CSSProperties
              }
              bridge={editorBridge}
            />

            <h1
              data-sl-motion="plaque-rise"
              style={
                {
                  '--sl-d': '80ms',
                  '--fit': calcTextScale(
                    `${brideNickname} & ${groomNickname}`,
                    14,
                    48,
                    0.56
                  ),
                } as React.CSSProperties
              }
              className={styles.heroCoupleNames}
            >
              <CanvasEditableText
                fieldId="bride_nickname"
                value={typeof c.bride_nickname === 'string' ? c.bride_nickname : ''}
                fallback="Alya"
                fontFamily={fontFor('bride_nickname')}
                tag="span"
                maxLength={24}
                bridge={editorBridge}
              />
              <span className={styles.heroAmp}>&amp;</span>
              <CanvasEditableText
                fieldId="groom_nickname"
                value={typeof c.groom_nickname === 'string' ? c.groom_nickname : ''}
                fallback="Reza"
                fontFamily={fontFor('groom_nickname')}
                tag="span"
                maxLength={24}
                bridge={editorBridge}
              />
            </h1>

            <p
              data-sl-motion="plaque-rise"
              style={{ '--sl-d': '130ms' } as React.CSSProperties}
              className={styles.heroDateLine}
            >
              {formattedDateDots}
            </p>

            {/* 34:35 Arch Frame + 32:199 Left Dove + 32:200 Right Dove + Frame Lilies */}
            <div
              data-sl-motion="portrait-settle"
              style={{ '--sl-d': '170ms' } as React.CSSProperties}
              className={styles.heroArchShowcaseRow}
            >
              <img
                ref={heroDoveLeftRef}
                src="/images/sage-lily/doves-1.png"
                alt=""
                aria-hidden="true"
                className={styles.heroDoveLeft}
              />
              <img
                ref={heroDoveRightRef}
                src="/images/sage-lily/doves-2.png"
                alt=""
                aria-hidden="true"
                className={styles.heroDoveRight}
              />

              <div ref={heroArchRef} className={styles.archPortraitBox}>
                <CanvasEditablePhoto
                  fieldId="couple_hero_photo"
                  bridge={editorBridge}
                  className={styles.archPhotoSlot}
                >
                  <img
                    src={heroPhoto}
                    alt={`${brideNickname} & ${groomNickname}`}
                    className={styles.archPhotoImg}
                  />
                </CanvasEditablePhoto>
                <img
                  src="/images/sage-lily/arch-frame.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.archFrameOverlay}
                />
                <img
                  src="/images/sage-lily/lily-cluster.png"
                  alt=""
                  aria-hidden="true"
                  data-sl-motion="bloom-right"
                  style={{ '--sl-d': '260ms' } as React.CSSProperties}
                  className={styles.archFlowerTopRight}
                />
                <img
                  src="/images/sage-lily/white-lily-1.png"
                  alt=""
                  aria-hidden="true"
                  data-sl-motion="bloom-left"
                  style={{ '--sl-d': '300ms' } as React.CSSProperties}
                  className={styles.archFlowerBottomLeft}
                />
              </div>
            </div>

            {/* 34:42 sec_but Guest Plaque ("Untuk / Tamu & Rekan") with automatic text fit */}
            <div
              data-sl-motion="plaque-rise"
              style={{ '--sl-d': '240ms' } as React.CSSProperties}
              className={styles.guestCreamPlaque}
            >
              <img
                src="/images/sage-lily/guest-cream-card.png"
                alt=""
                aria-hidden="true"
                className={styles.guestCreamPlaqueBg}
              />
              <AutoFitBox
                textKey={`${str('guest_greeting_label', 'Untuk')}|${
                  guestFromUrl || str('default_guest_name', 'Tamu & Rekan')
                }`}
                baseScale={calcTextScale(
                  guestFromUrl || str('default_guest_name', 'Tamu & Rekan'),
                  16,
                  60,
                  0.54
                )}
                minScale={0.44}
                isEditingInside={
                  editorBridge?.editingFieldId === 'guest_greeting_label' ||
                  editorBridge?.editingFieldId === 'default_guest_name'
                }
                className={styles.guestPlaqueFitInner}
              >
                <CanvasEditableText
                  fieldId="guest_greeting_label"
                  value={
                    typeof c.guest_greeting_label === 'string' ? c.guest_greeting_label : ''
                  }
                  fallback="Untuk"
                  fontFamily={fontFor('guest_greeting_label')}
                  tag="span"
                  maxLength={30}
                  className={styles.guestGreetingLabel}
                  bridge={editorBridge}
                />
                {guestFromUrl && !editorBridge ? (
                  <p className={styles.guestTargetText}>{guestFromUrl}</p>
                ) : (
                  <CanvasEditableText
                    fieldId="default_guest_name"
                    value={
                      typeof c.default_guest_name === 'string' ? c.default_guest_name : ''
                    }
                    fallback="Tamu & Rekan"
                    fontFamily={fontFor('default_guest_name')}
                    tag="p"
                    maxLength={60}
                    className={styles.guestTargetText}
                    bridge={editorBridge}
                  />
                )}
              </AutoFitBox>
            </div>
          </div>

          {/* 34:180 Rangkaian Bunga Atas (Hydraenga_1 + White_Lily_2 + image 54 extending cleanly behind Music_Card) */}
          <div ref={rangkaianAtasRef} className={styles.rangkaianAtasStage} aria-hidden="true">
            {/* Eucalyptus stems tucked into the garland so they grow out of the arrangement */}
            <img
              ref={heroLeftLeafRef}
              src="/images/sage-lily/eucalyptus-2.png"
              alt=""
              className={styles.heroSideLeafLeft}
            />
            <img
              ref={heroRightLeafRef}
              src="/images/sage-lily/eucalyptus-1.png"
              alt=""
              className={styles.heroSideLeafRight}
            />
            <img
              src="/images/sage-lily/hydrangea-1.png"
              alt=""
              data-sl-motion="plaque-rise"
              style={{ '--sl-d': '160ms' } as React.CSSProperties}
              className={styles.rangkHydrangeaCenter}
            />
            <img
              src="/images/sage-lily/white-lily-2.png"
              alt=""
              data-sl-motion="bloom-right"
              style={{ '--sl-d': '220ms' } as React.CSSProperties}
              className={styles.rangkLilyRight}
            />
            <img
              src="/images/sage-lily/hero-lily-garland-54.png"
              alt=""
              data-sl-motion="bloom-left"
              style={{ '--sl-d': '260ms' } as React.CSSProperties}
              className={styles.rangkGarland54Left}
            />
          </div>
        </section>

        {/* =========================================================
            SECTION 2 — TURNTABLE MUSIC BAR, JOINED MONOGRAM & QUOTE
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.opening = el;
          }}
          data-sage-section="opening"
          className={styles.openingSection}
        >
          {/* 32:201 Music_Card + 34:57 Disc + 34:59 Tonearm */}
          <div data-sl-motion="plaque-rise" className={styles.musicBarShell}>
            <img
              src="/images/sage-lily/music-card.png"
              alt=""
              aria-hidden="true"
              className={styles.musicCardBg}
            />
            <button
              type="button"
              onClick={toggleMusic}
              className={styles.turntableUnit}
              aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
            >
              <img
                src="/images/sage-lily/figma-music-disc.png"
                alt=""
                className={`${styles.turntableDiscImg} ${
                  isPlaying ? styles.turntableDiscPlaying : ''
                }`}
              />
              <img
                src="/images/sage-lily/figma-music-arm.png"
                alt=""
                className={`${styles.turntableArmImg} ${
                  isPlaying ? styles.turntableArmPlaying : ''
                }`}
              />
            </button>
            <div className={styles.musicMetaCol}>
              <CanvasEditableText
                fieldId="song_title"
                value={typeof c.song_title === 'string' ? c.song_title : ''}
                fallback="Judul Music"
                fontFamily={fontFor('song_title')}
                tag="span"
                maxLength={60}
                className={styles.musicSongName}
                style={
                  {
                    '--fit': calcTextScale(str('song_title', 'Judul Music'), 18, 60, 0.64),
                  } as React.CSSProperties
                }
                bridge={editorBridge}
              />
              <div className={styles.musicWaveTrack}>
                <div
                  className={`${styles.musicWaveFill} ${
                    isPlaying ? styles.musicWavePlaying : ''
                  }`}
                />
              </div>
            </div>
          </div>

          {/* 34:62 & 34:63 Joined Monogram ('A' & 'R') + 5 Flanking Florals & Butterflies */}
          <div className={styles.monogramFloralStage}>
            <img
              src="/images/sage-lily/hydrangea-2.png"
              alt=""
              aria-hidden="true"
              data-sl-motion="bloom-left"
              style={{ '--sl-d': '60ms' } as React.CSSProperties}
              className={styles.monoHydrangeaLeft}
            />
            <img
              src="/images/sage-lily/butterfly-2.png"
              alt=""
              aria-hidden="true"
              className={styles.monoButterflyLeft}
            />

            <CanvasEditableText
              fieldId="couple_monogram"
              value={typeof c.couple_monogram === 'string' ? c.couple_monogram : ''}
              fallback={`${monogramPair[0]}${monogramPair[1]}`}
              displayValue={
                <span
                  data-sl-motion="portrait-settle"
                  style={{ display: 'block', '--sl-d': '90ms' } as React.CSSProperties}
                  className={styles.joinedMonogramBox}
                >
                  <span className={styles.monoLetterFirst}>{monogramPair[0]}</span>
                  <span className={styles.monoLetterSecond}>{monogramPair[1]}</span>
                </span>
              }
              fontFamily={fontFor('couple_monogram')}
              tag="div"
              maxLength={4}
              bridge={editorBridge}
            />

            <img
              src="/images/sage-lily/eucalyptus-1.png"
              alt=""
              aria-hidden="true"
              data-sl-motion="bloom-right"
              style={{ '--sl-d': '90ms' } as React.CSSProperties}
              className={styles.monoEucalyptusRight}
            />
            <img
              src="/images/sage-lily/butterfly-1.png"
              alt=""
              aria-hidden="true"
              className={styles.monoButterflyRight}
            />
            <img
              src="/images/sage-lily/hydrangea-1.png"
              alt=""
              aria-hidden="true"
              data-sl-motion="bloom-right"
              style={{ '--sl-d': '160ms' } as React.CSSProperties}
              className={styles.monoHydrangeaRight}
            />
          </div>

          {/* 32:210 Unstretched Landscape Quote_Card + Orange Avenue Typography + AutoFit */}
          <div data-sl-motion="plaque-rise" className={styles.quoteCardExactBox}>
            <img
              src="/images/sage-lily/quote-card.png"
              alt=""
              aria-hidden="true"
              className={styles.quoteCardExactBg}
            />
            <AutoFitBox
              textKey={`${str(
                'opening_quote',
                '“Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.”'
              )}|${str('opening_quote_source', 'Qs. Ar-Rum : 21')}`}
              baseScale={calcTextScale(
                `${str(
                  'opening_quote',
                  '“Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.”'
                )} ${str('opening_quote_source', 'Qs. Ar-Rum : 21')}`,
                238,
                420,
                0.66
              )}
              minScale={0.48}
              isEditingInside={
                editorBridge?.editingFieldId === 'opening_quote' ||
                editorBridge?.editingFieldId === 'opening_quote_source'
              }
              className={styles.quoteCardExactInner}
            >
              <CanvasEditableText
                fieldId="opening_quote"
                value={typeof c.opening_quote === 'string' ? c.opening_quote : ''}
                fallback="“Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.”"
                fontFamily={quoteFontFor('opening_quote')}
                tag="p"
                multiline
                maxLength={360}
                className={styles.quoteBodyText}
                bridge={editorBridge}
              />
              <CanvasEditableText
                fieldId="opening_quote_source"
                value={
                  typeof c.opening_quote_source === 'string' ? c.opening_quote_source : ''
                }
                fallback="Qs. Ar-Rum : 21"
                fontFamily={quoteFontFor('opening_quote_source')}
                tag="p"
                maxLength={60}
                className={styles.quoteSourceText}
                bridge={editorBridge}
              />
            </AutoFitBox>
          </div>

          {/* 32:211 Full-Bleed Edge-to-Edge Sprig Divider */}
          <img
            src="/images/sage-lily/sprig-divider.png"
            alt=""
            aria-hidden="true"
            className={styles.sprigFullBleedImg}
          />
        </section>

        {/* =========================================================
            SECTION 3 — BRIDE & GROOM PROFILES (1:1 FIGMA 34:100..34:142)
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.couple = el;
          }}
          data-sage-section="couple"
          className={styles.coupleSection}
        >
          {/* Top Butterflies, Mid Cream-Rose Sprigs + Sage Leaves, & Bottom White_Lily_3 */}
          <img
            src="/images/sage-lily/butterfly-2.png"
            alt=""
            aria-hidden="true"
            className={styles.coupleTopButterflyLeft}
          />
          <img
            src="/images/sage-lily/butterfly-1.png"
            alt=""
            aria-hidden="true"
            className={styles.coupleTopButterflyRight}
          />
          <img
            src="/images/sage-lily/cream-rose-sprig.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-left"
            style={{ '--sl-d': '40ms' } as React.CSSProperties}
            className={styles.coupleMidRoseLeft}
          />
          <img
            src="/images/sage-lily/sage-leaf.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-left"
            style={{ '--sl-d': '120ms' } as React.CSSProperties}
            className={styles.coupleMidLeafLeft}
          />
          <img
            src="/images/sage-lily/sage-leaf.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-right"
            style={{ '--sl-d': '60ms' } as React.CSSProperties}
            className={styles.coupleMidLeafRight}
          />
          <img
            src="/images/sage-lily/cream-rose-sprig.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-right"
            style={{ '--sl-d': '140ms' } as React.CSSProperties}
            className={styles.coupleMidRoseRight}
          />
          <img
            src="/images/sage-lily/white-lily-3.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-left"
            style={{ '--sl-d': '80ms' } as React.CSSProperties}
            className={styles.coupleBotLilyLeft}
          />
          <img
            src="/images/sage-lily/white-lily-3.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-right"
            style={{ '--sl-d': '140ms' } as React.CSSProperties}
            className={styles.coupleBotLilyRight}
          />

          <div className={styles.sectionInner}>
            <div className={styles.coupleProfilesGrid}>
              {/* 34:114 Bride Profile + Left Dove + couple-lily-57 & couple-lily-58 */}
              <div ref={brideCardRef} className={styles.personCard}>
                <img
                  src="/images/sage-lily/doves-1.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.personDoveLeft}
                />

                <div data-sl-motion="portrait-settle" className={styles.coupleOvalBox}>
                  <CanvasEditablePhoto
                    fieldId="bride_photo"
                    bridge={editorBridge}
                    className={styles.coupleOvalPhotoSlot}
                  >
                    <img
                      src={bridePhoto}
                      alt={brideFullName}
                      className={styles.archPhotoImg}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src="/images/sage-lily/couple-frame.png"
                    alt=""
                    aria-hidden="true"
                    className={styles.coupleOvalFrameImg}
                  />
                  <img
                    src="/images/sage-lily/couple-lily-57.png"
                    alt=""
                    aria-hidden="true"
                    data-sl-motion="bloom-left"
                    style={{ '--sl-d': '160ms' } as React.CSSProperties}
                    className={styles.brideFlowerUpperLeft}
                  />
                  <img
                    src="/images/sage-lily/couple-lily-58.png"
                    alt=""
                    aria-hidden="true"
                    data-sl-motion="bloom-right"
                    style={{ '--sl-d': '220ms' } as React.CSSProperties}
                    className={styles.brideFlowerLowerRight}
                  />
                </div>

                <CanvasEditableText
                  fieldId="bride_full_name"
                  value={typeof c.bride_full_name === 'string' ? c.bride_full_name : ''}
                  fallback={brideFullName}
                  fontFamily={fontFor('bride_full_name')}
                  tag="h3"
                  maxLength={70}
                  className={styles.personFullName}
                  style={
                    {
                      '--fit': calcTextScale(brideFullName, 20, 70, 0.62),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="bride_parents"
                  value={typeof c.bride_parents === 'string' ? c.bride_parents : ''}
                  fallback={brideParents}
                  fontFamily={fontFor('bride_parents')}
                  tag="p"
                  multiline
                  maxLength={140}
                  className={styles.personParentsText}
                  style={
                    {
                      '--fit': calcTextScale(brideParents, 62, 140, 0.74),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />
              </div>

              {/* 34:131 Italic '&' */}
              <div className={styles.coupleAmpDivider} aria-hidden="true">
                &amp;
              </div>

              {/* 34:115 Groom Profile + Right Dove + Mirrored couple-lily-57 & couple-lily-58 */}
              <div ref={groomCardRef} className={styles.personCard}>
                <img
                  src="/images/sage-lily/doves-2.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.personDoveRight}
                />

                <div data-sl-motion="portrait-settle" className={styles.coupleOvalBox}>
                  <CanvasEditablePhoto
                    fieldId="groom_photo"
                    bridge={editorBridge}
                    className={styles.coupleOvalPhotoSlot}
                  >
                    <img
                      src={groomPhoto}
                      alt={groomFullName}
                      className={styles.archPhotoImg}
                    />
                  </CanvasEditablePhoto>
                  <img
                    src="/images/sage-lily/couple-frame.png"
                    alt=""
                    aria-hidden="true"
                    className={`${styles.coupleOvalFrameImg} ${styles.coupleOvalFrameMirrored}`}
                  />
                  <img
                    src="/images/sage-lily/couple-lily-57.png"
                    alt=""
                    aria-hidden="true"
                    data-sl-motion="bloom-right"
                    style={{ '--sl-d': '160ms' } as React.CSSProperties}
                    className={styles.groomFlowerUpperRight}
                  />
                  <img
                    src="/images/sage-lily/couple-lily-58.png"
                    alt=""
                    aria-hidden="true"
                    data-sl-motion="bloom-left"
                    style={{ '--sl-d': '220ms' } as React.CSSProperties}
                    className={styles.groomFlowerLowerLeft}
                  />
                </div>

                <CanvasEditableText
                  fieldId="groom_full_name"
                  value={typeof c.groom_full_name === 'string' ? c.groom_full_name : ''}
                  fallback={groomFullName}
                  fontFamily={fontFor('groom_full_name')}
                  tag="h3"
                  maxLength={70}
                  className={styles.personFullName}
                  style={
                    {
                      '--fit': calcTextScale(groomFullName, 20, 70, 0.62),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />
                <CanvasEditableText
                  fieldId="groom_parents"
                  value={typeof c.groom_parents === 'string' ? c.groom_parents : ''}
                  fallback={groomParents}
                  fontFamily={fontFor('groom_parents')}
                  tag="p"
                  multiline
                  maxLength={140}
                  className={styles.personParentsText}
                  style={
                    {
                      '--fit': calcTextScale(groomParents, 62, 140, 0.74),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 4 — SAVE THE DATE (1:1 FIGMA 34:143..34:178)
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.savedate = el;
          }}
          data-sage-section="savedate"
          className={styles.sectionWrap}
        >
          <img
            src="/images/sage-lily/cream-rose-sprig.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-left"
            className={styles.saveDateEdgeRoseLeft}
          />

          <div className={styles.sectionInner}>
            <header data-sl-motion="plaque-rise" className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Save The Date</h2>
              <img
                src="/images/sage-lily/sprig-divider.png"
                alt=""
                aria-hidden="true"
                className={styles.sprigWideImg}
              />
            </header>

            <div className={styles.saveDateSpread}>
              {/* 34:146 Kalender + 34:155 Wax Seal + 34:178 Mirrored Calendar Lily Wreath */}
              <div data-sl-motion="portrait-settle" className={styles.calendarPadWrap}>
                <CanvasEditablePhoto
                  fieldId="calendar_mini_photo"
                  bridge={editorBridge}
                  className={styles.calendarMiniPhotoSlot}
                >
                  <img
                    src={calendarMiniPhoto}
                    alt="Momen Spesial"
                    className={styles.archPhotoImg}
                  />
                </CanvasEditablePhoto>

                <img
                  src="/images/sage-lily/calendar-pad.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.calendarPadImg}
                />

                <div className={styles.calendarOverlayContent}>
                  <div className={styles.calendarMonthHeader}>{calendarCells.monthLabel}</div>
                  <div className={styles.calendarWeekdaysGrid}>
                    <span>Sen</span>
                    <span>Sel</span>
                    <span>Rab</span>
                    <span>Kam</span>
                    <span>Jum</span>
                    <span>Sab</span>
                    <span>Min</span>
                  </div>
                  <div className={styles.calendarDaysGrid}>
                    {calendarCells.cells.map((day, idx) => {
                      const isTarget = day === calendarCells.targetDay;
                      return (
                        <div
                          key={idx}
                          className={`${styles.calendarDayCell} ${
                            isTarget ? styles.calendarDayMarked : ''
                          }`}
                        >
                          {day ?? ''}
                          {isTarget && (
                            <img
                              src="/images/sage-lily/mark-tanggal.png"
                              alt=""
                              aria-hidden="true"
                              className={`${styles.calendarHeartMark} ${
                                calendarMarked ? styles.calendarHeartMarkActive : ''
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className={styles.calendarBottomCaption}>
                  <span
                    className={styles.calendarBottomScript}
                    style={
                      {
                        '--fit': calcTextScale(
                          `${brideNickname} ${groomNickname}`,
                          12,
                          44,
                          0.58
                        ),
                      } as React.CSSProperties
                    }
                  >
                    {brideNickname} {groomNickname}
                  </span>
                </div>

                <img
                  src="/images/sage-lily/wax-seal-gold.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.calendarWaxSeal}
                />
                <img
                  src="/images/sage-lily/calendar-lily-wreath.png"
                  alt=""
                  aria-hidden="true"
                  data-sl-motion="bloom-right"
                  style={{ '--sl-d': '200ms' } as React.CSSProperties}
                  className={styles.calendarCornerWreath}
                />
              </div>

              {/* 34:158 CountDown_Frame + 34:166..34:169 4 Countdown Cards */}
              <div data-sl-motion="plaque-rise" className={styles.countdownColumn}>
                <div className={styles.dateBannerPlaque}>
                  <img
                    src="/images/sage-lily/countdown-frame.png"
                    alt=""
                    aria-hidden="true"
                    className={styles.dateBannerBg}
                  />
                  <span
                    className={styles.dateBannerText}
                    style={
                      {
                        '--fit': calcTextScale(formattedDatePlaque, 18, 32, 0.78),
                      } as React.CSSProperties
                    }
                  >
                    {formattedDatePlaque}
                  </span>
                </div>

                <div className={styles.countdownBoxesRow}>
                  <div className={styles.countdownBox}>
                    <span className={styles.countdownNum}>{countdown.days}</span>
                    <span className={styles.countdownUnit}>Hari</span>
                  </div>
                  <div className={styles.countdownBox}>
                    <span className={styles.countdownNum}>
                      {String(countdown.hours).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownUnit}>Jam</span>
                  </div>
                  <div className={styles.countdownBox}>
                    <span className={styles.countdownNum}>
                      {String(countdown.mins).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownUnit}>Menit</span>
                  </div>
                  <div className={styles.countdownBox}>
                    <span className={styles.countdownNum}>
                      {String(countdown.secs).padStart(2, '0')}
                    </span>
                    <span className={styles.countdownUnit}>Detik</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 5 — VENUE ARCHITECTURAL SKETCH & EVENT RUNDOWN
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.venue = el;
          }}
          data-sage-section="venue"
          className={styles.venueSection}
        >
          <img
            src="/images/sage-lily/cream-rose-sprig.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-left"
            style={{ '--sl-d': '40ms' } as React.CSSProperties}
            className={styles.venueEdgeRoseLeft}
          />
          <img
            src="/images/sage-lily/eucalyptus-2.png"
            alt=""
            aria-hidden="true"
            data-sl-motion="bloom-right"
            style={{ '--sl-d': '90ms' } as React.CSSProperties}
            className={styles.venueEdgeLeafRight}
          />
          <img
            src="/images/sage-lily/butterfly-1.png"
            alt=""
            aria-hidden="true"
            className={styles.flutterButterfly}
            style={{ top: '5%', right: '8%', width: '58px' }}
          />

          <div className={styles.sectionInner}>
            <header data-sl-motion="plaque-rise" className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Lokasi &amp; Rangkaian Acara</h2>
              <img
                src="/images/sage-lily/sprig-divider.png"
                alt=""
                aria-hidden="true"
                className={styles.sprigWideImg}
              />
            </header>

            <div className={styles.venueRundownSpread}>
              <div className={styles.venueColumn}>
                <div ref={venueSketchRef} className={styles.venueSketchWrap}>
                  <img
                    src="/images/sage-lily/venue-sketch.png"
                    alt="Ilustrasi Venue"
                    className={styles.venueSketchImg}
                  />
                </div>

                <div data-sl-motion="plaque-rise" className={styles.venueCardBox}>
                  <img
                    src="/images/sage-lily/venue-card.png"
                    alt=""
                    aria-hidden="true"
                    className={styles.venueCardBg}
                  />
                  <img
                    src="/images/sage-lily/couple-lily-57.png"
                    alt=""
                    aria-hidden="true"
                    data-sl-motion="bloom-left"
                    style={{ '--sl-d': '180ms' } as React.CSSProperties}
                    className={styles.venueCardCornerFlower}
                  />
                  <div className={styles.venueCardInner}>
                    <img
                      src="/images/sage-lily/icon-pin.png"
                      alt=""
                      aria-hidden="true"
                      className={styles.venuePinIcon}
                    />
                    <CanvasEditableText
                      fieldId="venue_name"
                      value={typeof c.venue_name === 'string' ? c.venue_name : ''}
                      fallback="Glasshouse Botanical Garden"
                      fontFamily={fontFor('venue_name')}
                      tag="h3"
                      maxLength={70}
                      className={styles.venueNameHeading}
                      style={
                        {
                          '--fit': calcTextScale(
                            str('venue_name', 'Glasshouse Botanical Garden'),
                            28,
                            70,
                            0.72
                          ),
                        } as React.CSSProperties
                      }
                      bridge={editorBridge}
                    />
                    <CanvasEditableText
                      fieldId="venue_address"
                      value={typeof c.venue_address === 'string' ? c.venue_address : ''}
                      fallback="Jl. Taman Bunga Lily No. 18, Dago Atas, Kota Bandung, Jawa Barat"
                      fontFamily={fontFor('venue_address')}
                      tag="p"
                      multiline
                      maxLength={180}
                      className={styles.venueAddressBody}
                      style={
                        {
                          '--fit': calcTextScale(
                            str(
                              'venue_address',
                              'Jl. Taman Bunga Lily No. 18, Dago Atas, Kota Bandung, Jawa Barat'
                            ),
                            85,
                            180,
                            0.76
                          ),
                        } as React.CSSProperties
                      }
                      bridge={editorBridge}
                    />

                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.primaryPlaqueBtn}
                    >
                      <img
                        src="/images/sage-lily/btn-primary.png"
                        alt=""
                        aria-hidden="true"
                        className={styles.plaqueBtnBg}
                      />
                      <MapPin size={15} strokeWidth={1.9} className={styles.plaqueBtnLabel} />
                      <span className={styles.plaqueBtnLabel}>Buka Google Maps</span>
                    </a>
                  </div>
                </div>
              </div>

              <div
                ref={timelineSectionRef}
                data-sl-motion="plaque-rise"
                style={{ '--sl-d': '90ms' } as React.CSSProperties}
                className={styles.rundownCardBox}
              >
                <img
                  src="/images/sage-lily/rundown-card.png"
                  alt=""
                  aria-hidden="true"
                  className={styles.rundownCardBg}
                />
                <img
                  src="/images/sage-lily/couple-lily-58.png"
                  alt=""
                  aria-hidden="true"
                  data-sl-motion="bloom-right"
                  style={{ '--sl-d': '210ms' } as React.CSSProperties}
                  className={styles.rundownBotFlower}
                />

                <div className={styles.rundownInner}>
                  <h3 className={styles.rundownTitle}>Susunan Acara</h3>

                  <div className={styles.timelineList}>
                    <div className={styles.timelineSpineTrack} aria-hidden="true">
                      <div ref={timelineSpineFillRef} className={styles.timelineSpineFill} />
                    </div>

                    {rundownEvents.map((ev) => {
                      const evTitleVal = str(ev.titleId, ev.titleFallback);
                      const evDescVal = str(ev.descId, ev.descFallback);
                      return (
                        <div key={ev.titleId} className={styles.timelineRow}>
                          <div className={styles.timelineIconCircle}>
                            <img src={ev.icon} alt="" />
                          </div>
                          <div className={styles.timelineInfo}>
                            <CanvasEditableText
                              fieldId={ev.timeId}
                              value={typeof c[ev.timeId] === 'string' ? c[ev.timeId] : ''}
                              fallback={ev.timeFallback}
                              fontFamily={fontFor(ev.timeId)}
                              tag="span"
                              maxLength={40}
                              className={styles.timelineTimeTag}
                              bridge={editorBridge}
                            />
                            <CanvasEditableText
                              fieldId={ev.titleId}
                              value={typeof c[ev.titleId] === 'string' ? c[ev.titleId] : ''}
                              fallback={ev.titleFallback}
                              fontFamily={fontFor(ev.titleId)}
                              tag="h3"
                              maxLength={55}
                              className={styles.timelineEventTitle}
                              style={
                                {
                                  '--fit': calcTextScale(evTitleVal, 26, 55, 0.78),
                                } as React.CSSProperties
                              }
                              bridge={editorBridge}
                            />
                            <CanvasEditableText
                              fieldId={ev.descId}
                              value={typeof c[ev.descId] === 'string' ? c[ev.descId] : ''}
                              fallback={ev.descFallback}
                              fontFamily={fontFor(ev.descId)}
                              tag="p"
                              multiline
                              maxLength={150}
                              className={styles.timelineEventDesc}
                              style={
                                {
                                  '--fit': calcTextScale(evDescVal, 85, 150, 0.8),
                                } as React.CSSProperties
                              }
                              bridge={editorBridge}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 6 — KISAH CINTA KAMI (1:1 FIGMA NODE 35:188)
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.story = el;
          }}
          data-sage-section="story"
          className={styles.storySection}
        >
          <div className={styles.storyStageInner}>
            <header data-sl-motion="plaque-rise" className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Kisah Cinta Kami</h2>
              <img
                src="/images/sage-lily/sprig-divider.png"
                alt=""
                aria-hidden="true"
                className={styles.storySprigDivider}
              />
            </header>

            <div className={styles.storyChaptersStack}>
              {storyChapters.map((ch, idx) => {
                const isReversed = idx === 1;
                const chTitleVal = str(ch.titleId, ch.titleFallback);
                const chBodyVal = str(ch.bodyId, ch.bodyFallback);
                const storyScale = calcTextScale(
                  `${chTitleVal} ${chBodyVal}`,
                  132,
                  345,
                  0.6
                );

                return (
                  <div
                    key={ch.titleId}
                    ref={(el) => {
                      storyRowRefs.current[idx] = el;
                    }}
                    className={`${styles.storyChapterRow} ${
                      isReversed ? styles.storyChapterRowReverse : ''
                    }`}
                  >
                    {/* Row-specific Edge Florals from Figma 35:313..35:333 */}
                    {idx === 0 && (
                      <>
                        <img
                          src="/images/sage-lily/eucalyptus-1.png"
                          alt=""
                          aria-hidden="true"
                          data-sl-motion="bloom-right"
                          style={{ '--sl-d': '80ms' } as React.CSSProperties}
                          className={styles.storyRow1EucalyptusRight}
                        />
                        <img
                          src="/images/sage-lily/lily-cluster.png"
                          alt=""
                          aria-hidden="true"
                          data-sl-motion="bloom-right"
                          style={{ '--sl-d': '150ms' } as React.CSSProperties}
                          className={styles.storyRow1LilyRight}
                        />
                      </>
                    )}
                    {idx === 1 && (
                      <img
                        src="/images/sage-lily/calendar-lily-wreath.png"
                        alt=""
                        aria-hidden="true"
                        data-sl-motion="bloom-left"
                        style={{ '--sl-d': '120ms' } as React.CSSProperties}
                        className={styles.storyRow2WreathLeft}
                      />
                    )}
                    {idx === 2 && (
                      <img
                        src="/images/sage-lily/calendar-lily-wreath.png"
                        alt=""
                        aria-hidden="true"
                        data-sl-motion="bloom-right"
                        style={{ '--sl-d': '120ms' } as React.CSSProperties}
                        className={styles.storyRow3WreathRight}
                      />
                    )}

                    {/* Tilted Polaroid Photo Frame (Left on Row 1 & 3, Right on Row 2) */}
                    <div
                      data-sl-motion={isReversed ? 'polaroid-right' : 'polaroid-left'}
                      className={`${styles.storyPolaroidWrap} ${
                        isReversed ? styles.storyPolaroidRight : styles.storyPolaroidLeft
                      }`}
                    >
                      {idx === 0 && (
                        <img
                          src="/images/sage-lily/butterfly-2.png"
                          alt=""
                          aria-hidden="true"
                          className={styles.storyRow1Butterfly}
                        />
                      )}
                      {idx === 1 && (
                        <img
                          src="/images/sage-lily/ribbon-sage.png"
                          alt=""
                          aria-hidden="true"
                          className={styles.storyRibbonTopRight}
                        />
                      )}
                      {idx === 2 && (
                        <img
                          src="/images/sage-lily/ribbon-sage.png"
                          alt=""
                          aria-hidden="true"
                          className={styles.storyRibbonTopLeft}
                        />
                      )}

                      <CanvasEditablePhoto
                        fieldId={ch.photoId}
                        bridge={editorBridge}
                        className={styles.polaroidPhotoSlot}
                      >
                        <img
                          src={ch.photoSrc}
                          alt={chTitleVal}
                          className={styles.archPhotoImg}
                        />
                      </CanvasEditablePhoto>
                      <img
                        src="/images/sage-lily/story-photo-frame.png"
                        alt=""
                        aria-hidden="true"
                        className={`${styles.polaroidFrameOverlay} ${
                          isReversed ? styles.polaroidFrameMirrored : ''
                        }`}
                      />
                    </div>

                    {/* Unstretched Landscape Story_Card (Right on Row 1 & 3, Left on Row 2) */}
                    <div
                      data-sl-motion={isReversed ? 'paper-left' : 'paper-right'}
                      style={{ '--sl-d': '110ms' } as React.CSSProperties}
                      className={`${styles.storyLandscapeCard} ${
                        isReversed ? styles.storyCardAlignLeft : styles.storyCardAlignRight
                      }`}
                    >
                      <img
                        src="/images/sage-lily/story-card-landscape.jpg"
                        alt=""
                        aria-hidden="true"
                        className={`${styles.storyLandscapeCardBg} ${
                          isReversed ? styles.storyLandscapeCardBgMirrored : ''
                        }`}
                      />
                      <img
                        src="/images/sage-lily/mark-tanggal.png"
                        alt=""
                        aria-hidden="true"
                        className={`${styles.storyCardHeartMark} ${
                          isReversed ? styles.storyCardHeartLeft : styles.storyCardHeartRight
                        }`}
                      />

                      <AutoFitBox
                        textKey={`${chTitleVal}|${chBodyVal}`}
                        baseScale={storyScale}
                        minScale={0.46}
                        isEditingInside={
                          editorBridge?.editingFieldId === ch.titleId ||
                          editorBridge?.editingFieldId === ch.bodyId
                        }
                        className={`${styles.storyCardFitInner} ${
                          isReversed
                            ? styles.storyCardFitInnerReversed
                            : styles.storyCardFitInnerNormal
                        }`}
                      >
                        <CanvasEditableText
                          fieldId={ch.titleId}
                          value={typeof c[ch.titleId] === 'string' ? c[ch.titleId] : ''}
                          fallback={ch.titleFallback}
                          fontFamily={fontFor(ch.titleId)}
                          tag="h3"
                          maxLength={65}
                          className={styles.storyChapterTitle}
                          bridge={editorBridge}
                        />
                        <CanvasEditableText
                          fieldId={ch.bodyId}
                          value={typeof c[ch.bodyId] === 'string' ? c[ch.bodyId] : ''}
                          fallback={ch.bodyFallback}
                          fontFamily={fontFor(ch.bodyId)}
                          tag="p"
                          multiline
                          maxLength={280}
                          className={styles.storyChapterBody}
                          bridge={editorBridge}
                        />
                      </AutoFitBox>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 7 — INTERACTIVE DRESSCODE SKETCH & SYNCHRONIZED TORN BAND
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.dresscode = el;
          }}
          data-sage-section="dresscode"
          className={styles.dresscodeBandWrap}
        >
          <div className={styles.dresscodePulpLayer} aria-hidden="true" />
          <div className={styles.dresscodeSageSurface}>
            <div className={styles.dresscodeInnerStage}>
              <div data-sl-motion="plaque-rise" className={styles.dresscodePaperStage}>
                <span className={styles.sectionKicker}>Panduan Busana Tamu</span>
                <h2 className={styles.dresscodeTitle}>Dress Code</h2>
                <p className={styles.dresscodeHint}>
                  Ketuk lingkaran warna di bawah untuk mencoba warna busana
                </p>

                <div className={styles.outfitsHangerStage}>
                  <SageLilyOutfits activeColor={activeSwatch.hex} swayDeg={hangerSway} />
                </div>

                <CanvasEditableText
                  fieldId="dresscode_note"
                  value={typeof c.dresscode_note === 'string' ? c.dresscode_note : ''}
                  fallback="Kami sangat berbahagia apabila Bapak/Ibu/Saudara/i berkenan mengenakan busana bernuansa lembut sesuai palet warna berikut:"
                  fontFamily={fontFor('dresscode_note')}
                  tag="p"
                  multiline
                  maxLength={200}
                  className={styles.dresscodeNoteText}
                  style={
                    {
                      '--fit': calcTextScale(
                        str(
                          'dresscode_note',
                          'Kami sangat berbahagia apabila Bapak/Ibu/Saudara/i berkenan mengenakan busana bernuansa lembut sesuai palet warna berikut:'
                        ),
                        125,
                        200,
                        0.78
                      ),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />

                <div
                  className={styles.swatchRow}
                  role="group"
                  aria-label="Pilihan warna dresscode"
                >
                  {dresscodeSwatches.map((sw, idx) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => {
                        setSelectedSwatchIdx(idx);
                        if (editorBridge) {
                          editorBridge.onSelectField(sw.fieldId);
                        }
                      }}
                      className={`${styles.swatchCircleBtn} ${
                        selectedSwatchIdx === idx ? styles.swatchCircleActive : ''
                      }`}
                      style={{ backgroundColor: sw.hex }}
                      aria-label={sw.label}
                      title={sw.label}
                    >
                      <span className={styles.swatchShineLayer} aria-hidden="true" />
                    </button>
                  ))}
                </div>

                <CanvasEditableText
                  fieldId="dresscode_colors_label"
                  value={
                    typeof c.dresscode_colors_label === 'string'
                      ? c.dresscode_colors_label
                      : ''
                  }
                  fallback="Sage Green • Olive • Soft Blush • Warm Cream • Taupe"
                  fontFamily={fontFor('dresscode_colors_label')}
                  tag="p"
                  maxLength={90}
                  className={styles.swatchActiveLabel}
                  style={
                    {
                      '--fit': calcTextScale(
                        str(
                          'dresscode_colors_label',
                          'Sage Green • Olive • Soft Blush • Warm Cream • Taupe'
                        ),
                        54,
                        90,
                        0.78
                      ),
                    } as React.CSSProperties
                  }
                  bridge={editorBridge}
                />
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 8 — GALERI PREWEDDING (1 ORNATE FRAME + 5 POLAROIDS, 1:1 FIGMA 35:188)
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.gallery = el;
          }}
          data-sage-section="gallery"
          className={styles.gallerySection}
        >
          <div className={styles.galleryStageInner}>
            <header data-sl-motion="plaque-rise" className={styles.galleryHeader}>
              <h2 className={styles.sectionTitle}>Galeri Prewedding</h2>
            </header>

            <div className={styles.galleryCollageCanvas}>
              {/* 6 Interactive Photo Slots (gallery_1 Ornate Frame + gallery_2..gallery_6 Polaroids) */}
              {galleryPhotos.map((item, idx) => (
                <div
                  key={item.id}
                  ref={(el) => {
                    scrapItemRefs.current[idx] = el;
                  }}
                  data-sl-motion={idx % 2 === 0 ? 'polaroid-left' : 'polaroid-right'}
                  style={{ '--sl-d': `${idx * 65}ms` } as React.CSSProperties}
                  className={`${styles.galSlot} ${styles[`galSlot${idx + 1}`]}`}
                >
                  {item.kind === 'coupleOval' ? (
                    <div className={styles.galOrnateOvalCard}>
                      <CanvasEditablePhoto
                        fieldId={item.id}
                        bridge={editorBridge}
                        className={styles.coupleOvalPhotoSlot}
                        onNormalClick={() => setLightboxIdx(idx)}
                      >
                        <img
                          src={item.src}
                          alt={`Prewedding ${idx + 1}`}
                          className={styles.archPhotoImg}
                        />
                      </CanvasEditablePhoto>
                      <img
                        src="/images/sage-lily/couple-frame.png"
                        alt=""
                        aria-hidden="true"
                        className={styles.coupleOvalFrameImg}
                      />
                      <img
                        src="/images/sage-lily/couple-lily-57.png"
                        alt=""
                        aria-hidden="true"
                        className={styles.galOvalFlowerTopLeft}
                      />
                    </div>
                  ) : (
                    <div className={styles.galPolaroidCard}>
                      <CanvasEditablePhoto
                        fieldId={item.id}
                        bridge={editorBridge}
                        className={styles.polaroidPhotoSlot}
                        onNormalClick={() => setLightboxIdx(idx)}
                      >
                        <img
                          src={item.src}
                          alt={`Prewedding ${idx + 1}`}
                          className={styles.archPhotoImg}
                        />
                      </CanvasEditablePhoto>
                      <img
                        src="/images/sage-lily/story-photo-frame.png"
                        alt=""
                        aria-hidden="true"
                        className={styles.polaroidFrameOverlay}
                      />
                    </div>
                  )}
                </div>
              ))}

              {/* 39:348 Top-Right Sage Ribbon on Polaroid 2 */}
              <img
                src="/images/sage-lily/ribbon-sage.png"
                alt=""
                aria-hidden="true"
                className={styles.galRibbonTopRight}
              />

              {/* 39:355 Gold Wedding Rings with Lily */}
              <img
                src="/images/sage-lily/gallery-rings.png"
                alt=""
                aria-hidden="true"
                data-sl-motion="portrait-settle"
                style={{ '--sl-d': '120ms' } as React.CSSProperties}
                className={styles.galRingsCluster}
              />

              {/* 39:373 Tilted Deckle Monogram Card + Green Botanical Wax Seal */}
              <div
                data-sl-motion="plaque-rise"
                style={{ '--sl-d': '150ms' } as React.CSSProperties}
                className={styles.galMonogramCard}
                aria-hidden="true"
              >
                <img
                  src="/images/sage-lily/wish-paper-deckle.png"
                  alt=""
                  className={styles.galMonogramPaperBg}
                />
                <img
                  src="/images/sage-lily/wax-seal-sage.png"
                  alt=""
                  className={styles.galMonogramWaxSeal}
                />
                <span className={styles.galMonoFirst}>{monogramPair[0]}</span>
                <span className={styles.galMonoSecond}>{monogramPair[1]}</span>
              </div>

              {/* 39:377 Left Dove & 39:386 Cream-Rose Bouquet beside Monogram Card */}
              <img
                src="/images/sage-lily/doves-1.png"
                alt=""
                aria-hidden="true"
                className={styles.galDoveMidLeft}
              />
              <img
                src="/images/sage-lily/cream-rose-sprig.png"
                alt=""
                aria-hidden="true"
                data-sl-motion="bloom-left"
                style={{ '--sl-d': '180ms' } as React.CSSProperties}
                className={styles.galRoseMidCenter}
              />

              {/* 39:389 & 39:390 Bottom-Right Pair of Facing Doves */}
              <img
                src="/images/sage-lily/doves-1.png"
                alt=""
                aria-hidden="true"
                className={styles.galDovePairLeft}
              />
              <img
                src="/images/sage-lily/doves-2.png"
                alt=""
                aria-hidden="true"
                className={styles.galDovePairRight}
              />
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 9 — TANDA KASIH, SAGE RSVP CARD, UCAPAN TAMU & SAGE FOOTER
            ========================================================= */}
        <section
          ref={(el) => {
            sectionRefs.current.rsvp = el;
          }}
          data-sage-section="rsvp"
          className={styles.rsvpAndClosingSection}
        >
          <div className={styles.giftRsvpContainer}>
            {/* 39:394..39:407 Tanda Kasih Vintage Filigree Card + Tilted Corner Gift Box */}
            <div data-sl-motion="plaque-rise" className={styles.giftVintageStage}>
              <img
                src="/images/sage-lily/gift-card-vintage.jpg"
                alt=""
                aria-hidden="true"
                className={styles.giftVintageCardBg}
              />
              <img
                src="/images/sage-lily/icon-gift-box.png"
                alt=""
                aria-hidden="true"
                className={styles.giftCornerBoxIllus}
              />

              <AutoFitBox
                textKey={`${str(
                  'gift_intro',
                  'Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila ingin mengirimkan tanda kasih, dapat melalui rekening berikut:'
                )}|${str('bank_name', 'Bank BCA')}|${str(
                  'bank_account_number',
                  '1234567890'
                )}|${str('bank_account_holder', `a.n. ${brideFullName}`)}`}
                baseScale={calcTextScale(
                  `${str(
                    'gift_intro',
                    'Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila ingin mengirimkan tanda kasih, dapat melalui rekening berikut:'
                  )} ${str('bank_name', 'Bank BCA')} ${str(
                    'bank_account_number',
                    '1234567890'
                  )} ${str('bank_account_holder', `a.n. ${brideFullName}`)}`,
                  178,
                  340,
                  0.68
                )}
                minScale={0.5}
                isEditingInside={
                  editorBridge?.editingFieldId === 'gift_intro' ||
                  editorBridge?.editingFieldId === 'bank_name' ||
                  editorBridge?.editingFieldId === 'bank_account_number' ||
                  editorBridge?.editingFieldId === 'bank_account_holder'
                }
                className={styles.giftVintageFitInner}
              >
                <h3 className={styles.giftVintageHeading}>Tanda Kasih</h3>

                <CanvasEditableText
                  fieldId="gift_intro"
                  value={typeof c.gift_intro === 'string' ? c.gift_intro : ''}
                  fallback="Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila ingin mengirimkan tanda kasih, dapat melalui rekening berikut:"
                  fontFamily={fontFor('gift_intro')}
                  tag="p"
                  multiline
                  maxLength={190}
                  className={styles.giftVintageIntro}
                  bridge={editorBridge}
                />

                <div className={styles.giftBankStack}>
                  <CanvasEditableText
                    fieldId="bank_name"
                    value={typeof c.bank_name === 'string' ? c.bank_name : ''}
                    fallback="Bank BCA"
                    fontFamily={fontFor('bank_name')}
                    tag="p"
                    maxLength={40}
                    className={styles.giftVintageBankName}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="bank_account_number"
                    value={
                      typeof c.bank_account_number === 'string'
                        ? c.bank_account_number
                        : ''
                    }
                    fallback="1234567890"
                    fontFamily={fontFor('bank_account_number')}
                    tag="p"
                    maxLength={40}
                    className={styles.giftVintageAccNum}
                    bridge={editorBridge}
                  />
                  <CanvasEditableText
                    fieldId="bank_account_holder"
                    value={
                      typeof c.bank_account_holder === 'string'
                        ? c.bank_account_holder
                        : ''
                    }
                    fallback={`a.n. ${brideFullName}`}
                    fontFamily={fontFor('bank_account_holder')}
                    tag="p"
                    maxLength={70}
                    className={styles.giftVintageAccHolder}
                    bridge={editorBridge}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleCopyBank}
                  className={styles.giftCopyPlaqueBtn}
                >
                  <img
                    src="/images/sage-lily/btn-primary.png"
                    alt=""
                    aria-hidden="true"
                    className={styles.plaqueBtnBg}
                  />
                  <span className={styles.plaqueBtnLabel}>
                    {copiedBank ? 'Nomor Tersalin' : 'Salin Rekening'}
                  </span>
                </button>
              </AutoFitBox>
            </div>

            {/* 39:408 Rounded Sage Paper RSVP Card (natural fluid height, zero image distortion) */}
            <div
              data-sl-motion="plaque-rise"
              style={{ '--sl-d': '80ms' } as React.CSSProperties}
              className={styles.rsvpSageCard}
            >
              <form onSubmit={handleRsvpSubmit} className={styles.rsvpSageForm}>
                <h3 className={styles.rsvpSageHeading}>Konfirmasi Kehadiran</h3>
                <p className={styles.rsvpSageSub}>
                  Mohon konfirmasi kehadiran &amp; tuliskan doa terbaik Anda
                </p>

                <div className={styles.rsvpFieldGroup}>
                  <label className={styles.rsvpSageLabel} htmlFor="sl-rsvp-name">
                    Nama Lengkap
                  </label>
                  <input
                    id="sl-rsvp-name"
                    type="text"
                    required
                    maxLength={80}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Contoh: Budi & Rekan"
                    className={styles.rsvpInput}
                  />
                </div>

                <div className={styles.rsvpFieldGroup}>
                  <span className={styles.rsvpSageLabel}>Kehadiran</span>
                  <div className={styles.rsvpAttendancePills}>
                    {(
                      [
                        { id: 'hadir', label: 'Hadir' },
                        { id: 'tidak_hadir', label: 'Berhalangan' },
                        { id: 'ragu', label: 'Masih Ragu' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRsvpAttendance(opt.id)}
                        className={`${styles.rsvpSageChoiceBtn} ${
                          rsvpAttendance === opt.id ? styles.rsvpSageChoiceBtnActive : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {rsvpAttendance !== 'tidak_hadir' && (
                  <div className={styles.rsvpFieldGroup}>
                    <label className={styles.rsvpSageLabel} htmlFor="sl-rsvp-pax">
                      Jumlah Tamu Hadir
                    </label>
                    <select
                      id="sl-rsvp-pax"
                      value={rsvpPax}
                      onChange={(e) => setRsvpPax(Number(e.target.value))}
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

                <div className={styles.rsvpFieldGroup}>
                  <label className={styles.rsvpSageLabel} htmlFor="sl-rsvp-msg">
                    Ucapan &amp; Doa Restu
                  </label>
                  <textarea
                    id="sl-rsvp-msg"
                    maxLength={400}
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Tuliskan doa dan harapan hangat untuk kedua mempelai..."
                    className={styles.rsvpTextarea}
                  />
                </div>

                <div className={styles.rsvpSubmitWrap}>
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className={styles.rsvpSubmitPlaqueBtn}
                  >
                    <img
                      src="/images/sage-lily/btn-primary.png"
                      alt=""
                      aria-hidden="true"
                      className={styles.plaqueBtnBg}
                    />
                    <span className={styles.plaqueBtnLabel}>
                      {rsvpSubmitting ? 'Mengirim...' : 'Kirim Konfirmasi'}
                    </span>
                  </button>
                </div>

                {rsvpSuccess && (
                  <div className={styles.rsvpSageSuccessBanner}>
                    Terima kasih! Konfirmasi kehadiran dan doa Anda telah tercatat.
                  </div>
                )}
              </form>
            </div>

            {/* 39:415..39:427 Ucapan Tamu — Deckle Cotton Paper + Top-Center Sage Botanical Wax Seal */}
            {wishes.length > 0 && (
              <div className={styles.wishesWallSection}>
                <header data-sl-motion="plaque-rise" className={styles.wishesWallHeader}>
                  <h3 className={styles.sectionTitle}>Ucapan Tamu</h3>
                </header>

                <div className={styles.wishesDeckleGrid}>
                  {wishes.slice(0, 8).map((w, wIdx) => {
                    const msgText =
                      w.message || 'Selamat berbahagia untuk kedua mempelai!';
                    const wishScale = calcTextScale(
                      `${w.guestName} ${msgText}`,
                      115,
                      430,
                      0.64
                    );

                    return (
                      <article
                        key={w.id}
                        data-sl-motion="plaque-rise"
                        style={{ '--sl-d': `${Math.min(wIdx, 5) * 60}ms` } as React.CSSProperties}
                        className={styles.wishDeckleCard}
                      >
                        <img
                          src="/images/sage-lily/wish-paper-deckle.png"
                          alt=""
                          aria-hidden="true"
                          className={styles.wishDeckleBg}
                        />
                        <img
                          src="/images/sage-lily/wax-seal-sage.png"
                          alt=""
                          aria-hidden="true"
                          className={styles.wishTopSageSeal}
                        />

                        <AutoFitBox
                          textKey={`${w.guestName}|${msgText}`}
                          baseScale={wishScale}
                          minScale={0.5}
                          className={styles.wishDeckleInner}
                        >
                          <div className={styles.wishCenteredMeta}>
                            <strong className={styles.wishGuestName}>{w.guestName}</strong>
                            <span className={styles.wishStatusTag}>
                              {w.attendance === 'hadir'
                                ? `Hadir • ${Math.max(1, w.guestCount)} org`
                                : w.attendance === 'tidak_hadir'
                                ? 'Berhalangan'
                                : 'Masih Ragu'}
                            </span>
                          </div>
                          <p className={styles.wishMessageBody}>{msgText}</p>
                        </AutoFitBox>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 39:428 Final Closing Sage Paper Section ("di card terakhir saja yang section sage") */}
          <footer className={styles.closingSageFooter}>
            <div data-sl-motion="plaque-rise" className={styles.closingSageInner}>
              <CanvasEditableText
                fieldId="closing_message"
                value={typeof c.closing_message === 'string' ? c.closing_message : ''}
                fallback="Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Atas kehadiran serta doa baiknya, kami ucapkan terima kasih."
                fontFamily={fontFor('closing_message')}
                tag="p"
                multiline
                maxLength={240}
                className={styles.closingSageMessage}
                style={
                  {
                    '--fit': calcTextScale(
                      str(
                        'closing_message',
                        'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Atas kehadiran serta doa baiknya, kami ucapkan terima kasih.'
                      ),
                      185,
                      260,
                      0.8
                    ),
                  } as React.CSSProperties
                }
                bridge={editorBridge}
              />
              <p className={styles.closingSageSignature}>
                {brideNickname} &amp; {groomNickname}
              </p>
            </div>
          </footer>
        </section>
      </div>

      {/* Full-Screen Gallery Lightbox */}
      {lightboxIdx !== null && galleryPhotos[lightboxIdx] && (
        <div
          className={styles.lightboxBackdrop}
          onClick={() => setLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className={styles.lightboxInner} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className={styles.lightboxCloseBtn}
              aria-label="Tutup foto"
            >
              <X size={18} strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((prev) =>
                  prev === null ? 0 : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
                )
              }
              className={`${styles.lightboxNavBtn} ${styles.lightboxPrev}`}
              aria-label="Foto sebelumnya"
            >
              <ChevronLeft size={20} strokeWidth={2} />
            </button>
            <img
              src={galleryPhotos[lightboxIdx].src}
              alt={`Prewedding ${lightboxIdx + 1}`}
              className={styles.lightboxImg}
            />
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((prev) =>
                  prev === null ? 0 : (prev + 1) % galleryPhotos.length
                )
              }
              className={`${styles.lightboxNavBtn} ${styles.lightboxNext}`}
              aria-label="Foto berikutnya"
            >
              <ChevronRight size={20} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
