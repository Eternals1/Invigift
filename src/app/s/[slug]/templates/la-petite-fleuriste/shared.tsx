'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  CanvasEditablePhoto,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import { isUsableMediaUrl } from '@/lib/midnightLanternConfig';
import styles from './LaPetiteFleuriste.module.css';

export const ASSET_BASE = '/templates/la-petite-fleuriste/assets';

export const FLEURISTE_ASSETS = {
  morningBg: `${ASSET_BASE}/atelier-morning-bg.webp`,
  twilightBg: `${ASSET_BASE}/atelier-twilight-bg.webp`,
  parchmentGrain: `${ASSET_BASE}/parchment-cotton-grain.webp`,
  rosewaterBasin: `${ASSET_BASE}/rosewater-basin.webp`,
  rococoArchFrame: `${ASSET_BASE}/rococo-arch-frame.webp`,
  rococoArchMask: `${ASSET_BASE}/rococo-arch-mask.webp`,
  baroqueGoldArch: `${ASSET_BASE}/baroque-gold-arch.webp`,
  scallopedCrestBanner: `${ASSET_BASE}/scalloped-crest-banner.webp`,
  scallopedStationeryCard: `${ASSET_BASE}/scalloped-stationery-card.webp`,
  valentineVoucherCard: `${ASSET_BASE}/valentine-voucher-card.webp`,
  blushEnvelopeBack: `${ASSET_BASE}/blush-envelope-back.webp`,
  blushEnvelopeFront: `${ASSET_BASE}/blush-envelope-front.webp`,
  blushEnvelopeFlap: `${ASSET_BASE}/blush-envelope-flap.webp`,
  blushRibbonBand: `${ASSET_BASE}/blush-ribbon-band.webp`,
  blushRibbonBow: `${ASSET_BASE}/blush-ribbon-bow.webp`,
  stem1Peony: `${ASSET_BASE}/stem-1-peony.webp`,
  stem2Ranunculus: `${ASSET_BASE}/stem-2-ranunculus.webp`,
  stem3Tulip: `${ASSET_BASE}/stem-3-tulip.webp`,
  stem4JulietRose: `${ASSET_BASE}/stem-4-juliet-rose.webp`,
  stem5SweetPeaLily: `${ASSET_BASE}/stem-5-sweetpea-lily.webp`,
  porcelainMusicBox: `${ASSET_BASE}/porcelain-music-box.webp`,
  pressedFlowerDisc: `${ASSET_BASE}/pressed-flower-disc.webp`,
  brassTonearm: `${ASSET_BASE}/brass-tonearm.webp`,
  keepsakePerfume: `${ASSET_BASE}/keepsake-perfume.webp`,
  keepsakeLocketClosed: `${ASSET_BASE}/keepsake-locket-closed.webp`,
  keepsakeLocketOpened: `${ASSET_BASE}/keepsake-locket-opened.webp`,
  keepsakeJournal: `${ASSET_BASE}/keepsake-journal.webp`,
  keepsakeCamera: `${ASSET_BASE}/keepsake-camera.webp`,
  keepsakeMacaron: `${ASSET_BASE}/keepsake-macaron.webp`,
  peonyBudHead: `${ASSET_BASE}/peony-bud-head.webp`,
  peonyBloomHead: `${ASSET_BASE}/peony-bloom-head.webp`,
  brassLoveClock: `${ASSET_BASE}/brass-love-clock.webp`,
  bouquetSatinBow: `${ASSET_BASE}/bouquet-satin-bow.webp`,
  waxSealRose: `${ASSET_BASE}/wax-seal-rose.webp`,
  brassFloralShears: `${ASSET_BASE}/brass-floral-shears.webp`,
  petal1: `${ASSET_BASE}/petal-blush-1.webp`,
  petal2: `${ASSET_BASE}/petal-blush-2.webp`,
  petal3: `${ASSET_BASE}/petal-blush-3.webp`,
} as const;

export type FleuristePageId =
  | 'gate'
  | 'entree'
  | 'music'
  | 'cabinet'
  | 'cloche'
  | 'clock'
  | 'bouquet'
  | 'finale';

export const PAGE_SEQUENCE: FleuristePageId[] = [
  'gate',
  'entree',
  'music',
  'cabinet',
  'cloche',
  'clock',
  'bouquet',
  'finale',
];

export const PAGE_ROMAN_LABELS: Record<FleuristePageId, string> = {
  gate: '0',
  entree: 'I',
  music: 'II',
  cabinet: 'III',
  cloche: 'IV',
  clock: 'V',
  bouquet: 'VI',
  finale: 'VII',
};

export type StemId = 1 | 2 | 3 | 4 | 5;

export interface StemMeta {
  id: StemId;
  name: string;
  frenchTag: string;
  asset: string;
}

