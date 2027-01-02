'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Diamond,
  Eye,
  Heart,
  Image as ImageIcon,
  Link2,
  Monitor,
  Music,
  PenLine,
  QrCode,
  RotateCcw,
  Save,
  Smartphone,
  Square,
  Type,
} from 'lucide-react';
import styles from './customize.module.css';
import { useAuth } from '@/contexts/AuthContext';
import { getTemplateById } from '@/data/templates';
import type { TemplateField } from '@/data/templates';
import SakuraGift from '@/app/s/[slug]/templates/SakuraGift';
import VelvetLetter from '@/app/s/[slug]/templates/VelvetLetter';
import SageLily from '@/app/s/[slug]/templates/SageLily';
import MidnightLantern from '@/app/s/[slug]/templates/MidnightLantern';
import GoldenOdyssey from '@/app/s/[slug]/templates/GoldenOdyssey';
import LaPetiteFleuriste from '@/app/s/[slug]/templates/LaPetiteFleuriste';
import defaultMidnightLanternConfig from '@/app/s/[slug]/templates/midnight-lantern-2627/config.json';
import defaultLaPetiteFleuristeConfig from '@/app/s/[slug]/templates/la-petite-fleuriste/config.json';
import ShapedQrCode from '@/components/ShapedQrCode';
import SmartMusicCatchPanel from '@/components/SmartMusicCatchPanel';
import { extractYouTubeVideoId } from '@/lib/midnightLanternAudio';
import type { MusicCatchTrack } from '@/app/api/music/search/route';
import { QR_SHAPE_OPTIONS, type QrShapeId } from '@/lib/shapedQr';
import {
  getTemplateEditorPages,
  type EditorPageGroup,
  type EditorSubsectionGroup,
} from '@/lib/templatePages';
import {
  DEFAULT_PHOTO_FRAME,
  isDefaultPhotoFrame,
  normalizePhotoFrame,
  PhotoFramesProvider,
  type PhotoFrame,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import * as storage from '@/lib/storage';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import {
  compressImageFile,
  isAcceptedImageFile,
  isHeicSignatureFast,
} from '@/lib/imageCompression';
import {
  checkGlobalSlugAvailable,
  fetchCustomerOrderByToken,
  saveCustomerOrderContent,
} from '@/lib/partners';
import { getDisplayHost, getPartnerDisplayHost } from '@/lib/siteUrl';
import type { PartnerCustomerOrderPayload, Site } from '@/types';

const DEFAULT_QR_FG = '#141416';
const DEFAULT_QR_BG = '#FFFFFF';

function ShapeIcon({ id }: { id: QrShapeId }) {
  if (id === 'heart') return <Heart size={16} strokeWidth={1.8} />;
  if (id === 'diamond') return <Diamond size={16} strokeWidth={1.8} />;
  if (id === 'circle') return <Circle size={16} strokeWidth={1.8} />;
  if (id === 'star') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    );
  }
  return <Square size={16} strokeWidth={1.8} rx={id === 'rounded' ? 4 : 0} />;
}

function buildMockSite(
  templateId: string,
  formData: Record<string, any>,
  fieldFonts: Record<string, string>,
  photoFrames: Record<string, PhotoFrame>,
  qrShape: QrShapeId
): Site {
  const template = getTemplateById(templateId);
  const schemeIdx = typeof formData.colorScheme === 'number' ? formData.colorScheme : 0;
  const scheme = template?.colorSchemes[schemeIdx] ?? {
    primary: '#E8547A',
    secondary: '#F4A0B5',
    accent: '#FFD6E7',
    background: '#1A0A0F',
    text: '#FFE8F0',
  };
  return {
    id: 'preview-mock',
    userId: 'preview',
    templateId,
    slug: 'preview',
    customization: { ...formData, fieldFonts, photoFrames },
    colorScheme: scheme,
    font:
      formData.fontFamily ??
      (templateId === 'golden-odyssey' || templateId === 'la-petite-fleuriste'
        ? 'Cormorant Garamond'
        : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
          ? 'Adelora'
          : 'Gilroy'),
    qrConfig: {
      shape: qrShape,
      foreground: DEFAULT_QR_FG,
      background: DEFAULT_QR_BG,
      cornerColor: DEFAULT_QR_FG,
    },
    status: 'published',
    views: 0,
    createdAt: new Date().toISOString(),
  };
}

function LiveTemplatePreview({
  templateId,
  site,
  editorBridge,
}: {
  templateId: string;
  site: Site;
  editorBridge: TemplateEditorBridge;
}) {
  const frames = site.customization?.photoFrames as Record<string, PhotoFrame> | undefined;
  let content: React.ReactNode;
  if (templateId === 'sakura-gift') {
    content = <SakuraGift site={site} editorBridge={editorBridge} />;
  } else if (templateId === 'velvet-letter') {
    content = <VelvetLetter site={site} editorBridge={editorBridge} />;
  } else if (templateId === 'sage-lily') {
    content = <SageLily site={site} editorBridge={editorBridge} />;
  } else if (templateId === 'midnight-lantern-2627') {
    content = <MidnightLantern site={site} editorBridge={editorBridge} />;
  } else if (templateId === 'golden-odyssey') {
    content = <GoldenOdyssey site={site} editorBridge={editorBridge} />;
  } else if (templateId === 'la-petite-fleuriste') {
    content = <LaPetiteFleuriste site={site} editorBridge={editorBridge} />;
  } else {
    const col = site.colorScheme;
    const c = site.customization;
    content = (
      <div
        style={{
          minHeight: '100%',
          background: col.background,
          color: col.text,
          fontFamily: `"${site.font}", sans-serif`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '3rem 1.5rem',
          textAlign: 'center',
        }}
      >
        <p style={{ fontSize: '2.25rem', fontWeight: 700, color: col.primary }}>
          {String(c.recipient_name || c.title || 'Invigift Preview')}
        </p>
      </div>
    );
  }
  return <PhotoFramesProvider frames={frames}>{content}</PhotoFramesProvider>;
}

const isUploadedMedia = (val: unknown): val is string =>
  typeof val === 'string' &&
  val.length > 0 &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/'));

const FONT_OPTIONS = [
  { label: 'Adelora (Editorial Serif)', value: 'Adelora' },
  { label: 'Activists (Storybook Accent)', value: 'Activists' },
  { label: 'Orange Avenue (Classic Verse)', value: 'Orange Avenue' },
  { label: 'Gilroy (Default)', value: 'Gilroy' },
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans' },
  { label: 'DM Sans', value: 'DM Sans' },
  { label: 'Poppins', value: 'Poppins' },
  { label: 'Montserrat', value: 'Montserrat' },
  { label: 'Playfair Display', value: 'Playfair Display' },
  { label: 'Cormorant Garamond', value: 'Cormorant Garamond' },
  { label: 'Lora', value: 'Lora' },
  { label: 'Cinzel', value: 'Cinzel' },
  { label: 'Great Vibes', value: 'Great Vibes' },
  { label: 'Dancing Script', value: 'Dancing Script' },
  { label: 'Pacifico', value: 'Pacifico' },
  { label: 'Sacramento', value: 'Sacramento' },
  { label: 'Caveat', value: 'Caveat' },
  { label: 'Allura', value: 'Allura' },
  { label: 'Bebas Neue', value: 'Bebas Neue' },
  { label: 'Comfortaa', value: 'Comfortaa' },
];

interface FontDropdownProps {
  value: string;
  onChange: (v: string) => void;
  large?: boolean;
  allowGlobalReset?: boolean;
  isOverridden?: boolean;
  globalFontValue?: string;
  resetLabel?: string;
  onResetGlobal?: () => void;
}

