'use client';

import React, { useEffect, useRef } from 'react';
import {
  CanvasEditablePhoto,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import { isUsableMediaUrl } from '@/lib/midnightLanternConfig';
import styles from './styles/base.module.css';

export type SceneId = 1 | 2 | 3 | 4 | 5 | 6;

export type Scene5Phase =
  | 'calm'
  | 'message'
  | 'year2026'
  | 'rolling'
  | 'soloFirework'
  | 'multiFireworks'
  | 'lanternsRising'
  | 'exiting';

export const ASSET_BASE = '/templates/midnight-lantern-2627/assets';
export const TANGLED_BASE = '/templates/midnight-lantern-2627/assets/tangled';

export const SCENE_PAGE_IDS: Record<SceneId, string> = {
  1: 'scene1',
  2: 'scene2',
  3: 'scene3',
  4: 'scene4',
  5: 'scene5',
  6: 'scene6',
};

export const PAGE_ID_TO_SCENE: Record<string, SceneId> = {
  scene1: 1,
  scene2: 2,
  scene3: 3,
  scene4: 4,
  scene5: 5,
  scene6: 6,
};

export interface RiverLotusSpec {
  id: string;
  normX: number;
  normY: number;
  desktopPx: number;
  mobilePx: number;
  delay: string;
  opacity: number;
}

export const SCENE1_WATER_LOTUSES: RiverLotusSpec[] = [
  { id: 'l1', normX: 0.13, normY: 0.89, desktopPx: 78, mobilePx: 56, delay: '0s', opacity: 0.96 },
  { id: 'l2', normX: 0.86, normY: 0.88, desktopPx: 74, mobilePx: 52, delay: '-2.8s', opacity: 0.95 },
  { id: 'l3', normX: 0.27, normY: 0.81, desktopPx: 48, mobilePx: 36, delay: '-1.4s', opacity: 0.88 },
  { id: 'l4', normX: 0.73, normY: 0.80, desktopPx: 46, mobilePx: 34, delay: '-4.1s', opacity: 0.88 },
  { id: 'l5', normX: 0.19, normY: 0.73, desktopPx: 30, mobilePx: 23, delay: '-3.3s', opacity: 0.76 },
  { id: 'l6', normX: 0.81, normY: 0.72, desktopPx: 28, mobilePx: 22, delay: '-5.2s', opacity: 0.75 },
];

export interface ClickRippleFx {
  id: number;
  xPct: number;
  yPct: number;
}

/** Screen-blended photographic firework video with warm golden-champagne color grading. */
export function FireworkVideo({
  style,
  playbackRate = 1,
  startOffsetSec = 0,
  fadeIn = false,
}: {
  style: React.CSSProperties;
  playbackRate?: number;
  startOffsetSec?: number;
  fadeIn?: boolean;
}) {
  const vidRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = vidRef.current;
    if (!v) return;
    v.playbackRate = playbackRate;
    const seekAndPlay = () => {
      if (startOffsetSec > 0 && Number.isFinite(v.duration) && v.duration > startOffsetSec) {
        v.currentTime = startOffsetSec;
      }
      v.play().catch(() => {});
    };
    if (v.readyState >= 1) {
      seekAndPlay();
    } else {
      v.addEventListener('loadedmetadata', seekAndPlay, { once: true });
    }
  }, [playbackRate, startOffsetSec]);

  return (
    <div
      className={`${styles.fireworkSlot} ${fadeIn ? styles.fireworkSlotFadeIn : ''}`}
      style={style}
      aria-hidden="true"
    >
      <video
        ref={vidRef}
        className={styles.fireworkVideo}
        src={`${ASSET_BASE}/fireworks.mp4`}
        muted
        playsInline
        autoPlay
        loop
        preload="auto"
      />
    </div>
  );
}

/** Handcrafted Storybook Royal Plaque Button (Supports Golden Lantern Glow Variant for Page 1!) */
export function RoyalPlaqueButton({
  children,
  onClick,
  compact = false,
  variant = 'navy',
  testId,
  ariaLabel,
}: {
  children: React.ReactNode;
  onClick: () => void;
  compact?: boolean;
  variant?: 'navy' | 'gold';
  testId?: string;
  ariaLabel?: string;
}) {
  const isGold = variant === 'gold';
  return (
    <button
      type="button"
      className={`${styles.royalPlaqueBtn} ${compact ? styles.royalPlaqueBtnCompact : ''} ${
        isGold ? styles.royalPlaqueBtnGold : ''
      }`}
      onClick={onClick}
      data-testid={testId}
      aria-label={ariaLabel}
    >
      <img
        src={isGold ? `${TANGLED_BASE}/golden-lantern-cta.svg` : `${TANGLED_BASE}/royal-cta-plaque.svg`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={styles.royalPlaqueBg}
      />
      <span className={`${styles.royalPlaqueText} ${isGold ? styles.royalPlaqueTextGold : ''}`}>
        {children}
      </span>
    </button>
  );
}

export function ParchmentPhoto({
  photoUrl,
  fieldId,
  label,
  editorBridge,
  onClick,
}: {
  photoUrl: string;
  fieldId: string;
  label: string;
  editorBridge?: TemplateEditorBridge;
  onClick?: () => void;
}) {
  return (
    <CanvasEditablePhoto
      fieldId={fieldId}
      bridge={editorBridge}
      className={styles.parchmentPhotoWindow}
      onNormalClick={onClick}
    >
      {isUsableMediaUrl(photoUrl) ? (
        <img src={photoUrl} alt={label} className={styles.parchmentUserImg} draggable={false} />
      ) : (
        <div className={styles.parchmentEmptyWindow}>
          <img
            src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={styles.parchmentEmptyCrest}
          />
          {editorBridge && <span className={styles.editorPhotoBadge}>+ Foto</span>}
        </div>
      )}
    </CanvasEditablePhoto>
  );
}

export function SubmergedBoat() {
  return (
    <div className={styles.s1BoatStage} aria-hidden="true">
      <div className={styles.s1BoatBuoyancy}>
        <div className={styles.s1BoatWaterPlane}>
          <div className={styles.s1BoatRippleRing1} />
          <div className={styles.s1BoatRippleRing2} />
          <div className={styles.s1BoatWaterShadow} />
        </div>
        <div className={styles.s1BowLanternWaterGlow} />
        <img
          src={`${TANGLED_BASE}/couple-wooden-boat.webp`}
          alt=""
          className={styles.s1BoatImg}
          draggable={false}
        />
        <div className={styles.s1BoatWaterlineBlend} />
      </div>
    </div>
  );
}