export const STEM_CATALOG: Record<StemId, StemMeta> = {
  1: {
    id: 1,
    name: 'Sarah Bernhardt Peony',
    frenchTag: 'Tangkai I • Melodi Kita',
    asset: FLEURISTE_ASSETS.stem1Peony,
  },
  2: {
    id: 2,
    name: 'Pink Garden Ranunculus',
    frenchTag: 'Tangkai II • Laci Kenangan',
    asset: FLEURISTE_ASSETS.stem2Ranunculus,
  },
  3: {
    id: 3,
    name: 'French Parrot Tulip',
    frenchTag: 'Tangkai III • Kubah Embun',
    asset: FLEURISTE_ASSETS.stem3Tulip,
  },
  4: {
    id: 4,
    name: 'Juliet David Austin Rose',
    frenchTag: 'Tangkai IV • Musim Bersama',
    asset: FLEURISTE_ASSETS.stem4JulietRose,
  },
  5: {
    id: 5,
    name: 'Sweet Pea & Lily Sprig',
    frenchTag: 'Tangkai V • Harapan Esok',
    asset: FLEURISTE_ASSETS.stem5SweetPeaLily,
  },
};

export const PETAL_IMAGES = [
  FLEURISTE_ASSETS.petal1,
  FLEURISTE_ASSETS.petal2,
  FLEURISTE_ASSETS.petal3,
] as const;

export const FALLBACK_STEM_ART = [
  FLEURISTE_ASSETS.stem1Peony,
  FLEURISTE_ASSETS.stem2Ranunculus,
  FLEURISTE_ASSETS.stem3Tulip,
  FLEURISTE_ASSETS.stem4JulietRose,
  FLEURISTE_ASSETS.stem5SweetPeaLily,
] as const;

/**
 * Ornate French Scalloped & Arched Stationery Card.
 * Uses true concave corner scallops (never stretched/distorted at any aspect ratio),
 * fine cotton paper grain, and gilded French corner flourishes.
 */
export function OrnateFrenchCard({
  children,
  variant = 'scalloped',
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  variant?: 'scalloped' | 'arched' | 'ticket';
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}) {
  const variantClass =
    variant === 'arched'
      ? styles.ornateCardArched
      : variant === 'ticket'
        ? styles.ornateCardTicket
        : styles.ornateCardScalloped;

  return (
    <div className={`${styles.ornateCardOuter} ${className}`} onClick={onClick}>
      <div className={`${styles.ornateCardSurface} ${variantClass}`}>
        <img
          src={
            variant === 'ticket'
              ? FLEURISTE_ASSETS.valentineVoucherCard
              : FLEURISTE_ASSETS.parchmentGrain
          }
          alt=""
          className={
            variant === 'ticket' ? styles.ornateTicketTex : styles.cardPaperGrain
          }
          aria-hidden="true"
        />
        <div className={styles.ornateCardFiligreeInset} aria-hidden="true">
          <span className={`${styles.filigreeCorner} ${styles.filigreeTL}`} />
          <span className={`${styles.filigreeCorner} ${styles.filigreeTR}`} />
          <span className={`${styles.filigreeCorner} ${styles.filigreeBL}`} />
          <span className={`${styles.filigreeCorner} ${styles.filigreeBR}`} />
        </div>
        <div className={styles.ornateCardInnerBody}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Tactile French Scalloped Plaque CTA Button for advancing page-by-page.
 */
export function ScallopedPageButton({
  label,
  onClick,
  light = false,
  testId,
}: {
  label: string;
  onClick: () => void;
  light?: boolean;
  testId?: string;
}) {
  return (
    <button
      type="button"
      className={`${styles.scallopedNextBtn} ${
        light ? styles.scallopedNextBtnTwilight : ''
      }`}
      onClick={onClick}
      data-testid={testId}
    >
      <span className={styles.scallopedNextDiamond} aria-hidden="true" />
      <span className={styles.scallopedNextLabel}>{label}</span>
      <ArrowRight size={15} strokeWidth={2} className={styles.scallopedNextArrow} />
    </button>
  );
}

export function HerbariumPhotoSlot({
  fieldId,
  photoUrl,
  fallbackIndex = 0,
  labelHint,
  editorBridge,
  className,
  onNormalClick,
}: {
  fieldId: string;
  photoUrl?: string;
  fallbackIndex?: number;
  labelHint?: string;
  editorBridge?: TemplateEditorBridge;
  className?: string;
  onNormalClick?: (e: React.MouseEvent) => void;
}) {
  const hasPhoto = isUsableMediaUrl(photoUrl);
  const fallbackArt = FALLBACK_STEM_ART[fallbackIndex % FALLBACK_STEM_ART.length];

  if (hasPhoto) {
    return (
      <CanvasEditablePhoto
        fieldId={fieldId}
        bridge={editorBridge}
        className={`${styles.photoSlotWrap} ${className ?? ''}`}
        onNormalClick={onNormalClick}
      >
        <img src={photoUrl} alt={labelHint || ''} className={styles.photoSlotImg} />
      </CanvasEditablePhoto>
    );
  }

  return (
    <CanvasEditablePhoto
      fieldId={fieldId}
      bridge={editorBridge}
      className={`${styles.photoSlotWrap} ${styles.photoSlotFallback} ${className ?? ''}`}
      onNormalClick={onNormalClick}
    >
      <img
        src={FLEURISTE_ASSETS.parchmentGrain}
        alt=""
        className={styles.fallbackPaperTex}
        aria-hidden="true"
      />
      <div className={styles.fallbackInnerBorder} aria-hidden="true" />
      <img
        src={fallbackArt}
        alt=""
        className={styles.fallbackBotanicalArt}
        aria-hidden="true"
      />
      {Boolean(editorBridge) && (
        <span className={styles.fallbackUploadBadge}>Unggah Foto</span>
      )}
    </CanvasEditablePhoto>
  );
}