function FontDropdown({
  value,
  onChange,
  large = false,
  allowGlobalReset = false,
  isOverridden = false,
  globalFontValue = 'Gilroy',
  resetLabel,
  onResetGlobal,
}: FontDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const current = FONT_OPTIONS.find((f) => f.value === value) ?? {
    label: value,
    value,
  };

  return (
    <div className={styles.fontDropdownRoot} ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${styles.fontDropdownTrigger} ${
          large ? styles.fontDropdownTriggerLarge : ''
        }`}
        style={{ fontFamily: `"${current.value}", var(--font-primary)` }}
        title={current.label}
      >
        <span className={styles.fontDropdownLabel}>
          {allowGlobalReset && !isOverridden ? `${current.value} (Global)` : current.label}
        </span>
        {open ? (
          <ChevronUp size={14} strokeWidth={1.85} />
        ) : (
          <ChevronDown size={14} strokeWidth={1.85} />
        )}
      </button>

      {open && (
        <div className={styles.fontDropdownMenu}>
          {allowGlobalReset && onResetGlobal && (
            <button
              type="button"
              onClick={() => {
                onResetGlobal();
                setOpen(false);
              }}
              className={`${styles.fontDropdownOption} ${
                !isOverridden ? styles.fontDropdownOptionActive : ''
              }`}
              style={{ fontFamily: `"${globalFontValue}", var(--font-primary)` }}
            >
              {resetLabel ?? `Global (${globalFontValue})`}
            </button>
          )}
          {FONT_OPTIONS.map((opt) => {
            const active = allowGlobalReset ? isOverridden && opt.value === value : opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`${styles.fontDropdownOption} ${
                  active ? styles.fontDropdownOptionActive : ''
                }`}
                style={{ fontFamily: `"${opt.value}", var(--font-primary)` }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SlugInput({
  value,
  onChange,
  userId,
  editingSiteId,
  language,
  displayHostOverride,
}: {
  value: string;
  onChange: (v: string) => void;
  userId?: string;
  editingSiteId: string | null;
  language: 'id' | 'en';
  displayHostOverride?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'ok' | 'taken' | 'invalid'>('idle');
  const displayHost = displayHostOverride || getDisplayHost();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  useEffect(() => {
    let mounted = true;
    const v = value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (v !== value) {
      onChange(v);
      return;
    }
    if (!v) {
      setStatus('idle');
      return;
    }
    if (v.length < 3) {
      setStatus('invalid');
      return;
    }

    const timer = setTimeout(async () => {
      const available = await checkGlobalSlugAvailable(v, editingSiteId);
      if (!mounted) return;
      if (available) {
        setStatus('ok');
        return;
      }
      let existing = storage.getSiteBySlug(v);
      if (!existing && storage.isCloud()) {
        existing = await storage.syncSiteBySlugFromCloud(v);
      }
      if (!mounted) return;
      if (existing && ((userId && existing.userId === userId && !editingSiteId) || existing.id === editingSiteId)) {
        setStatus('ok');
      } else {
        setStatus('taken');
      }
    }, 320);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [value, userId, editingSiteId, onChange]);

  const statusText: Record<string, { text: string; color: string }> = {
    idle: { text: '', color: 'var(--text-muted)' },
    ok: {
      text: tr('Tautan tersedia', 'Link is available'),
      color: 'var(--success)',
    },
    taken: {
      text: tr('Tautan sudah dipakai pengguna lain', 'Link is already taken'),
      color: 'var(--error)',
    },
    invalid: {
      text: tr(
        'Minimal 3 karakter (huruf kecil, angka, atau strip)',
        'Minimum 3 characters (lowercase letters, numbers, or hyphens)'
      ),
      color: 'var(--warning)',
    },
  };

  return (
    <div className={styles.slugFieldWrap}>
      <label className={styles.label} htmlFor="custom-slug-input">
        {tr('URL Hadiah Anda', 'Your Gift URL')}
      </label>
      <div
        className={`${styles.slugBox} ${
          status === 'ok'
            ? styles.slugBoxOk
            : status === 'taken'
            ? styles.slugBoxTaken
            : ''
        }`}
      >
        <span className={styles.slugPrefix}>{displayHost}/s/</span>
        <input
          id="custom-slug-input"
          type="text"
          className={styles.slugInput}
          value={value}
          onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
          placeholder={tr('nama-tautan-anda', 'your-custom-link')}
          maxLength={40}
        />
      </div>
      {statusText[status].text && (
        <p
          style={{
            margin: '0.35rem 0 0',
            fontSize: '0.75rem',
            color: statusText[status].color,
            fontWeight: 600,
          }}
        >
          {statusText[status].text}
        </p>
      )}
    </div>
  );
}

type EditorTabId = 'content' | 'qr' | 'link';
type MobileSheetState = 'collapsed' | 'half' | 'expanded';

function CustomizeInner() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const templateId = params.templateId as string;
  const editSiteId = searchParams.get('siteId');
  const partnerToken = (searchParams.get('partnerToken') || '').trim();
  const isPartnerCustomer = partnerToken.length > 0;
  const { user, partner, loading, language } = useAuth();

  const [partnerCustomerSession, setPartnerCustomerSession] =
    useState<PartnerCustomerOrderPayload | null>(null);
  const [partnerSessionLoading, setPartnerSessionLoading] = useState<boolean>(isPartnerCustomer);
  const [partnerSessionError, setPartnerSessionError] = useState<string | null>(null);

  const template = getTemplateById(templateId);
  const fields: TemplateField[] = useMemo(() => template?.fields ?? [], [template]);

  const pages: EditorPageGroup[] = useMemo(
    () => getTemplateEditorPages(templateId, fields),
    [templateId, fields]
  );

  const fieldsById = useMemo(() => {
    const map = new Map<string, TemplateField>();
    fields.forEach((f) => map.set(f.id, f));
    return map;
  }, [fields]);

  const fieldLocationMap = useMemo(() => {
    const map = new Map<string, { pageId: string; subId: string; slideIndex?: number }>();
    pages.forEach((p) => {
      p.subsections.forEach((sub) => {
        sub.fieldIds.forEach((fid) => {
          map.set(fid, { pageId: p.id, subId: sub.id, slideIndex: sub.slideIndex });
        });
      });
    });
    return map;
  }, [pages]);

  const [existingSiteRecord, setExistingSiteRecord] = useState<Site | null>(null);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [fieldFonts, setFieldFonts] = useState<Record<string, string>>({});
  const [photoFrames, setPhotoFrames] = useState<Record<string, PhotoFrame>>({});
  const [slug, setSlug] = useState('');
  const [qrShape, setQrShape] = useState<QrShapeId>('rounded');

  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<EditorTabId>('content');

  const [activePageId, setActivePageId] = useState<string>(() => pages[0]?.id ?? 'intro');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [openPages, setOpenPages] = useState<Record<string, boolean>>(() =>
    pages[0] ? { [pages[0].id]: true } : {}
  );
  const [openSubsections, setOpenSubsections] = useState<Record<string, boolean>>({});
  const [isGlobalFontOpen, setIsGlobalFontOpen] = useState<boolean>(true);
  const [isMobileGlobalFontOpen, setIsMobileGlobalFontOpen] = useState<boolean>(false);
  const [mobileSheetState, setMobileSheetState] = useState<MobileSheetState>('half');
  const [dragSheetHeight, setDragSheetHeight] = useState<number | null>(null);
  const [mobileScrollThumb, setMobileScrollThumb] = useState<{
    top: number;
    height: number;
    visible: boolean;
  }>({ top: 8, height: 44, visible: false });

  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [adjustingPhotoFieldId, setAdjustingPhotoFieldId] = useState<string | null>(null);
  const [focusRequestSeq, setFocusRequestSeq] = useState<number>(0);
  const lastSidebarFocusRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });

  const [saving, setSaving] = useState(false);
  const [uploadingFields, setUploadingFields] = useState<
    Record<string, 'converting' | 'uploading'>
  >({});
  const [draggingFieldId, setDraggingFieldId] = useState<string | null>(null);

  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const uploadTokenRef = useRef<Record<string, number>>({});
  const mobileSheetRef = useRef<HTMLElement | null>(null);
  const sheetDragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    didDrag: boolean;
  } | null>(null);
  const suppressTabClickRef = useRef<boolean>(false);
  const wheelCooldownRef = useRef<number>(0);
  const scrollHideTimerRef = useRef<number | null>(null);
  const sheetBeforePhotoAdjustRef = useRef<MobileSheetState | null>(null);

  useEffect(() => {
    return () => {
      if (scrollHideTimerRef.current !== null) {
        window.clearTimeout(scrollHideTimerRef.current);
      }
    };
  }, []);

  const handleCanvasScrollCapture = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (
        typeof window !== 'undefined' &&
        window.innerWidth > 900 &&
        previewDevice !== 'mobile'
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
    if (!target || typeof target.scrollHeight !== 'number') return;

    const { scrollTop, scrollHeight, clientHeight } = target;
    if (scrollHeight <= clientHeight + 4 || clientHeight <= 0) return;

    const trackPad = 8;
    const usableTrack = Math.max(40, clientHeight - trackPad * 2);
    const ratio = clientHeight / scrollHeight;
    const thumbHeight = Math.max(
      30,
      Math.min(Math.round(usableTrack * 0.78), Math.round(usableTrack * ratio))
    );
    const maxScroll = Math.max(1, scrollHeight - clientHeight);
    const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
    const thumbTop = Math.round(trackPad + progress * (usableTrack - thumbHeight));

    setMobileScrollThumb({ top: thumbTop, height: thumbHeight, visible: true });

    if (scrollHideTimerRef.current !== null) {
      window.clearTimeout(scrollHideTimerRef.current);
    }
      scrollHideTimerRef.current = window.setTimeout(() => {
        setMobileScrollThumb((prev) => ({ ...prev, visible: false }));
        scrollHideTimerRef.current = null;
      }, 720);
    },
    [previewDevice]
  );

  const getMobileSnapStops = useCallback(() => {
    const bodyHeight =
      mobileSheetRef.current?.parentElement?.clientHeight ??
      (typeof window !== 'undefined' ? window.innerHeight - 52 : 700);
    const down = 90;
    const mid = Math.round(bodyHeight * 0.48);
    const top = Math.max(mid + 80, bodyHeight - 6);
    return { down, mid, top };
  }, []);

  const handleSheetPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const fallbackMid = getMobileSnapStops().mid;
      const currentH =
        mobileSheetRef.current?.getBoundingClientRect().height ?? fallbackMid;
      sheetDragRef.current = {
        pointerId: e.pointerId,
        startY: e.clientY,
        startHeight: currentH,
        lastY: e.clientY,
        lastTime: performance.now(),
        velocityY: 0,
        didDrag: false,
      };
    },
    [getMobileSnapStops]
  );

  const handleSheetPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = sheetDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;

      const deltaFromStart = drag.startY - e.clientY;
      if (!drag.didDrag) {
        if (Math.abs(deltaFromStart) < 5) return;
        drag.didDrag = true;
        suppressTabClickRef.current = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      const instantVy = (drag.lastY - e.clientY) / dt;
      drag.velocityY = drag.velocityY * 0.35 + instantVy * 0.65;
      drag.lastY = e.clientY;
      drag.lastTime = now;

      const { down, top } = getMobileSnapStops();
      const rawH = drag.startHeight + deltaFromStart;
      const clampedH = Math.max(down, Math.min(top, rawH));
      setDragSheetHeight(clampedH);
    },
    [getMobileSnapStops]
  );

  const handleSheetPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = sheetDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      sheetDragRef.current = null;

      if (!drag.didDrag) {
        setDragSheetHeight(null);
        return;
      }

      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}

      window.setTimeout(() => {
        suppressTabClickRef.current = false;
      }, 60);

      const { down, mid, top } = getMobileSnapStops();
      const currentH = Math.max(
        down,
        Math.min(top, drag.startHeight + (drag.startY - e.clientY))
      );
      const projected = currentH + drag.velocityY * 165;

      const distDown = Math.abs(projected - down);
      const distMid = Math.abs(projected - mid);
      const distTop = Math.abs(projected - top);

      let nextState: MobileSheetState = 'half';
      if (distTop <= distMid && distTop <= distDown) {
        nextState = 'expanded';
      } else if (distDown <= distMid && distDown <= distTop) {
        nextState = 'collapsed';
      } else {
        nextState = 'half';
      }

      setDragSheetHeight(null);
      setMobileSheetState(nextState);
    },
    [getMobileSnapStops]
  );

  const handleSheetHandleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) < 10) return;
    const now = performance.now();
    if (now - wheelCooldownRef.current < 220) return;
    wheelCooldownRef.current = now;

    if (e.deltaY < 0) {
      setMobileSheetState((prev) =>
        prev === 'collapsed' ? 'half' : 'expanded'
      );
    } else {
      setMobileSheetState((prev) =>
        prev === 'expanded' ? 'half' : 'collapsed'
      );
    }
  }, []);

  // Ensure activePageId stays valid when templateId changes
  useEffect(() => {
    if (pages.length > 0 && !pages.some((p) => p.id === activePageId)) {
      setActivePageId(pages[0].id);
      setOpenPages({ [pages[0].id]: true });
    }
  }, [pages, activePageId]);

  // Preload all Google Fonts weights once so both dropdowns & canvas overrides render immediately
  useEffect(() => {
    const toLoad = FONT_OPTIONS.map((f) => f.value).filter(
      (f) => f !== 'Gilroy' && f !== 'Adelora' && f !== 'Orange Avenue' && f !== 'Activists'
    );
    const paramsStr = toLoad
      .map(
        (f) =>
          `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400`
      )
      .join('&');
    const id = 'invigift-editor-all-fonts';
    if (!document.getElementById(id) && paramsStr) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?${paramsStr}&display=swap`;
      document.head.appendChild(link);
    }
  }, []);

  // Also load any custom font stored in an existing site not in FONT_OPTIONS
  useEffect(() => {
    const fontsInUse = new Set<string>();
    const globalFont = formData.fontFamily ?? 'Gilroy';
    fontsInUse.add(globalFont);
    Object.values(fieldFonts).forEach((f) => {
      if (f) fontsInUse.add(f);
    });

    const extraFonts = Array.from(fontsInUse).filter(
      (f) =>
        !['serif', 'sans-serif', 'monospace', 'Gilroy', 'Outfit', 'Adelora', 'Orange Avenue', 'Activists'].includes(f) &&
        !FONT_OPTIONS.some((opt) => opt.value === f)
    );
    if (extraFonts.length === 0) return;

    const familyParams = extraFonts
      .map(
        (f) =>
          `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400`
      )
      .join('&');

    const linkId = 'invigift-dynamic-extra-fonts';
    let link = document.getElementById(linkId) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = `https://fonts.googleapis.com/css2?${familyParams}&display=swap`;
  }, [formData.fontFamily, fieldFonts]);

  // Auth guard (bypassed when editing via valid B2B customer partnerToken)
  useEffect(() => {
    if (isPartnerCustomer) return;
    if (!loading && !user) {
      const target = editSiteId
        ? `/customize/${templateId}?siteId=${editSiteId}`
        : `/customize/${templateId}`;
      router.push(`/auth/login?next=${encodeURIComponent(target)}`);
    }
  }, [user, loading, router, templateId, editSiteId, isPartnerCustomer]);

  // Hydrate B2B Customer self-fill session via partnerToken (no login required)
  useEffect(() => {
    if (!isPartnerCustomer) return;
    let active = true;

    const loadPartnerOrder = async () => {
      setPartnerSessionLoading(true);
      setPartnerSessionError(null);
      const payload = await fetchCustomerOrderByToken(partnerToken);
      if (!active) return;

      if (!payload) {
        setPartnerSessionError('Tautan pengisian pesanan tidak ditemukan atau sudah tidak berlaku.');
        setPartnerSessionLoading(false);
        return;
      }

      if (payload.site.status === 'published' || payload.order.status === 'activated') {
        router.replace(`/p/${encodeURIComponent(partnerToken)}`);
        return;
      }

      setPartnerCustomerSession(payload);
      setExistingSiteRecord(payload.site);

      const defaultFont =
        templateId === 'golden-odyssey' || templateId === 'la-petite-fleuriste'
          ? 'Cormorant Garamond'
          : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
            ? 'Adelora'
            : 'Gilroy';
      const initial: Record<string, any> = { colorScheme: 0, fontFamily: defaultFont };
      fields.forEach((f) => {
        initial[f.id] = '';
      });

      const custom = (payload.site.customization || {}) as Record<string, any>;
      const sameTemplate = payload.site.templateId === templateId;
      const matchedSchemeIdx = sameTemplate
        ? template?.colorSchemes.findIndex(
            (s) => s.primary.toLowerCase() === payload.site.colorScheme?.primary?.toLowerCase()
          )
        : 0;

      Object.assign(initial, custom, {
        colorScheme:
          matchedSchemeIdx !== undefined && matchedSchemeIdx >= 0 ? matchedSchemeIdx : 0,
        fontFamily: sameTemplate ? payload.site.font || defaultFont : defaultFont,
      });

      setSlug(payload.site.slug);
      setFieldFonts(sameTemplate ? (custom.fieldFonts as Record<string, string>) || {} : {});
      setPhotoFrames(sameTemplate ? (custom.photoFrames as Record<string, PhotoFrame>) || {} : {});
      if (
        payload.site.qrConfig?.shape &&
        QR_SHAPE_OPTIONS.some((s) => s.id === payload.site.qrConfig.shape)
      ) {
        setQrShape(payload.site.qrConfig.shape as QrShapeId);
      }

      // Restore unsaved local edits for this specific token + template if present
      try {
        const localDraftRaw = localStorage.getItem(`draft_partner_${partnerToken}_${templateId}`);
        if (localDraftRaw) {
          const saved = JSON.parse(localDraftRaw);
          Object.keys(saved).forEach((k) => {
            if (saved[k] === '__base64_photo__' || saved[k] === '__base64_audio__') {
              delete saved[k];
            }
          });
          Object.assign(initial, saved);
          if (saved.slug) setSlug(saved.slug);
          if (saved.qrShape && QR_SHAPE_OPTIONS.some((s) => s.id === saved.qrShape)) {
            setQrShape(saved.qrShape as QrShapeId);
          }
          if (saved.fieldFonts) setFieldFonts(saved.fieldFonts);
          if (saved.photoFrames) setPhotoFrames(saved.photoFrames);
        }
      } catch {}

      setFormData(initial);
      setPartnerSessionLoading(false);
    };

    void loadPartnerOrder();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPartnerCustomer, partnerToken, templateId]);

  // Initialize form from existing site (edit mode) or localStorage draft
  useEffect(() => {
    if (isPartnerCustomer || !user) return;
    let active = true;

    const initForm = async () => {
      const defaultFont =
        templateId === 'golden-odyssey' || templateId === 'la-petite-fleuriste'
          ? 'Cormorant Garamond'
          : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
            ? 'Adelora'
            : 'Gilroy';
      const initial: Record<string, any> = { colorScheme: 0, fontFamily: defaultFont };
      fields.forEach((f) => {
        initial[f.id] = '';
      });

      if (editSiteId) {
        let found = storage.getSiteById(editSiteId);
        if (!found && storage.isCloud()) {
          found = await storage.syncSiteByIdFromCloud(editSiteId);
        }
        if (active && found && found.userId === user.id) {
          setExistingSiteRecord(found);
          const custom = (found.customization || {}) as Record<string, any>;
          const matchedSchemeIdx = template?.colorSchemes.findIndex(
            (s) => s.primary.toLowerCase() === found!.colorScheme?.primary?.toLowerCase()
          );
          Object.assign(initial, custom, {
            colorScheme:
              matchedSchemeIdx !== undefined && matchedSchemeIdx >= 0 ? matchedSchemeIdx : 0,
            fontFamily: found.font || defaultFont,
          });
          setFormData(initial);
          setSlug(found.slug);
          setFieldFonts((custom.fieldFonts as Record<string, string>) || {});
          setPhotoFrames((custom.photoFrames as Record<string, PhotoFrame>) || {});
          if (
            found.qrConfig?.shape &&
            QR_SHAPE_OPTIONS.some((s) => s.id === found!.qrConfig.shape)
          ) {
            setQrShape(found.qrConfig.shape as QrShapeId);
          }
          return;
        }
      }

      try {
        const raw = localStorage.getItem(`draft_${templateId}`);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.userId && saved.userId !== user.id) {
            localStorage.removeItem(`draft_${templateId}`);
            sessionStorage.removeItem(`media_${templateId}`);
          } else {
            Object.keys(saved).forEach((k) => {
              if (saved[k] === '__base64_photo__' || saved[k] === '__base64_audio__') {
                delete saved[k];
              }
            });
            Object.assign(initial, saved);
            if (saved.slug) setSlug(saved.slug);
            if (
              saved.qrShape &&
              QR_SHAPE_OPTIONS.some((s) => s.id === saved.qrShape)
            ) {
              setQrShape(saved.qrShape as QrShapeId);
            }
            if (saved.fieldFonts) setFieldFonts(saved.fieldFonts);
            if (saved.photoFrames) setPhotoFrames(saved.photoFrames);
          }
        }
      } catch {}

      if (active) setFormData(initial);
    };

    initForm();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, editSiteId, user?.id]);

  // Auto-save local draft for new sites (or active B2B customer token drafts)
  useEffect(() => {
    if ((!isPartnerCustomer && editSiteId) || Object.keys(formData).length === 0) return;
    const draftKey = isPartnerCustomer
      ? `draft_partner_${partnerToken}_${templateId}`
      : `draft_${templateId}`;
    const timer = setTimeout(() => {
      const toSave: Record<string, any> = {
        ...formData,
        slug,
        qrShape,
        fieldFonts,
        photoFrames,
        userId: user?.id,
      };
      for (const f of storage.MEDIA_FIELDS) {
        if (String(toSave[f] ?? '').startsWith('data:')) {
          toSave[f] =
            f === 'song' || f === 'audio' ? '__base64_audio__' : '__base64_photo__';
        }
      }
      try {
        localStorage.setItem(draftKey, JSON.stringify(toSave));
      } catch {}
    }, 800);
    return () => clearTimeout(timer);
  }, [
    formData,
    slug,
    qrShape,
    fieldFonts,
    photoFrames,
    templateId,
    editSiteId,
    user?.id,
    isPartnerCustomer,
    partnerToken,
  ]);

  const tr = useCallback(
    (id: string, en: string) => (language === 'id' ? id : en),
    [language]
  );

  const handleChange = useCallback((fieldId: string, value: any) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
  }, []);

  const setFieldFont = useCallback((fieldId: string, font: string) => {
    setFieldFonts((prev) => ({ ...prev, [fieldId]: font }));
  }, []);

  const clearFieldFont = useCallback((fieldId: string) => {
    setFieldFonts((prev) => {
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }, []);

  const handleChangePhotoFrame = useCallback((fieldId: string, frame: PhotoFrame) => {
    const normalized = normalizePhotoFrame(frame);
    setPhotoFrames((prev) => {
      if (isDefaultPhotoFrame(normalized)) {
        if (!(fieldId in prev)) return prev;
        const next = { ...prev };
        delete next[fieldId];
        return next;
      }
      return { ...prev, [fieldId]: normalized };
    });
  }, []);

  const resetPhotoFrame = useCallback((fieldId: string) => {
    setPhotoFrames((prev) => {
      if (!(fieldId in prev)) return prev;
      const next = { ...prev };
      delete next[fieldId];
      return next;
    });
  }, []);

  const setFieldUploadStage = useCallback(
    (fieldId: string, stage: 'converting' | 'uploading' | null) => {
      setUploadingFields((prev) => {
        if (stage === null) {
          if (!(fieldId in prev)) return prev;
          const next = { ...prev };
          delete next[fieldId];
          return next;
        }
        if (prev[fieldId] === stage) return prev;
        return { ...prev, [fieldId]: stage };
      });
    },
    []
  );

  const activeUploadCount = Object.keys(uploadingFields).length;

  const handleFile = useCallback(
    async (fieldId: string, rawFile: File | null) => {
      if (!rawFile) return;

      const isAudioField = fieldsById.get(fieldId)?.type === 'audio';
      const maxSizeMb = isAudioField ? 10 : 25;
      if (rawFile.size > maxSizeMb * 1024 * 1024) {
        alert(
          tr(
            `Ukuran file maksimal ${maxSizeMb}MB.`,
            `Maximum file size is ${maxSizeMb}MB.`
          )
        );
        return;
      }

      const isImage = !isAudioField && isAcceptedImageFile(rawFile);
      if (!isAudioField && !isImage) {
        alert(
          tr(
            'Format file tidak didukung. Gunakan foto JPG, PNG, atau WebP.',
            'Unsupported file format. Please use JPG, PNG, or WebP photos.'
          )
        );
        return;
      }

      const token = (uploadTokenRef.current[fieldId] ?? 0) + 1;
      uploadTokenRef.current[fieldId] = token;
      const isCurrentJob = () => uploadTokenRef.current[fieldId] === token;

      const isHeic = isImage && isHeicSignatureFast(rawFile);
      setFieldUploadStage(fieldId, isHeic ? 'converting' : 'uploading');

      let file: File = rawFile;
      if (isImage) {
        try {
          file = await compressImageFile(rawFile, 1280, 0.8);
          if (!isCurrentJob()) return;
          setFieldUploadStage(fieldId, 'uploading');
        } catch (err) {
          if (!isCurrentJob()) return;
          setFieldUploadStage(fieldId, null);
          const msg =
            err instanceof Error && err.message
              ? err.message
              : tr(
                  'Gagal mengonversi foto ke JPG. Coba pilih foto lain.',
                  'Failed to convert photo to JPG. Please try another image.'
                );
          alert(msg);
          return;
        }
      }

      if (isSupabaseConfigured && (user || isPartnerCustomer)) {
        // Primary storage (production Cloudflare Workers): Cloudflare R2 via /api/media/upload.
        // Skip on localhost because initOpenNextCloudflareForDev() only writes to local Miniflare
        // disk while emitting https://media.invigift.biz.id/... URLs (which 404).
        const isLocalDevHost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' ||
            window.location.hostname.endsWith('.localhost') ||
            window.location.hostname === '127.0.0.1' ||
            window.location.hostname === '::1');

        if (!isLocalDevHost) {
          try {
            let authHeaders: Record<string, string> | null = null;
            if (isPartnerCustomer) {
              authHeaders = { 'x-partner-token': partnerToken };
            } else {
              const { data: sessionData } = await supabase.auth.getSession();
              const accessToken = sessionData.session?.access_token;
              if (accessToken) {
                authHeaders = { Authorization: `Bearer ${accessToken}` };
              }
            }

            if (authHeaders) {
              const fd = new FormData();
              fd.append('file', file, file.name || (isAudioField ? 'audio.mp3' : 'photo.jpg'));
              const r2Res = await fetch('/api/media/upload', {
                method: 'POST',
                headers: authHeaders,
                body: fd,
              });
              if (!isCurrentJob()) return;
              if (r2Res.ok) {
                const r2Data = (await r2Res.json()) as { url?: string };
                if (r2Data.url) {
                  handleChange(fieldId, r2Data.url);
                  if (isImage) resetPhotoFrame(fieldId);
                  setFieldUploadStage(fieldId, null);
                  return;
                }
              } else {
                console.warn('[Storage] Cloudflare R2 upload unavailable, falling back to Supabase:', r2Res.status);
              }
            }
          } catch (r2Err) {
            console.warn('[Storage] Cloudflare R2 upload error, falling back to Supabase:', r2Err);
          }
        }

        // Secondary fallback: Supabase Storage ('site-media')
        try {
          const fileExt =
            file.type === 'image/jpeg'
              ? 'jpg'
              : file.type === 'image/png'
              ? 'png'
              : file.name.split('.').pop()?.toLowerCase() || (isAudioField ? 'mp3' : 'jpg');
          const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
          const filePath = isPartnerCustomer
            ? `partner-orders/${partnerToken}/${fileName}`
            : `${user!.id}/${fileName}`;

          const { error: uploadError } = await supabase.storage
            .from('site-media')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: false,
              contentType: file.type || (isAudioField ? 'audio/mpeg' : 'image/jpeg'),
            });

          if (!isCurrentJob()) return;

          if (!uploadError) {
            const { data } = supabase.storage.from('site-media').getPublicUrl(filePath);
            handleChange(fieldId, data.publicUrl);
            if (isImage) resetPhotoFrame(fieldId);
            setFieldUploadStage(fieldId, null);
            return;
          }
          console.warn('[Storage] Supabase upload fallback to local base64:', uploadError.message);
        } catch (err) {
          console.warn('[Storage] Supabase upload error:', err);
        }
      }

      if (!isCurrentJob()) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        if (!isCurrentJob()) return;
        handleChange(fieldId, e.target?.result);
        if (isImage) resetPhotoFrame(fieldId);
        setFieldUploadStage(fieldId, null);
      };
      reader.onerror = () => {
        if (!isCurrentJob()) return;
        setFieldUploadStage(fieldId, null);
      };
      reader.readAsDataURL(file);
    },
    [
      fieldsById,
      handleChange,
      resetPhotoFrame,
      setFieldUploadStage,
      tr,
      user,
      isPartnerCustomer,
      partnerToken,
    ]
  );

  // Auto-expand parent Page/Subsection and auto-scroll directly to the selected field card
  const selectAndScrollToField = useCallback(
    (fieldId: string) => {
      setSelectedFieldId(fieldId);
      setAdjustingPhotoFieldId((curr) => (curr === fieldId ? curr : null));
      setActiveSection('content');

      if (typeof window !== 'undefined') {
        if (window.innerWidth > 900 && isSidebarCollapsed) {
          setIsSidebarCollapsed(false);
        } else if (window.innerWidth <= 900 && mobileSheetState === 'collapsed') {
          setMobileSheetState('half');
        }
      }

      const loc = fieldLocationMap.get(fieldId);
      if (loc) {
        setActivePageId(loc.pageId);
        setOpenPages((prev) => ({ ...prev, [loc.pageId]: true }));
        setOpenSubsections((prev) => ({ ...prev, [loc.subId]: true }));
        if (typeof loc.slideIndex === 'number') {
          setActiveSlideIndex(loc.slideIndex);
        }
      }

      setTimeout(() => {
        const candidates = document.querySelectorAll<HTMLElement>(
          `[data-editor-field="${fieldId}"]`
        );
        candidates.forEach((el) => {
          if (el.getClientRects().length > 0) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        });
      }, 95);
    },
    [fieldLocationMap, isSidebarCollapsed, mobileSheetState]
  );

  const triggerPhotoOrAudioUpload = useCallback(
    (fieldId: string) => {
      selectAndScrollToField(fieldId);
      const inputEl = fileInputRefs.current[fieldId];
      if (inputEl) {
        inputEl.click();
      }
    },
    [selectAndScrollToField]
  );

  const startPhotoAdjust = useCallback(
    (fieldId: string) => {
      setEditingFieldId(null);
      setSelectedFieldId(fieldId);
      setAdjustingPhotoFieldId((prev) => {
        if (!prev && typeof window !== 'undefined' && window.innerWidth <= 900) {
          sheetBeforePhotoAdjustRef.current = mobileSheetState;
        }
        return fieldId;
      });
    },
    [mobileSheetState]
  );

  const endPhotoAdjust = useCallback(() => {
    setAdjustingPhotoFieldId(null);
    if (sheetBeforePhotoAdjustRef.current !== null) {
      setMobileSheetState(sheetBeforePhotoAdjustRef.current);
      sheetBeforePhotoAdjustRef.current = null;
    }
  }, []);

  // Close floating photo control bar on Esc / Enter or tap/click outside the bar & edited photo
  useEffect(() => {
    if (!adjustingPhotoFieldId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        endPhotoAdjust();
      }
    };

    const onPointerDownCapture = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-photo-adjust-bar="1"]')) return;
      if (target.closest(`[data-canvas-field="${adjustingPhotoFieldId}"]`)) return;
      endPhotoAdjust();
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDownCapture, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDownCapture, true);
    };
  }, [adjustingPhotoFieldId, endPhotoAdjust]);

  const focusFieldFromSidebar = useCallback(
    (fieldId: string) => {
      const now = Date.now();
      const key = `field:${fieldId}`;
      if (lastSidebarFocusRef.current.key === key && now - lastSidebarFocusRef.current.at < 140) {
        return;
      }
      lastSidebarFocusRef.current = { key, at: now };

      setSelectedFieldId(fieldId);
      const loc = fieldLocationMap.get(fieldId);
      if (loc) {
        setActivePageId(loc.pageId);
        if (typeof loc.slideIndex === 'number') {
          setActiveSlideIndex(loc.slideIndex);
        }
      }
      setFocusRequestSeq((n) => n + 1);
    },
    [fieldLocationMap]
  );

  const focusPageFromSidebar = useCallback(
    (pageId: string, opts?: { fieldId?: string | null; slideIndex?: number }) => {
      const now = Date.now();
      const key = `page:${pageId}:${opts?.fieldId ?? ''}:${opts?.slideIndex ?? ''}`;
      if (lastSidebarFocusRef.current.key === key && now - lastSidebarFocusRef.current.at < 140) {
        return;
      }
      lastSidebarFocusRef.current = { key, at: now };

      setActivePageId(pageId);
      if (opts && 'fieldId' in opts) {
        setSelectedFieldId(opts.fieldId ?? null);
      } else {
        setSelectedFieldId(null);
      }
      if (typeof opts?.slideIndex === 'number') {
        setActiveSlideIndex(opts.slideIndex);
      }
      setFocusRequestSeq((n) => n + 1);
    },
    []
  );

  const editorBridge: TemplateEditorBridge = useMemo(
    () => ({
      activePageId,
      activeSlideIndex,
      selectedFieldId,
      editingFieldId,
      focusRequestSeq,
      photoFrames,
      adjustingPhotoFieldId,
      onSelectField: (fid: string) => {
        selectAndScrollToField(fid);
      },
      onStartInlineEdit: (fid: string) => {
        endPhotoAdjust();
        setEditingFieldId(fid);
      },
      onEndInlineEdit: () => {
        setEditingFieldId(null);
      },
      onChangeField: (fid: string, val: string) => {
        handleChange(fid, val);
      },
      onTriggerPhotoUpload: (fid: string) => {
        triggerPhotoOrAudioUpload(fid);
      },
      onStartPhotoAdjust: (fid: string) => {
        startPhotoAdjust(fid);
      },
      onEndPhotoAdjust: () => {
        endPhotoAdjust();
      },
      onChangePhotoFrame: (fid: string, frame: PhotoFrame) => {
        handleChangePhotoFrame(fid, frame);
      },
      onActivePageChange: (nextPageId: string) => {
        if (templateId !== 'sage-lily' && templateId !== 'golden-odyssey') {
          endPhotoAdjust();
        }
        setActivePageId(nextPageId);
        setOpenPages((prev) => ({ ...prev, [nextPageId]: true }));
      },
      onActiveSlideChange: (nextIdx: number) => {
        endPhotoAdjust();
        setActiveSlideIndex(nextIdx);
      },
    }),
    [
      activePageId,
      activeSlideIndex,
      selectedFieldId,
      editingFieldId,
      focusRequestSeq,
      photoFrames,
      adjustingPhotoFieldId,
      selectAndScrollToField,
      handleChange,
      triggerPhotoOrAudioUpload,
      startPhotoAdjust,
      endPhotoAdjust,
      handleChangePhotoFrame,
      templateId,
    ]
  );

  const mockSite = useMemo(
    () => buildMockSite(templateId, formData, fieldFonts, photoFrames, qrShape),
    [templateId, formData, fieldFonts, photoFrames, qrShape]
  );

  if (isPartnerCustomer) {
    if (partnerSessionLoading) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg-dark)',
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              border: '3px solid var(--border)',
              borderTopColor: 'var(--primary)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        </div>
      );
    }

    if (partnerSessionError || !partnerCustomerSession) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            padding: '2rem',
            background: 'var(--bg-dark)',
            textAlign: 'center',
          }}
        >
          <h1 style={{ fontSize: '1.65rem', fontWeight: 600, color: 'var(--text-primary)' }}>
            {tr('Tautan Pesanan Tidak Valid', 'Invalid Order Link')}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', maxWidth: 420 }}>
            {partnerSessionError ||
              tr(
                'Silakan periksa kembali tautan yang dikirimkan oleh admin toko Anda.',
                'Please check the link sent by your store admin.'
              )}
          </p>
          <button
            type="button"
            onClick={() => router.push(`/p/${encodeURIComponent(partnerToken)}`)}
            className="btn-primary"
          >
            {tr('Kembali ke Halaman Pesanan', 'Back to Order Portal')}
          </button>
        </div>
      );
    }
  } else if (loading || !user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-dark)',
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            border: '3px solid var(--border)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    );
  }

  if (!template) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1rem',
          padding: '2rem',
          background: 'var(--bg-dark)',
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontSize: '1.85rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
          }}
        >
          {tr('Template tidak ditemukan', 'Template not found')}
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', maxWidth: 420 }}>
          {tr(
            'Template yang Anda cari tidak tersedia. Pilih template aktif dari daftar desain.',
            'The requested template is unavailable. Choose an active design.'
          )}
        </p>
        <button
          type="button"
          onClick={() =>
            router.push(
              isPartnerCustomer ? `/p/${encodeURIComponent(partnerToken)}` : '/catalog'
            )
          }
          className="btn btn-primary"
        >
          {tr('Kembali ke Daftar Desain', 'Back to Templates')}
        </button>
      </div>
    );
  }

  const handleSave = async () => {
    if (activeUploadCount > 0) {
      alert(
        tr(
          'Masih ada foto yang sedang dikonversi ke JPG atau diunggah di latar belakang. Tunggu sebentar hingga selesai.',
          'Photos are still converting to JPG or uploading in the background. Please wait a moment.'
        )
      );
      return;
    }

    if (!slug || slug.length < 3) {
      setActiveSection('link');
      if (typeof window !== 'undefined') {
        if (window.innerWidth > 900 && isSidebarCollapsed) {
          setIsSidebarCollapsed(false);
        } else if (window.innerWidth <= 900 && mobileSheetState === 'collapsed') {
          setMobileSheetState('half');
        }
      }
      alert(
        tr(
          'Isi nama tautan hadiah terlebih dahulu (minimal 3 karakter) pada tab Tautan.',
          'Please enter a gift URL slug first (minimum 3 characters) in the Link tab.'
        )
      );
      setTimeout(() => {
        document.getElementById('custom-slug-input')?.focus();
      }, 90);
      return;
    }

    const slugAvailable = await checkGlobalSlugAvailable(
      slug,
      existingSiteRecord?.id ?? null
    );
    let existingBySlug = storage.getSiteBySlug(slug);
    if (!existingBySlug && storage.isCloud()) {
      existingBySlug = await storage.syncSiteBySlugFromCloud(slug);
    }

    if (
      !slugAvailable &&
      !(
        existingBySlug &&
        ((user && existingBySlug.userId === user.id && !existingSiteRecord) ||
          existingBySlug.id === existingSiteRecord?.id)
      )
    ) {
      alert(tr('Nama tautan sudah digunakan orang lain.', 'This URL slug is already taken.'));
      setActiveSection('link');
      return;
    }

    setSaving(true);

    const customizationPayload: Record<string, any> = {
      ...formData,
      fieldFonts,
      photoFrames,
    };
    const schemeIdx = typeof formData.colorScheme === 'number' ? formData.colorScheme : 0;
    const scheme = template.colorSchemes[schemeIdx] ?? {
      primary: '#E8547A',
      secondary: '#F4A0B5',
      accent: '#FFD6E7',
      background: '#1A0A0F',
      text: '#FFE8F0',
    };

    const resolvedFont =
      formData.fontFamily ??
      (templateId === 'golden-odyssey' || templateId === 'la-petite-fleuriste'
        ? 'Cormorant Garamond'
        : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
          ? 'Adelora'
          : 'Gilroy');

    const resolvedQrConfig = {
      shape: qrShape,
      foreground: DEFAULT_QR_FG,
      background: DEFAULT_QR_BG,
      cornerColor: DEFAULT_QR_FG,
    };

    // B2B Partner Customer Mode: save straight into partner's site via token & return to white-label portal
    if (isPartnerCustomer && partnerCustomerSession) {
      const weddingPair =
        customizationPayload.bride_nickname && customizationPayload.groom_nickname
          ? `${customizationPayload.bride_nickname} & ${customizationPayload.groom_nickname}`
          : '';
      const derivedTitle = String(
        weddingPair ||
          customizationPayload.recipient_name ||
          partnerCustomerSession.order.customerLabel ||
          slug
      );

      const saveRes = await saveCustomerOrderContent({
        token: partnerToken,
        templateId,
        slug,
        title: derivedTitle,
        customization: customizationPayload,
        colorScheme: scheme,
        font: resolvedFont,
        qrConfig: resolvedQrConfig,
        markSubmitted: true,
      });

      if (!saveRes.ok) {
        alert(
          saveRes.error ||
            tr(
              'Gagal menyimpan pesanan. Silakan periksa nama tautan dan coba lagi.',
              'Failed to save order. Please check your URL slug and try again.'
            )
        );
        setSaving(false);
        return;
      }

      try {
        localStorage.removeItem(`draft_partner_${partnerToken}_${templateId}`);
      } catch {}

      router.push(`/p/${encodeURIComponent(partnerToken)}?saved=1`);
      return;
    }

    const activeUser = user!;
    const ownedTarget =
      existingSiteRecord ?? (existingBySlug?.userId === activeUser.id ? existingBySlug : null);
    const siteId = ownedTarget?.id ?? storage.generateId();
    const isAlreadyPublished = ownedTarget?.status === 'published';

    const nextSite: Site = {
      id: siteId,
      userId: activeUser.id,
      templateId,
      slug,
      customization: customizationPayload,
      colorScheme: scheme,
      font: resolvedFont,
      qrConfig: resolvedQrConfig,
      status: isAlreadyPublished ? 'published' : ownedTarget?.status ?? 'draft',
      views: ownedTarget?.views ?? 0,
      createdAt: ownedTarget?.createdAt ?? new Date().toISOString(),
      publishedAt: ownedTarget?.publishedAt,
    };

    try {
      if (ownedTarget) storage.updateSite(nextSite);
      else storage.saveSite(nextSite);

      if (!editSiteId) {
        localStorage.removeItem(`draft_${templateId}`);
        sessionStorage.removeItem(`media_${templateId}`);
      }

      if (isAlreadyPublished) {
        router.push('/dashboard');
      } else {
        router.push(`/preview/${siteId}`);
      }
    } catch {
      alert(
        tr(
          'Gagal menyimpan perubahan. Silakan coba lagi.',
          'Failed to save changes. Please try again.'
        )
      );
      setSaving(false);
    }
  };

  const displayHost = isPartnerCustomer || partner ? getPartnerDisplayHost() : getDisplayHost();
  const globalFontValue = String(
    formData.fontFamily ??
      (templateId === 'golden-odyssey'
        ? 'Cormorant Garamond'
        : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
          ? 'Adelora'
          : 'Gilroy')
  );
  const isPublishedEdit = existingSiteRecord?.status === 'published';

  const allPagesExpanded = pages.every((p) => Boolean(openPages[p.id]));
  const toggleAllPages = () => {
    if (allPagesExpanded) {
      setOpenPages({});
    } else {
      const next: Record<string, boolean> = {};
      pages.forEach((p) => {
        next[p.id] = true;
      });
      setOpenPages(next);
    }
  };

  const handleTogglePageAccordion = (pageId: string) => {
    const currentlyOpen = Boolean(openPages[pageId]);
    setOpenPages((prev) => ({ ...prev, [pageId]: !currentlyOpen }));
    if (!currentlyOpen || activePageId !== pageId) {
      focusPageFromSidebar(pageId);
    }
  };

  const handleToggleSubsection = (pageId: string, sub: EditorSubsectionGroup) => {
    const currentlyOpen = openSubsections[sub.id] !== false;
    setOpenSubsections((prev) => ({ ...prev, [sub.id]: !currentlyOpen }));
    if (!currentlyOpen) {
      focusPageFromSidebar(pageId, {
        fieldId: sub.fieldIds[0] ?? null,
        slideIndex: sub.slideIndex,
      });
    }
  };

  const DRESSCODE_PRESET_CHIPS = [
    '#AB6259',
    '#DDB9A9',
    '#FDC763',
    '#EDE3CE',
    '#7D8E74',
    '#4F5D46',
    '#DFB8BC',
    '#9E8F80',
    '#1E3A5F',
    '#333633',
  ];

  const renderField = (field: TemplateField) => {
    const val = formData[field.id] ?? '';
    const label = language === 'id' ? field.label.id : field.label.en;
    const ph = field.placeholder
      ? language === 'id'
        ? field.placeholder.id
        : field.placeholder.en
      : '';
    const hasFontOverride = Boolean(fieldFonts[field.id]?.trim());
    const effectiveFont = hasFontOverride ? fieldFonts[field.id] : globalFontValue;
    const uploadStage = uploadingFields[field.id];
    const isUploading = Boolean(uploadStage);
    const isSelected = selectedFieldId === field.id;

    if (field.type === 'color') {
      const defaultHex = /^#[0-9a-fA-F]{6}$/.test(ph.trim()) ? ph.trim().toUpperCase() : '#D4A54B';
      const rawHex = typeof val === 'string' && val.trim() ? val.trim() : defaultHex;
      const safePickerHex = /^#[0-9a-fA-F]{6}$/.test(rawHex) ? rawHex : defaultHex;
      const isCustomColor = typeof val === 'string' && val.trim() !== '' && val.trim().toUpperCase() !== defaultHex;

      return (
        <div
          key={field.id}
          data-editor-field={field.id}
          className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
          onClick={() => focusFieldFromSidebar(field.id)}
          onFocusCapture={() => focusFieldFromSidebar(field.id)}
        >
          <div className={styles.fieldHeader}>
            <label className={styles.label} htmlFor={`field-${field.id}`}>
              {label}
            </label>
            {isCustomColor && (
              <button
                type="button"
                className={styles.colorResetBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  handleChange(field.id, defaultHex);
                }}
                title={tr('Kembalikan warna bawaan', 'Reset to default color')}
              >
                <RotateCcw size={12} />
                <span>{tr('Reset', 'Reset')}</span>
              </button>
            )}
          </div>
          <div className={styles.colorControlRow}>
            <label
              className={styles.colorSwatchTrigger}
              style={{ backgroundColor: safePickerHex }}
              title={tr('Klik untuk memilih warna bebas', 'Click to pick custom color')}
            >
              <span className={styles.colorSwatchShine} aria-hidden="true" />
              <input
                id={`field-${field.id}`}
                type="color"
                value={safePickerHex}
                onChange={(e) => handleChange(field.id, e.target.value.toUpperCase())}
                className={styles.colorNativeInput}
              />
            </label>
            <input
              type="text"
              className={`${styles.input} ${styles.colorHexInput}`}
              value={typeof val === 'string' && val.length > 0 ? val : defaultHex}
              placeholder={defaultHex}
              maxLength={7}
              onChange={(e) => {
                const next = e.target.value.startsWith('#')
                  ? e.target.value.toUpperCase()
                  : `#${e.target.value.toUpperCase()}`;
                handleChange(field.id, next);
              }}
            />
          </div>
          <div className={styles.colorPresetStrip} role="group" aria-label={tr('Pilihan cepat warna', 'Quick color presets')}>
            {DRESSCODE_PRESET_CHIPS.map((chip) => {
              const active = safePickerHex.toUpperCase() === chip.toUpperCase();
              return (
                <button
                  key={chip}
                  type="button"
                  className={`${styles.colorPresetChip} ${active ? styles.colorPresetChipActive : ''}`}
                  style={{ backgroundColor: chip }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleChange(field.id, chip);
                  }}
                  title={chip}
                  aria-label={chip}
                >
                  <span className={styles.colorSwatchShine} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (field.type === 'photo') {
      const isDragging = draggingFieldId === field.id;
      const currentFrame = normalizePhotoFrame(photoFrames[field.id] ?? DEFAULT_PHOTO_FRAME);
      const uploadStatusLabel =
        uploadStage === 'converting'
          ? tr('Memproses foto...', 'Processing photo...')
          : tr('Mengompresi & mengunggah...', 'Compressing & uploading...');
      return (
        <div
          key={field.id}
          data-editor-field={field.id}
          className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
          onClick={() => focusFieldFromSidebar(field.id)}
          onFocusCapture={() => focusFieldFromSidebar(field.id)}
        >
          <span className={styles.label}>{label}</span>
          <button
            type="button"
            className={`${styles.uploadTriggerBtn} ${
              isDragging ? styles.uploadTriggerBtnDragging : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              focusFieldFromSidebar(field.id);
              triggerPhotoOrAudioUpload(field.id);
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggingFieldId(field.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (draggingFieldId !== field.id) setDraggingFieldId(field.id);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDraggingFieldId((curr) => (curr === field.id ? null : curr));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggingFieldId(null);
              const dropped = e.dataTransfer.files?.[0] ?? null;
              if (dropped) {
                focusFieldFromSidebar(field.id);
                handleFile(field.id, dropped);
              }
            }}
          >
            {isUploadedMedia(val) ? (
              <>
                <img
                  src={val}
                  alt={label}
                  className={styles.uploadThumb}
                  style={{ objectPosition: `${currentFrame.x}% ${currentFrame.y}%` }}
                />
                <div className={styles.uploadInfo}>
                  <p className={styles.uploadSuccess}>
                    {isUploading
                      ? uploadStatusLabel
                      : isDragging
                      ? tr('Lepaskan foto di sini', 'Drop photo here')
                      : tr('Foto terpasang', 'Photo ready')}
                  </p>
                  <p className={styles.uploadMeta}>
                    {isUploading
                      ? tr('Berjalan di latar belakang, tetap bisa lanjut edit', 'Running in background, keep editing')
                      : tr('Klik atau seret foto untuk ganti', 'Click or drop photo to replace')}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className={styles.uploadPlaceholder}>
                  <ImageIcon size={20} strokeWidth={1.8} />
                </div>
                <div className={styles.uploadInfo}>
                  <p className={styles.uploadTitle}>
                    {isUploading
                      ? uploadStatusLabel
                      : isDragging
                      ? tr('Lepaskan foto di sini', 'Drop photo here')
                      : tr('Klik atau Seret Foto', 'Click or Drop Photo')}
                  </p>
                  <p className={styles.uploadMeta}>
                    {isUploading
                      ? tr('Berjalan di latar belakang, tetap bisa lanjut edit', 'Running in background, keep editing')
                      : tr(
                          'JPG, PNG, WebP (otomatis dikompresi, maks. 25MB)',
                          'JPG, PNG, WebP (auto compressed, max 25MB)'
                        )}
                  </p>
                </div>
              </>
            )}
          </button>
        </div>
      );
    }

    if (field.type === 'audio') {
      const isYoutubeOnlyTemplate =
        templateId === 'midnight-lantern-2627' ||
        templateId === 'golden-odyssey' ||
        templateId === 'la-petite-fleuriste';
      const isDragging = draggingFieldId === field.id;
      const songSlotMatch = field.id.match(/^song_(\d+)_audio$/);
      const slotNum = songSlotMatch ? Number(songSlotMatch[1]) : 0;
      const defMlSong =
        templateId === 'midnight-lantern-2627' && slotNum >= 1
          ? defaultMidnightLanternConfig.favoriteSongs.songs[slotNum - 1]
          : templateId === 'la-petite-fleuriste' && slotNum >= 1
            ? defaultLaPetiteFleuristeConfig.musicBox.songs[slotNum - 1]
            : undefined;

      const effectiveAudioVal =
        typeof val === 'string' && val.trim().length > 0
          ? val
          : defMlSong?.audioUrl ?? '';
      const ytId = extractYouTubeVideoId(effectiveAudioVal);
      const hasAudioReady = isUploadedMedia(val) || Boolean(ytId);

      const startKey = songSlotMatch ? `song_${songSlotMatch[1]}_start` : `${field.id}_start`;
      const durKey = songSlotMatch ? `song_${songSlotMatch[1]}_duration` : `${field.id}_duration`;
      const rawStartVal = formData[startKey];
      const currentStartSec =
        typeof rawStartVal === 'number' && Number.isFinite(rawStartVal)
          ? rawStartVal
          : typeof rawStartVal === 'string' && rawStartVal.trim()
            ? Number(rawStartVal) || 0
            : defMlSong?.startTimeSec ?? 0;

      const rawDurVal = formData[durKey];
      const currentDurationSec =
        typeof rawDurVal === 'number' && rawDurVal > 15 ? rawDurVal : 240;

      const currentTitle = songSlotMatch
        ? String(formData[`song_${songSlotMatch[1]}_title`] || defMlSong?.title || '')
        : field.id === 'song'
          ? String(formData.song_title || '')
          : '';
      const currentArtist = songSlotMatch
        ? String(formData[`song_${songSlotMatch[1]}_singer`] || defMlSong?.singer || '')
        : '';
      const currentCover = songSlotMatch
        ? String(formData[`song_${songSlotMatch[1]}_cover`] || defMlSong?.coverImage || '')
        : '';

      const handlePickCaughtTrack = (track: MusicCatchTrack) => {
        setFormData((prev) => {
          const next: Record<string, any> = {
            ...prev,
            [field.id]: track.audioUrl,
            [startKey]: track.detectedStartSec ?? 0,
            [durKey]: track.durationSec || 240,
          };
          if (songSlotMatch) {
            const idx = songSlotMatch[1];
            next[`song_${idx}_title`] = track.title;
            next[`song_${idx}_singer`] = track.artist;
            if (track.coverUrl) {
              next[`song_${idx}_cover`] = track.coverUrl;
            }
          } else if (field.id === 'song') {
            if (fieldsById.has('song_title')) {
              next.song_title = `${track.title} — ${track.artist}`;
            }
          }
          return next;
        });
        if (songSlotMatch && track.coverUrl) {
          resetPhotoFrame(`song_${songSlotMatch[1]}_cover`);
        }
      };

      // YouTube-Only Mode (Zero MP3 file upload input; Title, Artist, Cover & Audio all pulled from YouTube)
      if (isYoutubeOnlyTemplate) {
        return (
          <div
            key={field.id}
            data-editor-field={field.id}
            className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
            onClick={() => focusFieldFromSidebar(field.id)}
            onFocusCapture={() => focusFieldFromSidebar(field.id)}
          >
            <span className={styles.label}>{label}</span>
            <SmartMusicCatchPanel
              audioFieldId={field.id}
              audioValue={effectiveAudioVal}
              startTimeSec={currentStartSec}
              durationSec={currentDurationSec}
              currentTitle={currentTitle}
              currentArtist={currentArtist}
              currentCover={currentCover}
              youtubeOnly
              allowYouTube
              language={language}
              onPickTrack={handlePickCaughtTrack}
              onChangeStartTime={(sec) => handleChange(startKey, sec)}
            />
          </div>
        );
      }

      return (
        <div
          key={field.id}
          data-editor-field={field.id}
          className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
          onClick={() => focusFieldFromSidebar(field.id)}
          onFocusCapture={() => focusFieldFromSidebar(field.id)}
        >
          <span className={styles.label}>{label}</span>
          <button
            type="button"
            className={`${styles.uploadTriggerBtn} ${
              isDragging ? styles.uploadTriggerBtnDragging : ''
            }`}
            onClick={(e) => {
              e.stopPropagation();
              focusFieldFromSidebar(field.id);
              triggerPhotoOrAudioUpload(field.id);
            }}
            onDragEnter={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggingFieldId(field.id);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (draggingFieldId !== field.id) setDraggingFieldId(field.id);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDraggingFieldId((curr) => (curr === field.id ? null : curr));
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setDraggingFieldId(null);
              const dropped = e.dataTransfer.files?.[0] ?? null;
              if (dropped && dropped.type.startsWith('audio/')) {
                focusFieldFromSidebar(field.id);
                handleFile(field.id, dropped);
              }
            }}
          >
            <div className={styles.uploadPlaceholder}>
              <Music size={20} strokeWidth={1.8} />
            </div>
            <div className={styles.uploadInfo}>
              {hasAudioReady ? (
                <>
                  <p className={styles.uploadSuccess}>
                    {isUploading
                      ? tr('Mengunggah lagu...', 'Uploading audio...')
                      : isDragging
                      ? tr('Lepaskan file audio di sini', 'Drop audio file here')
                      : ytId
                      ? tr('Musik YouTube siap diputar', 'YouTube track ready')
                      : tr('Lagu latar siap diputar', 'Audio track ready')}
                  </p>
                  <p className={styles.uploadMeta}>
                    {tr('Klik untuk upload file MP3 sendiri, atau cari lagu di bawah', 'Click to upload MP3, or search below')}
                  </p>
                </>
              ) : (
                <>
                  <p className={styles.uploadTitle}>
                    {isUploading
                      ? tr('Mengunggah lagu...', 'Uploading audio...')
                      : isDragging
                      ? tr('Lepaskan file audio di sini', 'Drop audio file here')
                      : tr('Upload File MP3 / M4A Sendiri', 'Upload Custom MP3 / M4A')}
                  </p>
                  <p className={styles.uploadMeta}>MP3, M4A, WAV (maks. 10MB)</p>
                </>
              )}
            </div>
          </button>
          {isUploadedMedia(val) && (
            <audio
              controls
              src={val}
              className={styles.audioPlayer}
              onClick={(e) => e.stopPropagation()}
            />
          )}
          <SmartMusicCatchPanel
            audioFieldId={field.id}
            audioValue={typeof val === 'string' ? val : ''}
            startTimeSec={currentStartSec}
            durationSec={currentDurationSec}
            currentTitle={currentTitle || (field.id === 'song' ? String(formData.song_title || '') : '')}
            allowYouTube={templateId === 'golden-odyssey'}
            language={language}
            onPickTrack={handlePickCaughtTrack}
            onChangeStartTime={(sec) => handleChange(startKey, sec)}
          />
        </div>
      );
    }

    if (field.type === 'textarea') {
      return (
        <div
          key={field.id}
          data-editor-field={field.id}
          className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
          onClick={() => focusFieldFromSidebar(field.id)}
          onFocusCapture={() => focusFieldFromSidebar(field.id)}
        >
          <div className={styles.fieldHeader}>
            <label className={styles.label} htmlFor={`field-${field.id}`}>
              {label}
            </label>
            <div className={styles.fontPickerWrap}>
              <FontDropdown
                value={effectiveFont}
                onChange={(v) => setFieldFont(field.id, v)}
                allowGlobalReset
                isOverridden={hasFontOverride}
                globalFontValue={globalFontValue}
                resetLabel={tr(
                  `Ikuti Global (${globalFontValue})`,
                  `Follow Global (${globalFontValue})`
                )}
                onResetGlobal={() => clearFieldFont(field.id)}
              />
            </div>
          </div>
          <textarea
            id={`field-${field.id}`}
            className={styles.textarea}
            value={val}
            placeholder={ph}
            onFocus={() => focusFieldFromSidebar(field.id)}
            onChange={(e) => handleChange(field.id, e.target.value)}
            maxLength={field.maxLength ?? 500}
            rows={3}
            style={{ fontFamily: `"${effectiveFont}", var(--font-primary)` }}
          />
          <span className={styles.charCount}>
            {String(val).length}/{field.maxLength ?? 500}
          </span>
        </div>
      );
    }

    return (
      <div
        key={field.id}
        data-editor-field={field.id}
        className={`${styles.fieldCard} ${isSelected ? styles.fieldCardSelected : ''}`}
        onClick={() => focusFieldFromSidebar(field.id)}
        onFocusCapture={() => focusFieldFromSidebar(field.id)}
      >
        <div className={styles.fieldHeader}>
          <label className={styles.label} htmlFor={`field-${field.id}`}>
            {label}
          </label>
          {field.type === 'text' && (
            <div className={styles.fontPickerWrap}>
              <FontDropdown
                value={effectiveFont}
                onChange={(v) => setFieldFont(field.id, v)}
                allowGlobalReset
                isOverridden={hasFontOverride}
                globalFontValue={globalFontValue}
                resetLabel={tr(
                  `Ikuti Global (${globalFontValue})`,
                  `Follow Global (${globalFontValue})`
                )}
                onResetGlobal={() => clearFieldFont(field.id)}
              />
            </div>
          )}
        </div>
        <input
          id={`field-${field.id}`}
          type={field.type === 'date' ? 'date' : 'text'}
          className={styles.input}
          value={val}
          placeholder={ph}
          onFocus={() => focusFieldFromSidebar(field.id)}
          onChange={(e) => handleChange(field.id, e.target.value)}
          maxLength={field.maxLength ?? 100}
          style={{
            fontFamily:
              field.type === 'text' ? `"${effectiveFont}", var(--font-primary)` : undefined,
          }}
        />
      </div>
    );
  };

  const renderSubsectionAccordion = (pageId: string, sub: EditorSubsectionGroup) => {
    const subFields = sub.fieldIds
      .map((fid) => fieldsById.get(fid))
      .filter((f): f is TemplateField => Boolean(f));
    if (subFields.length === 0) return null;

    const isSubOpen = openSubsections[sub.id] !== false;

    return (
      <div key={sub.id} className={styles.subsectionBlock}>
        <button
          type="button"
          className={styles.subsectionHeaderBtn}
          onClick={() => handleToggleSubsection(pageId, sub)}
        >
          <span className={styles.subsectionTitle}>{sub.title[language]}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span className={styles.subsectionCount}>{subFields.length}</span>
            {isSubOpen ? (
              <ChevronDown size={14} strokeWidth={1.85} />
            ) : (
              <ChevronRight size={14} strokeWidth={1.85} />
            )}
          </span>
        </button>

        {isSubOpen && (
          <div className={styles.subsectionFields}>{subFields.map(renderField)}</div>
        )}
      </div>
    );
  };

  const renderQrControls = () => (
    <div>
      <div className={styles.panelGroupLabel}>
        <span className={styles.panelGroupTitle}>
          {tr('Siluet QR Code', 'QR Code Silhouette')}
        </span>
      </div>

      <div className={styles.qrShapeGrid}>
        {QR_SHAPE_OPTIONS.map((shape) => (
          <button
            key={shape.id}
            type="button"
            onClick={() => setQrShape(shape.id)}
            className={`${styles.qrShapeBtn} ${
              qrShape === shape.id ? styles.qrShapeBtnActive : ''
            }`}
          >
            <ShapeIcon id={shape.id} />
            <span>{shape.label[language]}</span>
          </button>
        ))}
      </div>

      <div className={styles.qrPreviewCard}>
        <ShapedQrCode
          data={`https://${displayHost}/s/${slug || 'preview'}`}
          shape={qrShape}
          foreground={DEFAULT_QR_FG}
          background={DEFAULT_QR_BG}
          size={206}
          alt="Hybrid Scannable QR Preview"
        />
        <span className={styles.qrUrlBadge}>
          {displayHost}/s/{slug || 'preview'}
        </span>
        <p className={styles.helperText} style={{ margin: 0 }}>
          {tr(
            'QR Code hibrida beresolusi tinggi (600px PNG), utuh dan 100% siap dipindai kamera.',
            'High-resolution hybrid QR code (600px PNG), cohesive and 100% camera-scannable.'
          )}
        </p>
      </div>
    </div>
  );

  const partnerShopName = partnerCustomerSession?.partner.shopName || 'Toko';

  const renderLinkAndSaveControls = () => (
    <div>
      <p
        className={styles.helperText}
        style={{ marginTop: 0, marginBottom: '1rem', fontSize: '0.84rem' }}
      >
        {isPartnerCustomer
          ? tr(
              `Tentukan alamat tautan unik halaman Anda, lalu klik Simpan & Kirim ke ${partnerShopName}. Anda masih dapat mengedit kembali sebelum pesanan diaktifkan.`,
              `Choose your unique page URL slug, then click Save & Submit to ${partnerShopName}. You can still edit anytime before activation.`
            )
          : isPublishedEdit
          ? tr(
              'Situs ini sudah aktif. Menyimpan perubahan akan langsung memperbarui tautan publik tanpa biaya tambahan.',
              'This site is already live. Saving updates your public page immediately at no extra cost.'
            )
          : tr(
              'Tentukan alamat tautan unik Anda. Anda dapat meninjau hasilnya terlebih dahulu sebelum membayar.',
              'Choose a unique URL slug. You can review the full preview before completing checkout.'
            )}
      </p>

      <SlugInput
        value={slug}
        onChange={setSlug}
        userId={user?.id}
        editingSiteId={existingSiteRecord?.id ?? null}
        language={language}
        displayHostOverride={displayHost}
      />

      <div className={styles.summaryCard}>
        <p className={styles.summaryHeading}>
          {tr('Ringkasan Konfigurasi', 'Configuration Summary')}
        </p>
        {isPartnerCustomer && (
          <div className={styles.summaryRow}>
            <span className={styles.summaryKey}>{tr('Toko', 'Store')}</span>
            <span className={styles.summaryVal}>{partnerShopName}</span>
          </div>
        )}
        <div className={styles.summaryRow}>
          <span className={styles.summaryKey}>{tr('Template', 'Template')}</span>
          <span className={styles.summaryVal}>{template.name[language]}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryKey}>{tr('Tautan', 'Link')}</span>
          <span className={styles.summaryVal}>
            {slug ? `${displayHost}/s/${slug}` : '-'}
          </span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.summaryKey}>{tr('Bentuk QR', 'QR Shape')}</span>
          <span className={styles.summaryVal}>
            {QR_SHAPE_OPTIONS.find((s) => s.id === qrShape)?.label[language] ?? qrShape}
          </span>
        </div>
        {!isPartnerCustomer && (
          <div className={styles.summaryRow}>
            <span className={styles.summaryKey}>
              {partner ? tr('Harga Mitra', 'Partner Price') : tr('Biaya', 'Price')}
            </span>
            <span className={styles.summaryVal}>
              {isPublishedEdit
                ? tr('Sudah Lunas (Rp 0)', 'Already Paid (Rp 0)')
                : partner && partner.freeCredits > 0
                ? tr(
                    `Rp 0 (Sisa ${partner.freeCredits} Kuota Gratis)`,
                    `Rp 0 (${partner.freeCredits} Free Credits Left)`
                  )
                : new Intl.NumberFormat('id-ID', {
                    style: 'currency',
                    currency: 'IDR',
                    minimumFractionDigits: 0,
                  }).format(partner ? partner.partnerPrice : template.price)}
            </span>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || !slug || slug.length < 3}
        className={styles.btnPrimaryFull}
      >
        {isPartnerCustomer ? (
          <>
            <Save size={16} strokeWidth={1.85} />
            <span>
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : tr(
                    `Simpan & Kirim ke ${partnerShopName}`,
                    `Save & Submit to ${partnerShopName}`
                  )}
            </span>
          </>
        ) : isPublishedEdit ? (
          <>
            <Save size={16} strokeWidth={1.85} />
            <span>
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : tr('Simpan Perubahan Situs', 'Save Site Updates')}
            </span>
          </>
        ) : (
          <>
            <Eye size={16} strokeWidth={1.85} />
            <span>
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : tr('Simpan & Lihat Pratinjau', 'Save & Open Preview')}
            </span>
          </>
        )}
      </button>
    </div>
  );

  const CATEGORIES: Array<{ id: EditorTabId; label: string; icon: React.ReactNode }> = [
    {
      id: 'content',
      label: tr('Konten', 'Content'),
      icon: <PenLine size={15} strokeWidth={1.85} />,
    },
    {
      id: 'qr',
      label: 'QR Code',
      icon: <QrCode size={15} strokeWidth={1.85} />,
    },
    {
      id: 'link',
      label: tr('Tautan', 'Link & Save'),
      icon: <Link2 size={15} strokeWidth={1.85} />,
    },
  ];

  const activePageIndex = Math.max(
    0,
    pages.findIndex((p) => p.id === activePageId)
  );
  const activePageGroup = pages[activePageIndex] ?? pages[0];

  return (
    <div className={styles.editorShell}>
      {/* Persistent Hidden File Input Pool for Instant Direct Canvas & Sidebar Uploads */}
      <div style={{ display: 'none' }} aria-hidden="true">
        {fields
          .filter((f) => f.type === 'photo' || f.type === 'audio')
          .map((f) => (
            <input
              key={f.id}
              ref={(el) => {
                fileInputRefs.current[f.id] = el;
              }}
              type="file"
              accept={f.type === 'audio' ? 'audio/*' : 'image/*'}
              onChange={(e) => {
                const chosen = e.target.files?.[0] ?? null;
                e.currentTarget.value = '';
                handleFile(f.id, chosen);
              }}
            />
          ))}
      </div>

      {/* 1. Primary Red Top Navigation Bar with Centered Template Title */}
      <header className={styles.topNav}>
        <div className={styles.topNavLeft}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() =>
              router.push(
                isPartnerCustomer
                  ? `/p/${encodeURIComponent(partnerToken)}`
                  : editSiteId
                  ? '/dashboard'
                  : '/catalog'
              )
            }
          >
            <ChevronLeft size={16} strokeWidth={2} />
            <span className={styles.backBtnText}>
              {isPartnerCustomer
                ? tr('Ganti Desain / Kembali', 'Switch Design / Back')
                : editSiteId
                ? tr('Kembali ke Dasbor', 'Back to Dashboard')
                : tr('Kembali ke Katalog', 'Back to Catalog')}
            </span>
          </button>
        </div>

        <div className={styles.topNavCenter}>
          <h1 className={styles.topTemplateTitle}>{template.name[language]}</h1>
          {isPartnerCustomer ? (
            <span className={styles.liveBadge}>{partnerShopName}</span>
          ) : (
            isPublishedEdit && (
              <span className={styles.liveBadge}>{tr('Aktif', 'Live')}</span>
            )
          )}
        </div>

        <div className={styles.topNavRight}>
          <div
            className={styles.viewportToggle}
            role="group"
            aria-label={tr('Ukuran kanvas pratinjau', 'Preview canvas size')}
          >
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`${styles.viewportBtn} ${
                previewDevice === 'mobile' ? styles.viewportBtnActive : ''
              }`}
            >
              <Smartphone size={14} strokeWidth={1.9} />
              <span>Mobile</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`${styles.viewportBtn} ${
                previewDevice === 'desktop' ? styles.viewportBtnActive : ''
              }`}
            >
              <Monitor size={14} strokeWidth={1.9} />
              <span>Desktop</span>
            </button>
          </div>

          <button
            type="button"
            className={styles.topSaveBtn}
            onClick={handleSave}
            disabled={saving}
          >
            {isPartnerCustomer || isPublishedEdit ? (
              <Save size={15} strokeWidth={2} />
            ) : (
              <Eye size={15} strokeWidth={2} />
            )}
            <span>
              {saving
                ? tr('Menyimpan...', 'Saving...')
                : activeUploadCount > 0
                ? tr(
                    `Memproses foto (${activeUploadCount})...`,
                    `Processing photos (${activeUploadCount})...`
                  )
                : isPartnerCustomer
                ? tr(`Kirim ke ${partnerShopName}`, `Submit to ${partnerShopName}`)
                : isPublishedEdit
                ? tr('Simpan', 'Save')
                : tr('Pratinjau & Simpan', 'Save & Preview')}
            </span>
          </button>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div className={styles.editorBody}>
        {/* 2 & 3. Collapsible Desktop Canva-Inspired Edit Sidebar */}
        <aside
          className={`${styles.sidebarShell} ${
            isSidebarCollapsed ? styles.sidebarShellCollapsed : ''
          }`}
        >
          <div className={styles.sidebarInner}>
            <div className={styles.categoryTabs}>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveSection(cat.id)}
                  className={`${styles.categoryTabBtn} ${
                    activeSection === cat.id ? styles.categoryTabBtnActive : ''
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>

            <div className={styles.panelScroll}>
              {activeSection === 'content' && (
                <div>
                  {/* Global Typography Collapsible Card */}
                  <div className={styles.globalFontCard}>
                    <button
                      type="button"
                      className={styles.globalFontHeader}
                      onClick={() => setIsGlobalFontOpen((o) => !o)}
                    >
                      <span className={styles.globalFontHeaderLeft}>
                        <span className={styles.globalFontIcon}>
                          <Type size={15} strokeWidth={2} />
                        </span>
                        <span>
                          <span className={styles.globalFontTitle}>
                            {tr('Tipografi Global', 'Global Typography')}
                          </span>
                          <span className={styles.globalFontSub}>{globalFontValue}</span>
                        </span>
                      </span>
                      {isGlobalFontOpen ? (
                        <ChevronUp size={16} strokeWidth={1.85} />
                      ) : (
                        <ChevronDown size={16} strokeWidth={1.85} />
                      )}
                    </button>

                    {isGlobalFontOpen && (
                      <div className={styles.globalFontBody}>
                        <FontDropdown
                          value={globalFontValue}
                          onChange={(v) => handleChange('fontFamily', v)}
                          large
                        />
                        <p className={styles.helperText}>
                          {tr(
                            'Mengatur huruf dasar seluruh halaman. Anda juga dapat mengganti huruf tiap teks secara terpisah.',
                            'Sets the default typeface across pages. Each text item can still override its own font.'
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className={styles.sectionDivider} />

                  {/* Figma-Style Pages List */}
                  <div className={styles.panelGroupLabel}>
                    <span className={styles.panelGroupTitle}>
                      {tr('Halaman Template', 'Template Pages')}
                    </span>
                    <button
                      type="button"
                      className={styles.panelGroupAction}
                      onClick={toggleAllPages}
                    >
                      {allPagesExpanded
                        ? tr('Tutup Semua', 'Collapse All')
                        : tr('Buka Semua', 'Expand All')}
                    </button>
                  </div>

                  <div className={styles.pageList}>
                    {pages.map((page) => {
                      const isExpanded = Boolean(openPages[page.id]);
                      const isCurrentCanvasPage = activePageId === page.id;

                      return (
                        <div
                          key={page.id}
                          className={`${styles.pageAccordion} ${
                            isCurrentCanvasPage ? styles.pageAccordionActive : ''
                          }`}
                        >
                          <button
                            type="button"
                            className={styles.pageHeaderBtn}
                            onClick={() => handleTogglePageAccordion(page.id)}
                          >
                            <span className={styles.pageHeaderLeft}>
                              <span className={styles.pageHeaderTitle}>
                                {page.title[language]}
                              </span>
                            </span>
                            <span className={styles.pageHeaderMeta}>
                              {isExpanded ? (
                                <ChevronDown size={16} strokeWidth={1.9} />
                              ) : (
                                <ChevronRight size={16} strokeWidth={1.9} />
                              )}
                            </span>
                          </button>

                          {isExpanded && (
                            <div className={styles.pageBody}>
                              {page.subsections.map((sub) =>
                                renderSubsectionAccordion(page.id, sub)
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeSection === 'qr' && renderQrControls()}
              {activeSection === 'link' && renderLinkAndSaveControls()}
            </div>
          </div>

          <button
            type="button"
            className={styles.sidebarCollapseBtn}
            onClick={() => setIsSidebarCollapsed((c) => !c)}
            aria-label={
              isSidebarCollapsed
                ? tr('Buka panel edit', 'Expand edit sidebar')
                : tr('Sembunyikan panel edit', 'Collapse edit sidebar')
            }
            title={
              isSidebarCollapsed
                ? tr('Buka panel edit', 'Expand edit sidebar')
                : tr('Sembunyikan panel edit', 'Collapse edit sidebar')
            }
          >
            {isSidebarCollapsed ? (
              <ChevronRight size={16} strokeWidth={2.1} />
            ) : (
              <ChevronLeft size={16} strokeWidth={2.1} />
            )}
          </button>
        </aside>

        {/* 2. Canva-Style Floating Workspace Canvas (Mobile & Desktop, Zero Device Bezel) */}
        <main className={styles.canvasWorkspace}>
          <div className={styles.workspacePageStrip}>
            <div className={styles.pagePillsRow}>
              {pages.map((page) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    focusPageFromSidebar(page.id);
                    setOpenPages((prev) => ({ ...prev, [page.id]: true }));
                  }}
                  className={`${styles.canvasPagePill} ${
                    activePageId === page.id ? styles.canvasPagePillActive : ''
                  }`}
                >
                  {page.shortTitle[language]}
                </button>
              ))}
            </div>
            <span className={styles.canvasTip}>
              {tr(
                'Seret foto untuk atur posisi • Klik 2x foto/teks untuk edit',
                'Drag photo to reposition • Double-click photo or text to edit'
              )}
            </span>
          </div>

          <div className={styles.canvasStage}>
            <div
              onScrollCapture={handleCanvasScrollCapture}
              className={`${styles.floatingCanvas} ${
                previewDevice === 'mobile'
                  ? styles.floatingCanvasMobile
                  : styles.floatingCanvasDesktop
              }`}
            >
              <div className={styles.canvasViewport} data-canvas-viewport="1">
                <LiveTemplatePreview
                  templateId={templateId}
                  site={mockSite}
                  editorBridge={editorBridge}
                />
              </div>
              <div
                aria-hidden="true"
                className={`${styles.mobilePreviewScrollThumb} ${
                  mobileScrollThumb.visible
                    ? styles.mobilePreviewScrollThumbVisible
                    : ''
                }`}
                style={{
                  top: `${mobileScrollThumb.top}px`,
                  height: `${mobileScrollThumb.height}px`,
                }}
              />
            </div>
          </div>

          {adjustingPhotoFieldId && (() => {
            const activeFrame = normalizePhotoFrame(
              photoFrames[adjustingPhotoFieldId] ?? DEFAULT_PHOTO_FRAME
            );
            const canResetActive = !isDefaultPhotoFrame(activeFrame);
            return (
              <div
                data-photo-adjust-bar="1"
                className={styles.floatingPhotoBar}
                role="toolbar"
                aria-label={tr('Kontrol cepat foto', 'Photo quick controls')}
              >
                <button
                  type="button"
                  className={styles.floatingPhotoStepBtn}
                  onClick={() =>
                    handleChangePhotoFrame(adjustingPhotoFieldId, {
                      ...activeFrame,
                      zoom: activeFrame.zoom - 0.15,
                    })
                  }
                  aria-label={tr('Perkecil foto', 'Zoom out')}
                >
                  -
                </button>
                <input
                  type="range"
                  min={100}
                  max={260}
                  step={5}
                  value={Math.round(activeFrame.zoom * 100)}
                  onChange={(e) =>
                    handleChangePhotoFrame(adjustingPhotoFieldId, {
                      ...activeFrame,
                      zoom: Number(e.target.value) / 100,
                    })
                  }
                  className={styles.floatingPhotoSlider}
                  aria-label={tr('Skala zoom foto', 'Photo zoom level')}
                />
                <button
                  type="button"
                  className={styles.floatingPhotoStepBtn}
                  onClick={() =>
                    handleChangePhotoFrame(adjustingPhotoFieldId, {
                      ...activeFrame,
                      zoom: activeFrame.zoom + 0.15,
                    })
                  }
                  aria-label={tr('Perbesar foto', 'Zoom in')}
                >
                  +
                </button>
                <span className={styles.floatingPhotoPercent}>
                  {Math.round(activeFrame.zoom * 100)}%
                </span>
                {canResetActive && (
                  <button
                    type="button"
                    className={styles.floatingPhotoResetBtn}
                    onClick={() => resetPhotoFrame(adjustingPhotoFieldId)}
                    title={tr('Kembalikan posisi awal', 'Reset photo framing')}
                    aria-label={tr('Reset posisi foto', 'Reset photo framing')}
                  >
                    <RotateCcw size={13} strokeWidth={2.1} />
                  </button>
                )}
                <button
                  type="button"
                  className={styles.floatingPhotoDoneBtn}
                  onClick={endPhotoAdjust}
                  title={tr('Selesai (Esc)', 'Done (Esc)')}
                  aria-label={tr('Selesai atur foto', 'Finish adjusting photo')}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </button>
              </div>
            );
          })()}
        </main>

        {/* 4. Mobile Draggable 3-Tier Bottom Sheet (Down / Mid / Full Top) */}
        <section
          ref={(el) => {
            mobileSheetRef.current = el;
          }}
          className={`${styles.mobileBottomSheet} ${
            adjustingPhotoFieldId ? styles.mobileBottomSheetHidden : ''
          } ${
            dragSheetHeight !== null ? styles.mobileBottomSheetDragging : ''
          } ${
            mobileSheetState === 'collapsed'
              ? styles.mobileSheetCollapsed
              : mobileSheetState === 'expanded'
              ? styles.mobileSheetExpanded
              : styles.mobileSheetHalf
          }`}
          style={
            dragSheetHeight !== null
              ? { height: `${Math.round(dragSheetHeight)}px` }
              : undefined
          }
          aria-label={tr('Panel edit seluler', 'Mobile edit sheet')}
        >
          <div
            aria-hidden="true"
            className={styles.mobileSheetOuterCushion}
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerEnd}
            onPointerCancel={handleSheetPointerEnd}
            onWheel={handleSheetHandleWheel}
          />
          <div className={styles.mobileSheetSurface}>
            <div
              className={styles.mobileSheetDragHeader}
              onPointerDown={handleSheetPointerDown}
              onPointerMove={handleSheetPointerMove}
              onPointerUp={handleSheetPointerEnd}
              onPointerCancel={handleSheetPointerEnd}
              onWheel={handleSheetHandleWheel}
              role="slider"
              aria-label={tr('Geser panel edit atas atau bawah', 'Drag edit sheet up or down')}
              aria-valuemin={1}
              aria-valuemax={3}
              aria-valuenow={
                mobileSheetState === 'collapsed'
                  ? 1
                  : mobileSheetState === 'half'
                  ? 2
                  : 3
              }
            >
              <div className={styles.mobileSheetHandleRow}>
                <span className={styles.mobileGrabberPill} />
              </div>

              {/* 3 Main Category Icons */}
              <div className={styles.mobileIconTabs}>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={(e) => {
                      if (suppressTabClickRef.current) {
                        e.preventDefault();
                        e.stopPropagation();
                        return;
                      }
                      setActiveSection(cat.id);
                      if (mobileSheetState === 'collapsed') {
                        setMobileSheetState('half');
                      }
                    }}
                    className={`${styles.mobileIconTabBtn} ${
                      activeSection === cat.id ? styles.mobileIconTabBtnActive : ''
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.mobileSheetScroll}>
            {activeSection === 'content' && activePageGroup && (
              <div>
                {/* Dynamically synced to currently active Page */}
                <div className={styles.mobileActivePageHeader}>
                  <span className={styles.mobileActivePageName}>
                    {activePageGroup.title[language]}
                  </span>
                  <div className={styles.mobilePageStepBtns}>
                    <button
                      type="button"
                      className={styles.mobilePageStepBtn}
                      disabled={activePageIndex <= 0}
                      onClick={() => {
                        const prevPage = pages[activePageIndex - 1];
                        if (prevPage) focusPageFromSidebar(prevPage.id);
                      }}
                      aria-label={tr('Halaman sebelumnya', 'Previous page')}
                    >
                      <ChevronLeft size={15} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className={styles.mobilePageStepBtn}
                      disabled={activePageIndex >= pages.length - 1}
                      onClick={() => {
                        const nextPage = pages[activePageIndex + 1];
                        if (nextPage) focusPageFromSidebar(nextPage.id);
                      }}
                      aria-label={tr('Halaman berikutnya', 'Next page')}
                    >
                      <ChevronRight size={15} strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {/* Collapsible Global Font dropdown on mobile */}
                <div className={styles.globalFontCard} style={{ marginBottom: '0.75rem' }}>
                  <button
                    type="button"
                    className={styles.globalFontHeader}
                    onClick={() => setIsMobileGlobalFontOpen((o) => !o)}
                  >
                    <span className={styles.globalFontHeaderLeft}>
                      <span className={styles.globalFontIcon}>
                        <Type size={14} strokeWidth={2} />
                      </span>
                      <span>
                        <span className={styles.globalFontTitle}>
                          {tr('Tipografi Global', 'Global Typography')}
                        </span>
                        <span className={styles.globalFontSub}>{globalFontValue}</span>
                      </span>
                    </span>
                    {isMobileGlobalFontOpen ? (
                      <ChevronUp size={15} strokeWidth={1.85} />
                    ) : (
                      <ChevronDown size={15} strokeWidth={1.85} />
                    )}
                  </button>
                  {isMobileGlobalFontOpen && (
                    <div className={styles.globalFontBody}>
                      <FontDropdown
                        value={globalFontValue}
                        onChange={(v) => handleChange('fontFamily', v)}
                        large
                      />
                    </div>
                  )}
                </div>

                {/* Active Page's Collapsible Subsections */}
                <div>
                  {activePageGroup.subsections.map((sub) =>
                    renderSubsectionAccordion(activePageGroup.id, sub)
                  )}
                </div>
              </div>
            )}

            {activeSection === 'qr' && renderQrControls()}
            {activeSection === 'link' && renderLinkAndSaveControls()}
          </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function CustomizePage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: 'var(--bg-dark)' }} />}>
      <CustomizeInner />
    </Suspense>
  );
}
