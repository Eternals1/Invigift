'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Sparkles, Volume2, X } from 'lucide-react';
import type { Site } from '@/types';
import {
  CanvasEditablePhoto,
  CanvasEditableText,
  resolveFieldFont,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import {
  isUsableAudioSource,
  isUsableMediaUrl,
  resolveMidnightLanternConfig,
} from '@/lib/midnightLanternConfig';
import { MidnightLanternAudioEngine } from '@/lib/midnightLanternAudio';
import {
  TangledRiverCanvasController,
  type RiverCanvasMode,
} from '@/lib/tangledRiverCanvas';
import styles from './MidnightLantern.module.css';

type SceneId = 1 | 2 | 3 | 4 | 5 | 6;
type Scene5Phase =
  | 'calm'
  | 'message'
  | 'year2026'
  | 'rolling'
  | 'soloFirework'
  | 'multiFireworks'
  | 'lanternsRising'
  | 'exiting';

const ASSET_BASE = '/templates/midnight-lantern-2627/assets';
const TANGLED_BASE = '/templates/midnight-lantern-2627/assets/tangled';

const SCENE_PAGE_IDS: Record<SceneId, string> = {
  1: 'scene1',
  2: 'scene2',
  3: 'scene3',
  4: 'scene4',
  5: 'scene5',
  6: 'scene6',
};

const PAGE_ID_TO_SCENE: Record<string, SceneId> = {
  scene1: 1,
  scene2: 2,
  scene3: 3,
  scene4: 4,
  scene5: 5,
  scene6: 6,
};

/* 18 Harmonic Audio Spectrum Bars Filling the Right Side of Scene 02's Now Playing Card */
const AUDIO_SPECTRUM_BARS = [
  { peak: 0.42, dur: '0.92s', delay: '-0.12s', rest: 0.22 },
  { peak: 0.68, dur: '0.76s', delay: '-0.44s', rest: 0.30 },
  { peak: 0.94, dur: '0.64s', delay: '-0.28s', rest: 0.42 },
  { peak: 0.58, dur: '0.84s', delay: '-0.61s', rest: 0.34 },
  { peak: 1.00, dur: '0.58s', delay: '-0.19s', rest: 0.52 },
  { peak: 0.76, dur: '0.72s', delay: '-0.53s', rest: 0.38 },
  { peak: 0.88, dur: '0.66s', delay: '-0.35s', rest: 0.46 },
  { peak: 0.52, dur: '0.90s', delay: '-0.72s', rest: 0.28 },
  { peak: 0.96, dur: '0.61s', delay: '-0.08s', rest: 0.50 },
  { peak: 0.82, dur: '0.74s', delay: '-0.47s', rest: 0.40 },
  { peak: 0.64, dur: '0.82s', delay: '-0.23s', rest: 0.32 },
  { peak: 0.92, dur: '0.63s', delay: '-0.59s', rest: 0.45 },
  { peak: 0.72, dur: '0.78s', delay: '-0.31s', rest: 0.36 },
  { peak: 0.98, dur: '0.60s', delay: '-0.15s', rest: 0.48 },
  { peak: 0.62, dur: '0.86s', delay: '-0.66s', rest: 0.30 },
  { peak: 0.84, dur: '0.69s', delay: '-0.39s', rest: 0.38 },
  { peak: 0.54, dur: '0.88s', delay: '-0.51s', rest: 0.26 },
  { peak: 0.36, dur: '0.96s', delay: '-0.21s', rest: 0.20 },
];

interface RiverLotusSpec {
  id: string;
  normX: number;
  normY: number;
  desktopPx: number;
  mobilePx: number;
  delay: string;
  opacity: number;
}

const SCENE1_WATER_LOTUSES: RiverLotusSpec[] = [
  { id: 'l1', normX: 0.13, normY: 0.89, desktopPx: 78, mobilePx: 56, delay: '0s', opacity: 0.96 },
  { id: 'l2', normX: 0.86, normY: 0.88, desktopPx: 74, mobilePx: 52, delay: '-2.8s', opacity: 0.95 },
  { id: 'l3', normX: 0.27, normY: 0.81, desktopPx: 48, mobilePx: 36, delay: '-1.4s', opacity: 0.88 },
  { id: 'l4', normX: 0.73, normY: 0.80, desktopPx: 46, mobilePx: 34, delay: '-4.1s', opacity: 0.88 },
  { id: 'l5', normX: 0.19, normY: 0.73, desktopPx: 30, mobilePx: 23, delay: '-3.3s', opacity: 0.76 },
  { id: 'l6', normX: 0.81, normY: 0.72, desktopPx: 28, mobilePx: 22, delay: '-5.2s', opacity: 0.75 },
];

interface CrateKeepsakeSpec {
  idx: number;
  name: string;
  imgSrc: string;
  openedImgSrc?: string;
  /* Exact Figma 64:56 coordinates normalized to the 1186.82 x 890 Crate Assembly frame (X0=345, Y0=210) */
  outerLeft: string;
  outerTop: string;
  outerW: string;
  outerH: string;
  innerW: string;
  innerH: string;
  rot: string;
  zIndex: number;
  /* Tight interactive hitbox & white tap-circle hotspot centered on each object's opaque body */
  hitLeft: string;
  hitTop: string;
  hitW: string;
  hitH: string;
  tapLeft: string;
  tapTop: string;
}

const CRATE_KEEPSAKE_SPECS: CrateKeepsakeSpec[] = [
  {
    idx: 0,
    name: 'Kado Pita',
    imgSrc: `${TANGLED_BASE}/crate-obj-giftbox.png`,
    outerLeft: '4.699%',
    outerTop: '21.833%',
    outerW: '35.984%',
    outerH: '47.985%',
    innerW: '90.183%',
    innerH: '90.183%',
    rot: '-6.64deg',
    zIndex: 5,
    hitLeft: '10.2%',
    hitTop: '30.5%',
    hitW: '21.5%',
    hitH: '32.5%',
    tapLeft: '20.4%',
    tapTop: '47.2%',
  },
  {
    idx: 1,
    name: 'Kompas Antik',
    imgSrc: `${TANGLED_BASE}/crate-obj-compass.png`,
    outerLeft: '22.664%',
    outerTop: '43.665%',
    outerW: '19.632%',
    outerH: '26.179%',
    innerW: '100%',
    innerH: '100%',
    rot: '0deg',
    zIndex: 8,
    hitLeft: '26.0%',
    hitTop: '47.0%',
    hitW: '13.0%',
    hitH: '19.6%',
    tapLeft: '32.5%',
    tapTop: '57.4%',
  },
  {
    idx: 2,
    name: 'Kotak Kayu Ukiran',
    imgSrc: `${TANGLED_BASE}/crate-obj-box.png`,
    openedImgSrc: `${TANGLED_BASE}/crate-obj-box-opened.png`,
    outerLeft: '30.774%',
    outerTop: '23.955%',
    outerW: '42.801%',
    outerH: '57.076%',
    innerW: '95.823%',
    innerH: '95.823%',
    rot: '2.56deg',
    zIndex: 6,
    hitLeft: '37.2%',
    hitTop: '35.2%',
    hitW: '28.2%',
    hitH: '33.5%',
    tapLeft: '51.6%',
    tapTop: '51.6%',
  },
  {
    idx: 3,
    name: 'Botol Surat',
    imgSrc: `${TANGLED_BASE}/crate-obj-bottle.png`,
    outerLeft: '61.927%',
    outerTop: '28.604%',
    outerW: '18.968%',
    outerH: '43.761%',
    innerW: '80.668%',
    innerH: '95.051%',
    rot: '6.96deg',
    zIndex: 9,
    hitLeft: '64.2%',
    hitTop: '31.0%',
    hitW: '14.2%',
    hitH: '38.5%',
    tapLeft: '71.2%',
    tapTop: '53.2%',
  },
  {
    idx: 4,
    name: 'Lentera Lilin',
    imgSrc: `${TANGLED_BASE}/crate-obj-lantern.png`,
    outerLeft: '59.577%',
    outerTop: '0%',
    outerW: '39.645%',
    outerH: '73.655%',
    innerW: '99.681%',
    innerH: '99.836%',
    rot: '-0.13deg',
    zIndex: 7,
    hitLeft: '70.5%',
    hitTop: '7.5%',
    hitW: '20.5%',
    hitH: '55.5%',
    tapLeft: '81.0%',
    tapTop: '40.5%',
  },
];

/* Widened Scene 04 photo pile: overlapping like a real scattered table stack,
   spread wide enough so 70-85%+ of every photo (including the bottom-most ones)
   stays clearly visible and clickable. Offsets are multiples of card width (--pw). */
const PHOTO_PILE_LAYOUT = [
  { mxD: -1.26, myD: -0.26, mxM: -0.52, myM: -0.96, rot: '-9.2deg', fromX: '-420px', fromY: '-200px', fromRot: '-26deg' },
  { mxD: 1.34, myD: -0.24, mxM: 0.52, myM: -0.84, rot: '8.8deg', fromX: '420px', fromY: '-190px', fromRot: '24deg' },
  { mxD: -0.86, myD: 0.44, mxM: -0.46, myM: -0.04, rot: '-5.0deg', fromX: '-300px', fromY: '220px', fromRot: '-18deg' },
  { mxD: 0.88, myD: 0.48, mxM: 0.50, myM: 0.08, rot: '6.2deg', fromX: '300px', fromY: '220px', fromRot: '18deg' },
  { mxD: -0.32, myD: -0.39, mxM: -0.42, myM: 0.86, rot: '-3.4deg', fromX: '-120px', fromY: '-160px', fromRot: '-12deg' },
  { mxD: 0.40, myD: 0.04, mxM: 0.44, myM: 0.96, rot: '3.6deg', fromX: '120px', fromY: '160px', fromRot: '11deg' },
];

/* Torn glowing lantern paper scraps settled neatly around the widened photo pile */
const LANTERN_SHARD_SCATTER = [
  { tx: '-372px', ty: '-148px', txMob: '-148px', tyMob: '-224px', rot: '-38deg', size: 42, z: 19 },
  { tx: '382px', ty: '-136px', txMob: '150px', tyMob: '-206px', rot: '44deg', size: 40, z: 19 },
  { tx: '-348px', ty: '146px', txMob: '-148px', tyMob: '198px', rot: '-124deg', size: 44, z: 19 },
  { tx: '356px', ty: '152px', txMob: '150px', tyMob: '210px', rot: '118deg', size: 40, z: 19 },
  { tx: '-16px', ty: '-212px', txMob: '2px', tyMob: '-246px', rot: '16deg', size: 32, z: 24 },
  { tx: '8px', ty: '202px', txMob: '-4px', tyMob: '248px', rot: '164deg', size: 34, z: 29 },
  { tx: '-206px', ty: '-184px', txMob: '-154px', tyMob: '-22px', rot: '-76deg', size: 30, z: 25 },
  { tx: '214px', ty: '-176px', txMob: '156px', tyMob: '-16px', rot: '82deg', size: 31, z: 28 },
];

/* ---------------------------------------------------------------------------
   Scene 04 Lantern Crack Geometry — drawn in the lantern image's own pixel space
   (royal-sky-lantern.webp = 286 x 423). Cracks radiate from one impact point and
   grow per tap; glow & directional light shafts emit strictly ALONG these fissures.
   --------------------------------------------------------------------------- */
type CrackPt = [number, number];

interface LanternCrack {
  id: string;
  stage: 1 | 2 | 3;
  pts: CrackPt[];
  w: number;
  /** Directional light shaft streaming out along the crack's own trajectory */
  beamLen?: number;
  beamAtTap?: number;
}

const LANTERN_IMG_W = 286;
const LANTERN_IMG_H = 423;

const LANTERN_CRACKS: LanternCrack[] = [
  // Tap 1 — first luminous fissure splitting across the center sun emblem
  { id: 'c1', stage: 1, w: 2.7, beamLen: 44, beamAtTap: 1, pts: [[146, 196], [139, 178], [144, 162], [133, 141], [137, 122]] },
  { id: 'c2', stage: 1, w: 2.7, beamLen: 44, beamAtTap: 1, pts: [[146, 196], [155, 214], [149, 233], [161, 256]] },
  // Tap 2 — fissure lengthens and branches with directional light spilling from each crack
  { id: 'c3', stage: 2, w: 2.4, beamLen: 96, beamAtTap: 2, pts: [[137, 122], [126, 104], [131, 86], [120, 66]] },
  { id: 'c4', stage: 2, w: 2.4, beamLen: 96, beamAtTap: 2, pts: [[161, 256], [170, 279], [163, 301], [175, 326]] },
  { id: 'c5', stage: 2, w: 2.1, beamLen: 88, beamAtTap: 2, pts: [[144, 162], [168, 150], [184, 154], [204, 140]] },
  { id: 'c6', stage: 2, w: 2.1, beamLen: 88, beamAtTap: 2, pts: [[149, 233], [124, 246], [108, 243], [88, 262]] },
  { id: 'c7', stage: 2, w: 1.8, beamLen: 72, beamAtTap: 2, pts: [[139, 178], [117, 186], [100, 180]] },
  { id: 'c7b', stage: 2, w: 1.5, pts: [[155, 214], [171, 222]] },
  // Tap 3 — critical spider-web reaching the lantern rim with intense directional fissure shafts
  { id: 'c8', stage: 3, w: 2.2, beamLen: 168, beamAtTap: 3, pts: [[120, 66], [112, 44], [118, 22], [114, 6]] },
  { id: 'c9', stage: 3, w: 2.2, beamLen: 168, beamAtTap: 3, pts: [[175, 326], [182, 352], [176, 378], [186, 410]] },
  { id: 'c10', stage: 3, w: 2.0, beamLen: 196, beamAtTap: 3, pts: [[204, 140], [226, 132], [244, 141], [278, 126]] },
  { id: 'c11', stage: 3, w: 2.0, beamLen: 196, beamAtTap: 3, pts: [[88, 262], [66, 270], [48, 263], [10, 284]] },
  { id: 'c12', stage: 3, w: 2.0, beamLen: 184, beamAtTap: 3, pts: [[100, 180], [76, 168], [58, 174], [8, 152]] },
  { id: 'c13', stage: 3, w: 2.0, beamLen: 184, beamAtTap: 3, pts: [[168, 150], [186, 118], [208, 106], [238, 72]] },
  { id: 'c14', stage: 3, w: 2.0, beamLen: 196, beamAtTap: 3, pts: [[171, 222], [184, 226], [206, 222], [232, 240], [280, 236]] },
  { id: 'c15', stage: 3, w: 1.9, beamLen: 162, beamAtTap: 3, pts: [[124, 246], [120, 276], [104, 298], [84, 342]] },
  { id: 'w1', stage: 3, w: 1.3, pts: [[126, 150], [150, 140], [172, 156]] },
  { id: 'w2', stage: 3, w: 1.3, pts: [[176, 206], [160, 236], [132, 232]] },
  { id: 'w3', stage: 3, w: 1.3, pts: [[118, 214], [112, 188], [122, 168]] },
];

const crackPathD = (pts: CrackPt[]) =>
  pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ');

/** Directional tapered light shaft emerging strictly along each fissure's angle */
function buildCrackBeam(crack: LanternCrack, lengthBoost = 1) {
  const n = crack.pts.length;
  const [lx, ly] = crack.pts[n - 1];
  const [px, py] = crack.pts[0];
  const [qx, qy] = crack.pts[n - 2];
  // Blend overall fissure vector & tip vector so the shaft hugs the true crack direction
  const vx = (lx - qx) * 0.65 + (lx - px) * 0.35;
  const vy = (ly - qy) * 0.65 + (ly - py) * 0.35;
  const len = (crack.beamLen ?? 60) * lengthBoost;
  const mag = Math.hypot(vx, vy) || 1;
  const dx = vx / mag;
  const dy = vy / mag;
  const nx = -dy;
  const ny = dx;
  const sx = lx - dx * 28;
  const sy = ly - dy * 28;
  const ex = lx + dx * len;
  const ey = ly + dy * len;
  const w0 = 2.6;
  const w1 = 8 + len * 0.14;
  const coreW0 = 1.1;
  const coreW1 = 3.2 + len * 0.045;
  const f = (v: number) => v.toFixed(1);
  return {
    poly: [
      `${f(sx + nx * w0)},${f(sy + ny * w0)}`,
      `${f(ex + nx * w1)},${f(ey + ny * w1)}`,
      `${f(ex - nx * w1)},${f(ey - ny * w1)}`,
      `${f(sx - nx * w0)},${f(sy - ny * w0)}`,
    ].join(' '),
    corePoly: [
      `${f(sx + nx * coreW0)},${f(sy + ny * coreW0)}`,
      `${f(ex + nx * coreW1)},${f(ey + ny * coreW1)}`,
      `${f(ex - nx * coreW1)},${f(ey - ny * coreW1)}`,
      `${f(sx - nx * coreW0)},${f(sy - ny * coreW0)}`,
    ].join(' '),
    x1: f(sx),
    y1: f(sy),
    x2: f(ex),
    y2: f(ey),
  };
}

/* Lantern glows hotter from inside as the cracks spread */
const LANTERN_STAGE_FILTERS = [
  'drop-shadow(0 0 30px rgba(255, 190, 84, 0.72))',
  'brightness(1.05) drop-shadow(0 0 36px rgba(255, 192, 88, 0.8))',
  'brightness(1.12) saturate(1.08) drop-shadow(0 0 46px rgba(255, 198, 96, 0.9))',
  'brightness(1.2) saturate(1.12) drop-shadow(0 0 60px rgba(255, 206, 108, 1))',
];

/* 8 paper fragments whose edges follow the exact crack network above (percent of lantern box) */
const LANTERN_FRAGMENTS: Array<{ pts: CrackPt[]; fx: number; fy: number; rot: number; delay: number }> = [
  { fx: 40, fy: -280, rot: 24, delay: 0, pts: [[51, 46.3], [48.6, 42.1], [46.5, 33.3], [44.1, 24.6], [42, 15.6], [41.3, 5.2], [40, 0], [100, 0], [100, 4], [83.2, 17], [72.7, 25.1], [65, 27.9], [58.7, 35.5]] },
  { fx: 230, fy: -220, rot: 38, delay: 20, pts: [[51, 46.3], [58.7, 35.5], [65, 27.9], [72.7, 25.1], [83.2, 17], [100, 4], [100, 30], [85.3, 33.3], [79, 31.2], [71.3, 33.1], [64.3, 36.4]] },
  { fx: 320, fy: -40, rot: 52, delay: 10, pts: [[51, 46.3], [64.3, 36.4], [71.3, 33.1], [79, 31.2], [85.3, 33.3], [100, 30], [100, 56], [81.1, 56.7], [72, 52.5], [59.8, 52.5], [54.2, 50.6]] },
  { fx: 240, fy: 200, rot: -34, delay: 30, pts: [[54.2, 50.6], [59.8, 52.5], [72, 52.5], [81.1, 56.7], [100, 56], [100, 100], [66, 100], [65, 97], [61.5, 89.4], [63.6, 83.2], [61.2, 77.1], [57, 71.2], [59.4, 66], [56.3, 60.5], [52.1, 55.1]] },
  { fx: 60, fy: 300, rot: 22, delay: 15, pts: [[52.1, 55.1], [56.3, 60.5], [59.4, 66], [57, 71.2], [61.2, 77.1], [63.6, 83.2], [61.5, 89.4], [65, 97], [66, 100], [16, 100], [29.4, 80.9], [36.4, 70.4], [42, 65.2], [43.4, 58.2]] },
  { fx: -220, fy: 230, rot: -40, delay: 35, pts: [[43.4, 58.2], [42, 65.2], [36.4, 70.4], [29.4, 80.9], [16, 100], [0, 100], [0, 68], [16.8, 62.2], [23.1, 63.8], [30.8, 61.9], [37.8, 57.4]] },
  { fx: -320, fy: 20, rot: -28, delay: 5, pts: [[51, 46.3], [54.2, 50.6], [52.1, 55.1], [43.4, 58.2], [37.8, 57.4], [30.8, 61.9], [23.1, 63.8], [16.8, 62.2], [0, 68], [0, 36], [20.3, 41.1], [26.6, 39.7], [35, 42.6], [40.9, 44], [48.6, 42.1]] },
  { fx: -200, fy: -240, rot: 30, delay: 25, pts: [[48.6, 42.1], [40.9, 44], [35, 42.6], [26.6, 39.7], [20.3, 41.1], [0, 36], [0, 0], [40, 0], [41.3, 5.2], [42, 15.6], [44.1, 24.6], [46.5, 33.3]] },
];

/* Strictly POSITIVE delays & bottom below screen so lanterns rise smoothly from below after fireworks */
const CLIMAX_ASCENDING_LANTERNS = [
  { left: '8%', width: '54px', dur: '10.5s', delay: '0s', dx: '22px', rot: '-5deg' },
  { left: '87%', width: '58px', dur: '10.2s', delay: '0.55s', dx: '-22px', rot: '6deg' },
  { left: '18%', width: '38px', dur: '12.2s', delay: '1.15s', dx: '14px', rot: '4deg' },
  { left: '78%', width: '42px', dur: '11.6s', delay: '1.7s', dx: '-16px', rot: '-5deg' },
  { left: '28%', width: '28px', dur: '13.4s', delay: '2.3s', dx: '-10px', rot: '-3deg' },
  { left: '70%', width: '30px', dur: '12.8s', delay: '2.85s', dx: '14px', rot: '5deg' },
];

function buildDigitStrip(fromChar: string, toChar: string, extraFullTurns: number): string[] {
  const fromNum = Number.parseInt(fromChar, 10);
  const toNum = Number.parseInt(toChar, 10);
  if (Number.isNaN(fromNum) || Number.isNaN(toNum)) {
    return [fromChar, toChar];
  }
  const delta = (toNum - fromNum + 10) % 10;
  const totalSteps = extraFullTurns * 10 + (delta === 0 ? 10 : delta);
  const out: string[] = [];
  for (let i = 0; i <= totalSteps; i += 1) {
    out.push(String((fromNum + i) % 10));
  }
  return out;
}

/** Screen-blended photographic firework video with warm golden-champagne color grading. */
function FireworkVideo({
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
function RoyalPlaqueButton({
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

interface ClickRippleFx {
  id: number;
  xPct: number;
  yPct: number;
}

interface MidnightLanternProps {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}

export default function MidnightLantern({ site, editorBridge }: MidnightLanternProps) {
  const config = useMemo(() => resolveMidnightLanternConfig(site), [site]);
  const c = (site.customization ?? {}) as Record<string, string>;
  const fieldFonts = site.customization?.fieldFonts as Record<string, string> | undefined;
  const globalFont = site.font || 'Adelora';

  const getAdeloraFont = (fieldId: string) =>
    resolveFieldFont(fieldId, fieldFonts, globalFont, 'Georgia, serif');
  const getActivistsFont = (fieldId: string) =>
    resolveFieldFont(fieldId, fieldFonts, 'Activists', '"Adelora", serif');

  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCtrlRef = useRef<TangledRiverCanvasController | null>(null);
  const [layoutMode, setLayoutMode] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    const el = stageRootRef.current;
    if (!el || typeof window === 'undefined') return;
    const syncLayout = () => {
      const w = el.clientWidth || window.innerWidth;
      setLayoutMode(w < 768 ? 'mobile' : 'desktop');
      canvasCtrlRef.current?.resize();
    };
    syncLayout();
    const ro = new ResizeObserver(syncLayout);
    ro.observe(el);
    window.addEventListener('resize', syncLayout);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncLayout);
    };
  }, []);

  const isMobile = layoutMode === 'mobile';

  // Scene State Machine
  const [scene, setScene] = useState<SceneId>(1);
  const [sceneVisitKey, setSceneVisitKey] = useState(0);
  const [s1Releasing, setS1Releasing] = useState(false);

  useEffect(() => {
    if (!editorBridge?.activePageId) return;
    const mapped = PAGE_ID_TO_SCENE[editorBridge.activePageId];
    if (mapped && mapped !== scene) {
      setScene(mapped);
      setSceneVisitKey((k) => k + 1);
      setS1Releasing(false);
    }
  }, [editorBridge?.activePageId, scene]);

  const navigateScene = useCallback(
    (next: SceneId) => {
      setScene(next);
      setSceneVisitKey((k) => k + 1);
      setS1Releasing(false);
      editorBridge?.onActivePageChange(SCENE_PAGE_IDS[next]);
    },
    [editorBridge]
  );

  // Persistent 60fps Living River Lantern, Water Ripple & Firework Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctrl = new TangledRiverCanvasController(canvas);
    canvasCtrlRef.current = ctrl;
    ctrl.start();
    return () => {
      ctrl.stop();
      canvasCtrlRef.current = null;
    };
  }, []);

  // Persistent Dual Audio + YouTube Engine with Volume & Start-Time Support
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const sfxElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<MidnightLanternAudioEngine | null>(null);
  const [activeSongIdx, setActiveSongIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.78);

  useEffect(() => {
    const engine = new MidnightLanternAudioEngine();
    engine.attachAudioElement(audioElRef.current);
    engine.attachSfxElement(sfxElRef.current);
    engine.setVolume(0.78);
    audioEngineRef.current = engine;
    return () => {
      engine.destroy();
      audioEngineRef.current = null;
    };
  }, []);

  const songs = config.favoriteSongs.songs;
  const safeSongIdx = Math.min(activeSongIdx, Math.max(0, songs.length - 1));
  const currentSong = songs[safeSongIdx] ?? songs[0];

  // Pre-warm YouTube player if first song uses a YouTube link so mobile gesture unlock works cleanly
  useEffect(() => {
    if (currentSong?.audioUrl) {
      audioEngineRef.current?.preloadYouTubeTrack(
        currentSong.audioUrl,
        currentSong.startTimeSec
      );
    }
  }, [currentSong?.audioUrl, currentSong?.startTimeSec]);

  const handleVolumeChange = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    audioEngineRef.current?.setVolume(clamped);
  }, []);

  // Scene 02: 3D Flip-from-Sleeve-to-Player Disc Animation State
  const [discFlipNonce, setDiscFlipNonce] = useState(0);
  const [isDiscFlipping, setIsDiscFlipping] = useState(false);
  const discFlipTimerRef = useRef<number | null>(null);

  const triggerDiscFlipAnimation = useCallback(() => {
    if (discFlipTimerRef.current !== null) {
      window.clearTimeout(discFlipTimerRef.current);
    }
    setIsDiscFlipping(true);
    setDiscFlipNonce((n) => n + 1);
    discFlipTimerRef.current = window.setTimeout(() => {
      setIsDiscFlipping(false);
      discFlipTimerRef.current = null;
    }, 700);
  }, []);

  useEffect(() => {
    if (scene === 2) {
      triggerDiscFlipAnimation();
    }
    return () => {
      if (discFlipTimerRef.current !== null) {
        window.clearTimeout(discFlipTimerRef.current);
      }
    };
  }, [scene, sceneVisitKey, triggerDiscFlipAnimation]);

  const handleTogglePlay = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine || !currentSong) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      engine.play(currentSong.audioUrl, currentSong.startTimeSec);
      setIsPlaying(true);
    }
  }, [currentSong, isPlaying]);

  const handleSelectSong = useCallback(
    (nextIdx: number, toggleIfSame = false) => {
      if (songs.length === 0) return;
      const wrapped = ((nextIdx % songs.length) + songs.length) % songs.length;
      if (wrapped === safeSongIdx) {
        if (toggleIfSame) handleTogglePlay();
        return;
      }
      setActiveSongIdx(wrapped);
      triggerDiscFlipAnimation();
      const nextTrack = songs[wrapped];
      if (nextTrack && audioEngineRef.current) {
        audioEngineRef.current.switchTrack(
          nextTrack.audioUrl,
          true,
          nextTrack.startTimeSec
        );
        setIsPlaying(true);
      }
    },
    [songs, safeSongIdx, handleTogglePlay, triggerDiscFlipAnimation]
  );

  // Scene 02 Circular 5-Song Wheel Scroll & Drag State
  const wheelCooldownRef = useRef<number>(0);
  const wheelDragRef = useRef<{
    pointerId: number;
    startPos: number;
    didStep: boolean;
  } | null>(null);

  const handleSongWheelScroll = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(primaryDelta) < 8) return;
      const now = performance.now();
      if (now - wheelCooldownRef.current < 210) return;
      wheelCooldownRef.current = now;
      handleSelectSong(safeSongIdx + (primaryDelta > 0 ? 1 : -1), false);
    },
    [handleSelectSong, safeSongIdx]
  );

  // Scene 02 Volume Fader Pointer Drag Helper
  const faderTrackRef = useRef<HTMLDivElement | null>(null);
  const updateVolumeFromPointer = useCallback(
    (clientY: number) => {
      const el = faderTrackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      // Top of fader = 100% volume (1.0), Bottom of fader = 0% volume (0.0)
      const ratio = 1 - (clientY - rect.top) / rect.height;
      handleVolumeChange(ratio);
    },
    [handleVolumeChange]
  );

  // Scene 01: Interactive Sky Fireworks & Water Ripples + Drifting Realistic Water Lotuses
  const [lotusOffsets, setLotusOffsets] = useState<Array<{ dx: number; dy: number }>>(() =>
    SCENE1_WATER_LOTUSES.map(() => ({ dx: 0, dy: 0 }))
  );
  const [waterClickRipples, setWaterClickRipples] = useState<ClickRippleFx[]>([]);
  const rippleIdRef = useRef(1);

  const spawnInteractiveWaterFx = useCallback((normX: number, normY: number) => {
    canvasCtrlRef.current?.spawnWaterRipple(normX, normY, 1.25);
    const nextId = rippleIdRef.current++;
    setWaterClickRipples((prev) => [
      ...prev.slice(-6),
      { id: nextId, xPct: normX * 100, yPct: normY * 100 },
    ]);
    window.setTimeout(() => {
      setWaterClickRipples((prev) => prev.filter((r) => r.id !== nextId));
    }, 1400);
  }, []);

  const handleScene1StageClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('button') ||
        target?.closest('[data-canvas-editable]') ||
        target?.closest('input')
      ) {
        return;
      }
      const root = stageRootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const normX = (e.clientX - rect.left) / rect.width;
      const normY = (e.clientY - rect.top) / rect.height;

      // Sky click (above the river horizon ~63%) -> Launch celebratory firework!
      if (normY < 0.63) {
        canvasCtrlRef.current?.launchInteractiveSkyFirework(normX, normY);
        return;
      }

      // Water click -> Spawn water ripples AND gently push nearby water lotuses across the river!
      spawnInteractiveWaterFx(normX, normY);
      setLotusOffsets((prev) =>
        SCENE1_WATER_LOTUSES.map((lotus, idx) => {
          const cur = prev[idx] ?? { dx: 0, dy: 0 };
          const curNormX = lotus.normX + cur.dx / rect.width;
          const curNormY = lotus.normY + cur.dy / rect.height;
          const vx = curNormX - normX;
          const vy = curNormY - normY;
          const dist = Math.hypot(vx, vy);
          if (dist > 0.42) return cur;

          const pushStrength = (1 - dist / 0.42) * (isMobile ? 28 : 42);
          const angle = dist < 0.005 ? idx * 1.1 : Math.atan2(vy, vx);
          const nextDx = Math.max(-72, Math.min(72, cur.dx + Math.cos(angle) * pushStrength));
          const nextDy = Math.max(-24, Math.min(24, cur.dy + Math.sin(angle) * pushStrength * 0.45));
          return { dx: nextDx, dy: nextDy };
        })
      );
    },
    [isMobile, spawnInteractiveWaterFx]
  );

  // Candlelight Optical Exposure Dissolve
  const [exposureKey, setExposureKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimersRef = useRef<number[]>([]);

  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((t) => window.clearTimeout(t));
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => clearTransitionTimers, [clearTransitionTimers]);

  const triggerExposureTransition = useCallback(
    (targetScene: SceneId) => {
      if (isTransitioning) return;
      clearTransitionTimers();
      setIsTransitioning(true);
      setExposureKey((k) => k + 1);

      const tSwap = window.setTimeout(() => {
        navigateScene(targetScene);
      }, 360);

      const tDone = window.setTimeout(() => {
        setIsTransitioning(false);
      }, 1050);

      transitionTimersRef.current = [tSwap, tDone];
    },
    [isTransitioning, clearTransitionTimers, navigateScene]
  );

  const handleOpenStory = useCallback(() => {
    if (s1Releasing || isTransitioning) return;
    if (currentSong && audioEngineRef.current) {
      audioEngineRef.current.unlockAndPlay(
        currentSong.audioUrl,
        currentSong.startTimeSec
      );
      setIsPlaying(true);
    }
    canvasCtrlRef.current?.launchInteractiveSkyFirework(0.5, 0.28);
    setS1Releasing(true);
    const t = window.setTimeout(() => {
      navigateScene(2);
    }, 520);
    transitionTimersRef.current.push(t);
  }, [s1Releasing, isTransitioning, currentSong, navigateScene]);

  // Scene 03: Submerged Floating River Crate (Figma 64:56) + Sequential 2-Tap White Circle Unlock
  const memoryCards = config.memories.cards;
  const [openedCrateItems, setOpenedCrateItems] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [crateTapCounts, setCrateTapCounts] = useState<number[]>([0, 0, 0, 0, 0]);
  const [boxLidOpened, setBoxLidOpened] = useState<boolean>(false);
  const [crateShake, setCrateShake] = useState<{
    idx: number;
    mode: 'tap1' | 'tap2' | 'reopen';
    nonce: number;
  } | null>(null);
  const [crateModalIdx, setCrateModalIdx] = useState<number | null>(null);
  const crateTimersRef = useRef<number[]>([]);

  const clearCrateTimers = useCallback(() => {
    crateTimersRef.current.forEach((t) => window.clearTimeout(t));
    crateTimersRef.current = [];
  }, []);

  useEffect(() => clearCrateTimers, [clearCrateTimers]);

  useEffect(() => {
    if (crateModalIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCrateModalIdx(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [crateModalIdx]);

  // Auto-open matching keepsake card when user selects moment_N_* in the editor sidebar
  useEffect(() => {
    if (!editorBridge?.selectedFieldId || scene !== 3) return;
    const match = editorBridge.selectedFieldId.match(/^moment_(\d+)_/);
    if (match) {
      const idx = Number(match[1]) - 1;
      if (idx >= 0 && idx < memoryCards.length) {
        if (idx === 2) setBoxLidOpened(true);
        setCrateModalIdx(idx);
      }
    }
  }, [editorBridge?.selectedFieldId, scene, memoryCards.length]);

  const nextGuidedCrateIdx = useMemo(() => {
    const firstUnopened = openedCrateItems.findIndex((opened) => !opened);
    return firstUnopened; // 0 -> 1 -> 2 -> 3 -> 4 -> -1 once all 5 have been opened in order
  }, [openedCrateItems]);

  const openedCrateCount = useMemo(
    () => openedCrateItems.filter(Boolean).length,
    [openedCrateItems]
  );

  const handleTapCrateItem = useCallback(
    (idx: number) => {
      if (crateShake?.mode === 'tap2') return;

      // In Customize Editor or after all 5 keepsakes have been unlocked in order: allow direct revisit
      if (editorBridge || nextGuidedCrateIdx === -1) {
        clearCrateTimers();
        setCrateShake((prev) => ({ idx, mode: 'reopen', nonce: (prev?.nonce ?? 0) + 1 }));
        canvasCtrlRef.current?.spawnWaterRipple(0.5, 0.82, 1.05);
        if (idx === 2) setBoxLidOpened(true);
        const tOpen = window.setTimeout(() => {
          setCrateShake(null);
          setOpenedCrateItems((prev) => prev.map((v, i) => (i === idx ? true : v)));
          setCrateModalIdx(idx);
        }, 280);
        crateTimersRef.current.push(tOpen);
        return;
      }

      // Enforce strict sequential white-circle order while discovering 1 -> 5
      if (idx !== nextGuidedCrateIdx) return;

      const currentTaps = crateTapCounts[idx] ?? 0;
      const sparkNormX = 0.28 + idx * 0.11;

      if (currentTaps === 0) {
        // 1st Tap of 2: Object wobbles/rattles loose & white circle advances to half-unlocked!
        clearCrateTimers();
        setCrateTapCounts((prev) => prev.map((v, i) => (i === idx ? 1 : v)));
        setCrateShake((prev) => ({ idx, mode: 'tap1', nonce: (prev?.nonce ?? 0) + 1 }));
        canvasCtrlRef.current?.spawnWaterRipple(0.5, 0.82, 0.95);
        canvasCtrlRef.current?.burstAt(sparkNormX, 0.56);
        const tEndWobble = window.setTimeout(() => {
          setCrateShake((cur) => (cur?.mode === 'tap1' ? null : cur));
        }, 400);
        crateTimersRef.current.push(tEndWobble);
        return;
      }

      // 2nd Tap of 2: Vigorous rattle-open -> Carved Box lid swings open -> Photo Card pops up!
      clearCrateTimers();
      setCrateTapCounts((prev) => prev.map((v, i) => (i === idx ? 2 : v)));
      setCrateShake((prev) => ({ idx, mode: 'tap2', nonce: (prev?.nonce ?? 0) + 1 }));
      canvasCtrlRef.current?.spawnWaterRipple(0.5, 0.82, 1.35);

      if (idx === 2) {
        const tLid = window.setTimeout(() => {
          setBoxLidOpened(true);
        }, 210);
        crateTimersRef.current.push(tLid);
      }

      const tReveal = window.setTimeout(() => {
        setCrateShake(null);
        setOpenedCrateItems((prev) => prev.map((v, i) => (i === idx ? true : v)));
        setCrateTapCounts((prev) => prev.map((v, i) => (i === idx ? 0 : v)));
        canvasCtrlRef.current?.burstAt(0.5, 0.46);
        setCrateModalIdx(idx);
      }, 480);
      crateTimersRef.current.push(tReveal);
    },
    [
      crateShake?.mode,
      editorBridge,
      nextGuidedCrateIdx,
      crateTapCounts,
      clearCrateTimers,
    ]
  );

  // Scene 04: Single Hero Lantern Tap-Tap-Tap (0 -> 4) -> Crack -> Explode -> Z-Axis Photo Pile
  const collagePhotos = config.moreMemories.photos;
  const [lanternTaps, setLanternTaps] = useState<number>(0);
  const [topPileCardIdx, setTopPileCardIdx] = useState<number | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const lightboxSwipeRef = useRef<number | null>(null);
  const lanternBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scene === 4) {
      // In editor mode, reveal the 6-photo stack right away if a collage field is selected
      const editingCollage = Boolean(
        editorBridge?.selectedFieldId && editorBridge.selectedFieldId.startsWith('collage_')
      );
      setLanternTaps(editingCollage ? 4 : 0);
      setTopPileCardIdx(null);
    }
  }, [scene, sceneVisitKey]);

  useEffect(() => {
    if (
      scene === 4 &&
      editorBridge?.selectedFieldId &&
      editorBridge.selectedFieldId.startsWith('collage_')
    ) {
      setLanternTaps(4);
      const m = editorBridge.selectedFieldId.match(/^collage_(\d+)_/);
      if (m) {
        setTopPileCardIdx(Number(m[1]) - 1);
      }
    }
  }, [scene, editorBridge?.selectedFieldId]);

  const handleTapShatterLantern = useCallback(() => {
    if (lanternTaps >= 4) return;
    const next = lanternTaps + 1;
    if (next < 4) {
      // Impact shake grows stronger with each crack stage (Web Animations keeps cracks mounted)
      const amp = 3 + next * 2;
      const rot = 1.4 + next * 1.2;
      lanternBodyRef.current?.animate(
        [
          { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
          { transform: `translate3d(${-amp}px, -1px, 0) rotate(${-rot}deg)`, offset: 0.18 },
          { transform: `translate3d(${amp}px, 1px, 0) rotate(${rot}deg)`, offset: 0.38 },
          { transform: `translate3d(${-amp * 0.6}px, 0, 0) rotate(${-rot * 0.6}deg)`, offset: 0.58 },
          { transform: `translate3d(${amp * 0.3}px, 0, 0) rotate(${rot * 0.3}deg)`, offset: 0.78 },
          { transform: 'translate3d(0, 0, 0) rotate(0deg)' },
        ],
        { duration: 380 + next * 40, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' }
      );
    } else {
      // Shatter: sparks burst from the crack impact point, not a random spot
      canvasCtrlRef.current?.burstAt(0.5, 0.49);
      window.setTimeout(() => {
        canvasCtrlRef.current?.burstAt(0.44, 0.47);
        canvasCtrlRef.current?.burstAt(0.56, 0.52);
      }, 120);
    }
    setLanternTaps(next);
  }, [lanternTaps]);

  /** Glowing crack network: multi-pass incandescent fissure bloom + directional light shafts
      strictly aligned with each crack crevice (zero detached circular glow) */
  const renderLanternCracks = (taps: number, flashOut = false) => {
    const visible = LANTERN_CRACKS.filter((cr) => cr.stage <= taps);
    const beams = visible.filter((cr) => cr.beamLen && cr.beamAtTap === taps);
    const suffix = flashOut ? 'f' : 'a';
    const bloomOpacity = flashOut ? 1 : taps === 1 ? 0.72 : taps === 2 ? 0.9 : 1;
    const beamBoost = flashOut ? 1.45 : 1;

    return (
      <svg
        viewBox={`0 0 ${LANTERN_IMG_W} ${LANTERN_IMG_H}`}
        preserveAspectRatio="none"
        className={`${styles.s4CrackOverlaySvg} ${flashOut ? styles.s4CrackFlashOut : ''}`}
        aria-hidden="true"
      >
        <defs>
          <filter
            id={`ml-crack-outer-${suffix}`}
            filterUnits="userSpaceOnUse"
            x="-260"
            y="-260"
            width="806"
            height="943"
          >
            <feGaussianBlur stdDeviation={flashOut ? '16' : '12'} />
          </filter>
          <filter
            id={`ml-crack-mid-${suffix}`}
            filterUnits="userSpaceOnUse"
            x="-260"
            y="-260"
            width="806"
            height="943"
          >
            <feGaussianBlur stdDeviation="3.8" />
          </filter>
          <filter
            id={`ml-beam-soft-${suffix}`}
            filterUnits="userSpaceOnUse"
            x="-260"
            y="-260"
            width="806"
            height="943"
          >
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          {beams.map((cr) => {
            const b = buildCrackBeam(cr, beamBoost);
            return (
              <linearGradient
                key={`g-${cr.id}-${suffix}`}
                id={`ml-beam-grad-${cr.id}-${suffix}`}
                gradientUnits="userSpaceOnUse"
                x1={b.x1}
                y1={b.y1}
                x2={b.x2}
                y2={b.y2}
              >
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
                <stop offset="22%" stopColor="#FFE9A3" stopOpacity="0.82" />
                <stop offset="58%" stopColor="#FFAF40" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#FF9624" stopOpacity="0" />
              </linearGradient>
            );
          })}
        </defs>

        {/* Directional light shafts streaming strictly along each active crack crevice */}
        {beams.length > 0 && (
          <g
            key={`beams-${taps}-${suffix}`}
            className={flashOut ? undefined : styles.s4CrackBeams}
            style={{ mixBlendMode: 'screen' }}
          >
            <g filter={`url(#ml-beam-soft-${suffix})`}>
              {beams.map((cr) => {
                const b = buildCrackBeam(cr, beamBoost);
                return (
                  <polygon
                    key={`outer-${cr.id}`}
                    points={b.poly}
                    fill={`url(#ml-beam-grad-${cr.id}-${suffix})`}
                  />
                );
              })}
            </g>
            {beams.map((cr) => {
              const b = buildCrackBeam(cr, beamBoost * 0.85);
              return (
                <polygon
                  key={`core-${cr.id}`}
                  points={b.corePoly}
                  fill={`url(#ml-beam-grad-${cr.id}-${suffix})`}
                  opacity={flashOut ? 0.96 : 0.8}
                />
              );
            })}
          </g>
        )}

        {/* Multi-pass incandescent crevice glow hugging every jagged crack path */}
        <g className={flashOut ? undefined : styles.s4CrackGlowFlicker}>
          {visible.map((cr) => {
            const isNew = !flashOut && cr.stage === taps;
            const growCls = isNew ? styles.s4CrackGrow : '';
            const d = crackPathD(cr.pts);
            return (
              <g key={cr.id}>
                {/* Subtle scorched paper tear lip grounding the crack on the lantern */}
                {!flashOut && (
                  <path
                    d={d}
                    pathLength={1}
                    className={growCls}
                    fill="none"
                    stroke="#4B1D05"
                    strokeOpacity={0.5}
                    strokeWidth={cr.w * 2.1}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {/* Wide warm amber crevice halo strictly shaped like the crack */}
                <path
                  d={d}
                  pathLength={1}
                  className={growCls}
                  fill="none"
                  stroke="#FF9D24"
                  strokeOpacity={bloomOpacity}
                  strokeWidth={cr.w * (flashOut ? 13 : 9.5)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={`url(#ml-crack-outer-${suffix})`}
                  style={{ mixBlendMode: 'screen' }}
                />
                {/* Hot golden-yellow inner glow along the crack */}
                <path
                  d={d}
                  pathLength={1}
                  className={growCls}
                  fill="none"
                  stroke="#FFE28F"
                  strokeOpacity={0.96}
                  strokeWidth={cr.w * (flashOut ? 5.2 : 3.8)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={`url(#ml-crack-mid-${suffix})`}
                  style={{ mixBlendMode: 'screen' }}
                />
                {/* Crisp white-hot filament pouring right through the torn crevice */}
                <path
                  d={d}
                  pathLength={1}
                  className={growCls}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={cr.w * (flashOut ? 1.5 : 1.05)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
        </g>
      </svg>
    );
  };

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      else if (e.key === 'ArrowRight') {
        setLightboxIdx((i) => (i === null ? 0 : (i + 1) % collagePhotos.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIdx((i) =>
          i === null ? 0 : (i - 1 + collagePhotos.length) % collagePhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, collagePhotos.length]);

  // Scene 05: Choreographed Midnight 2026 -> 2027 Sequence
  // Order: 1. Solo Hero Firework -> 2. Accompanying Fireworks -> 3. Lanterns Rise Smoothly From Below
  const [s5Phase, setS5Phase] = useState<Scene5Phase>('calm');
  const [s5RunNonce, setS5RunNonce] = useState(0);
  const s5BlurRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const s5EditorRunRef = useRef(false);

  const digitStrips = useMemo(() => {
    const fromChars = config.transition2027.fromYear.padEnd(4, '6').slice(0, 4).split('');
    const toChars = config.transition2027.toYear.padEnd(4, '7').slice(0, 4).split('');
    const turns = [1, 2, 1, 2];
    const durations = [1180, 1300, 1380, 1460];
    return fromChars.map((fc, idx) => ({
      strip: buildDigitStrip(fc, toChars[idx], turns[idx]),
      durationMs: durations[idx],
    }));
  }, [config.transition2027.fromYear, config.transition2027.toYear]);

  // Sync Living Canvas Mode & Fireworks Intensity with Active Scene + Scene 05 Phase
  useEffect(() => {
    const ctrl = canvasCtrlRef.current;
    if (!ctrl) return;
    let mode: RiverCanvasMode = 'calm-river';
    let fw = false;
    if (scene === 1) {
      mode = 'calm-river';
      fw = true;
    } else if (scene === 2 || scene === 4) {
      mode = 'intimate-deck';
      fw = false;
    } else if (scene === 3) {
      mode = 'floating-crate';
      fw = false;
    } else if (scene === 5) {
      const multiFwActive =
        s5Phase === 'multiFireworks' ||
        s5Phase === 'lanternsRising' ||
        s5Phase === 'exiting';
      mode = multiFwActive || s5Phase === 'soloFirework' ? 'grand-climax' : 'calm-river';
      fw = multiFwActive;
    } else if (scene === 6) {
      mode = 'wishes';
      fw = false;
    }
    ctrl.setMode(mode, fw);
  }, [scene, s5Phase]);

  useEffect(() => {
    if (scene !== 5) {
      setS5Phase('calm');
      if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
      return;
    }

    if (editorBridge && !s5EditorRunRef.current) {
      setS5Phase('message');
      return;
    }
    s5EditorRunRef.current = false;

    setS5Phase('calm');
    const timers: number[] = [];
    let blurRaf = 0;

    timers.push(window.setTimeout(() => setS5Phase('message'), 600));
    timers.push(window.setTimeout(() => setS5Phase('year2026'), 3550));

    timers.push(
      window.setTimeout(() => {
        setS5Phase('rolling');
        const rollStart = performance.now();
        const rollDur = 1460;
        const animateBlur = (now: number) => {
          const p = Math.min(1, (now - rollStart) / rollDur);
          const bell = Math.sin(p * Math.PI);
          if (s5BlurRef.current) {
            s5BlurRef.current.setAttribute('stdDeviation', `0 ${(bell * 5.2).toFixed(2)}`);
          }
          if (p < 1) {
            blurRaf = window.requestAnimationFrame(animateBlur);
          } else if (s5BlurRef.current) {
            s5BlurRef.current.setAttribute('stdDeviation', '0 0');
          }
        };
        blurRaf = window.requestAnimationFrame(animateBlur);
      }, 4950)
    );

    // Beat 4a (6450ms): 2027 locks -> FIRST, 1 single main highlight firework launches & explodes!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('soloFirework');
        if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
        canvasCtrlRef.current?.launchSoloHeroFirework();
      }, 6450)
    );

    // Beat 4b (7750ms): AFTER the solo highlight firework bursts -> accompanying fireworks join in!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('multiFireworks');
      }, 7750)
    );

    // Beat 4c (8500ms): AFTER fireworks are lighting the sky -> golden lanterns rise smoothly from BELOW!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('lanternsRising');
        canvasCtrlRef.current?.startRisingLanternWave();
      }, 8500)
    );

    if (!editorBridge) {
      timers.push(
        window.setTimeout(() => {
          setS5Phase('exiting');
          triggerExposureTransition(6);
        }, 15200)
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (blurRaf) window.cancelAnimationFrame(blurRaf);
      if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
    };
  }, [scene, sceneVisitKey, s5RunNonce, editorBridge, triggerExposureTransition]);

  // Scene 06: 3D Fluid Pendulum Wish Scrolls Physically Tied Under Royal Lanterns
  const [flippedHopes, setFlippedHopes] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    if (scene === 6) {
      setFlippedHopes(editorBridge ? [true, true, false] : [false, false, false]);
    }
  }, [scene, sceneVisitKey, editorBridge]);

  const toggleHopeCard = (idx: number) => {
    setFlippedHopes((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const renderParchmentPhoto = (
    photoUrl: string,
    fieldId: string,
    label: string,
    onClick?: () => void
  ) => (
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

  const renderSubmergedBoat = () => (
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

  const camClass =
    scene === 1
      ? styles.camScene1
      : scene === 2
        ? styles.camScene2
        : scene === 3
          ? styles.camScene3
          : scene === 4
            ? styles.camScene4
            : scene === 5
              ? styles.camScene5
              : styles.camScene6;

  const isBoatDeckCloseup = scene === 2 || scene === 4;
  const areWingsParted = scene === 2 || scene === 4 || scene === 6;

  const isS5LockedOrLater =
    s5Phase === 'soloFirework' ||
    s5Phase === 'multiFireworks' ||
    s5Phase === 'lanternsRising' ||
    s5Phase === 'exiting';

  const isS5MultiFireworks =
    s5Phase === 'multiFireworks' ||
    s5Phase === 'lanternsRising' ||
    s5Phase === 'exiting';

  const isS5LanternsRising =
    s5Phase === 'lanternsRising' || s5Phase === 'exiting';

  return (
    <div
      ref={stageRootRef}
      data-layout={layoutMode}
      data-scene={scene}
      className={`${styles.stageRoot} ${editorBridge ? styles.stageEditorMode : ''}`}
    >
      {/* Hidden SVG Vertical Motion Blur Filter for Scene 05 Odometer Roll */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="ml-vertical-blur" x="-15%" y="-30%" width="130%" height="160%">
            <feGaussianBlur ref={s5BlurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      {/* Persistent Root <audio> Elements */}
      <audio ref={audioElRef} preload="auto" />
      <audio ref={sfxElRef} preload="auto" />

      {/* 1. Persistent Continuous Multi-Plane World Backdrops */}
      <div className={`${styles.worldBackdropLayer} ${camClass}`} aria-hidden="true">
        <img
          src={`${TANGLED_BASE}/river-kingdom-panorama.webp`}
          alt=""
          className={styles.panoramaImg}
          draggable={false}
        />
      </div>

      <div
        className={`${styles.boatDeckBgWrap} ${isBoatDeckCloseup ? styles.boatDeckBgVisible : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/boat-deck-closeup.webp`}
          alt=""
          className={styles.boatDeckBgImg}
          draggable={false}
        />
        <div className={styles.boatDeckVignette} />
      </div>

      {/* 2. Persistent 60fps Living River Lanterns, Water Ripples & Champagne Fireworks */}
      <canvas ref={canvasRef} className={styles.riverCanvas} aria-hidden="true" />

      {/* 2b. Root-Level Screen-Blended Photographic Fireworks */}
      {scene === 1 && (
        <FireworkVideo
          style={{
            top: isMobile ? '-6%' : '-14%',
            right: isMobile ? '-24%' : '4%',
            height: isMobile ? '74%' : '88%',
            aspectRatio: '772 / 1373',
            transform: 'rotate(14deg)',
            opacity: 0.56,
          }}
          playbackRate={0.88}
        />
      )}
      {scene === 5 && isS5MultiFireworks && (
        <>
          <FireworkVideo
            fadeIn
            style={{
              top: isMobile ? '-12%' : '-22%',
              left: isMobile ? '-20%' : '2%',
              height: isMobile ? '102%' : '116%',
              aspectRatio: '772 / 1373',
              transform: 'rotate(-15deg)',
            }}
            playbackRate={0.94}
          />
          <FireworkVideo
            fadeIn
            style={{
              top: isMobile ? '-14%' : '-20%',
              right: isMobile ? '-20%' : '2%',
              height: isMobile ? '104%' : '116%',
              aspectRatio: '772 / 1373',
              transform: 'rotate(15.5deg)',
            }}
            playbackRate={1.04}
            startOffsetSec={1.7}
          />
        </>
      )}

      {/* 3. Persistent Theater-Wing Rim-Lit Weeping Willow Boughs & Depth-of-Field Bokeh Lanterns */}
      <div
        className={`${styles.wingWillowLeft} ${areWingsParted ? styles.wingWillowPartedLeft : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/willow-bough-corner.webp`}
          alt=""
          className={styles.wingWillowImgLeft}
          draggable={false}
        />
      </div>
      <div
        className={`${styles.wingWillowRight} ${areWingsParted ? styles.wingWillowPartedRight : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/willow-bough-corner.webp`}
          alt=""
          className={styles.wingWillowImgRight}
          draggable={false}
        />
      </div>

      <img
        src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${styles.fgBokehLanternLeft} ${isBoatDeckCloseup ? styles.fgLanternTucked : ''}`}
      />
      <img
        src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${styles.fgBokehLanternRight} ${isBoatDeckCloseup ? styles.fgLanternTucked : ''}`}
      />

      {/* Top Controls (Scenes 02 - 06) */}
      {scene >= 2 && currentSong && (
        <button
          type="button"
          className={styles.audioToggleBtn}
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          data-testid="floating-audio-pill"
        >
          {isPlaying ? (
            <Pause size={13} strokeWidth={2} />
          ) : isUsableAudioSource(currentSong.audioUrl) ? (
            <Play size={13} strokeWidth={2} />
          ) : (
            <Volume2 size={14} strokeWidth={1.8} />
          )}
          <span className={styles.audioToggleTrack}>{currentSong.title}</span>
        </button>
      )}

      {(scene === 2 || scene === 3 || scene === 4) && (
        <button
          type="button"
          className={styles.backNavBtn}
          onClick={() => navigateScene((scene - 1) as SceneId)}
          aria-label="Previous scene"
          data-testid="scene-back-btn"
        >
          <ChevronLeft size={17} strokeWidth={1.9} />
        </button>
      )}

      {/* =====================================================================
          SCENE 01: THE BOAT ON THE QUIET RIVER
          - No center lantern blocking the view
          - Golden lantern-glow CTA button unobstructed above the boat
          - Smaller water-submerged boat with live water ripples
          - Multi-scale realistic water-lotuses with ripples that drift when water is clicked
          - Sky clicks spawn fireworks; water clicks spawn ripples + drift lotuses
          ===================================================================== */}
      {scene === 1 && (
        <section
          key={`s1-${sceneVisitKey}`}
          className={`${styles.sceneLayer} ${styles.s1InteractiveSurface}`}
          aria-label="Opening Scene"
          onClick={handleScene1StageClick}
        >
          {/* Interactive Click Water Ripple Rings */}
          {waterClickRipples.map((rp) => (
            <div
              key={rp.id}
              className={styles.interactiveWaterRipple}
              style={{ left: `${rp.xPct}%`, top: `${rp.yPct}%` }}
              aria-hidden="true"
            />
          ))}

          {/* Multi-Scale Realistic Water-Lotus Flowers Blended into the River with Ripples */}
          {SCENE1_WATER_LOTUSES.map((lotus, idx) => {
            const offset = lotusOffsets[idx] ?? { dx: 0, dy: 0 };
            const sizePx = isMobile ? lotus.mobilePx : lotus.desktopPx;
            return (
              <div
                key={lotus.id}
                className={styles.waterLotusDriftWrap}
                style={{
                  left: `${lotus.normX * 100}%`,
                  top: `${lotus.normY * 100}%`,
                  width: `${sizePx}px`,
                  opacity: lotus.opacity,
                  transform: `translate3d(calc(-50% + ${offset.dx.toFixed(1)}px), calc(-50% + ${offset.dy.toFixed(1)}px), 0)`,
                }}
                aria-hidden="true"
              >
                <div
                  className={styles.waterLotusBuoyancy}
                  style={{ '--lotus-delay': lotus.delay } as React.CSSProperties}
                >
                  <div className={styles.lotusRippleRing} />
                  <img
                    src={`${TANGLED_BASE}/realistic-water-lotus.svg`}
                    alt=""
                    draggable={false}
                    className={styles.realisticLotusImg}
                  />
                </div>
              </div>
            );
          })}

          {/* Calm Reading Sanctuary Halo Behind Hero Text */}
          <div className={styles.s1ReadingHalo} aria-hidden="true" />

          <div className={styles.s1HeroStack}>
            <div className={styles.s1CrestRow}>
              <img
                src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                alt=""
                aria-hidden="true"
                draggable={false}
                className={styles.s1SunCrestIcon}
              />
              <div className={styles.s1Eyebrow}>
                <CanvasEditableText
                  fieldId="chapter_label"
                  value={c.chapter_label ?? ''}
                  fallback={config.opening.chapterLabel}
                  fontFamily={getActivistsFont('chapter_label')}
                  tag="span"
                  maxLength={32}
                  className={styles.s1ChapterLower}
                  bridge={editorBridge}
                />
                <span aria-hidden="true">•</span>
                <span>For</span>
                <CanvasEditableText
                  fieldId="recipient_name"
                  value={c.recipient_name ?? ''}
                  fallback={config.opening.recipientName}
                  fontFamily={getActivistsFont('recipient_name')}
                  tag="span"
                  maxLength={36}
                  bridge={editorBridge}
                />
              </div>
              <img
                src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                alt=""
                aria-hidden="true"
                draggable={false}
                className={styles.s1SunCrestIcon}
              />
            </div>

            <CanvasEditableText
              fieldId="headline"
              value={c.headline ?? ''}
              fallback={config.opening.headline}
              fontFamily={getAdeloraFont('headline')}
              tag="h1"
              maxLength={80}
              className={styles.s1Headline}
              bridge={editorBridge}
            />

            <div className={styles.s1Sender}>
              <span>From </span>
              <CanvasEditableText
                fieldId="sender_name"
                value={c.sender_name ?? ''}
                fallback={config.opening.senderName}
                fontFamily={getAdeloraFont('sender_name')}
                tag="span"
                maxLength={36}
                bridge={editorBridge}
              />
            </div>

            {/* Golden Lantern-Glow CTA Button (No center lantern blocking the river & boat!) */}
            <div className={styles.s1CtaWrap}>
              <RoyalPlaqueButton
                variant="gold"
                onClick={handleOpenStory}
                testId="scene1-open-cta"
              >
                <CanvasEditableText
                  fieldId="cta_label"
                  value={c.cta_label ?? ''}
                  fallback={config.opening.ctaLabel}
                  fontFamily={getAdeloraFont('cta_label')}
                  tag="span"
                  maxLength={34}
                  bridge={editorBridge}
                />
              </RoyalPlaqueButton>
            </div>
          </div>

          {/* Smaller Water-Submerged Couple Boat with Animated Hull Ripples */}
          {renderSubmergedBoat()}
        </section>
      )}

      {/* =====================================================================
          SCENE 02: CIRCULAR 5-SONG DISC WHEEL -> 3D FLIP TO CARVED DISC DRIVER
          - Left (Top Arc on Mobile): Circular Scrollable 5-Song Wheel where the
            selected card's black disc sticks out HALFWAY (50%) and unselected
            cards peek out slightly (14%)
          - Right: Carved Mahogany & Antique Brass Top-Down Disc Driver + Volume Fader
          - Below Player: Mood Label, YouTube Song Title/Artist & Live Audio Spectrum
          ===================================================================== */}
      {scene === 2 && currentSong && (
        <section
          key={`s2-${sceneVisitKey}`}
          className={styles.sceneLayer}
          aria-label="Our Favorite Songs"
        >
          <header className={styles.s2TopHeader}>
            <CanvasEditableText
              fieldId="songs_section_title"
              value={c.songs_section_title ?? ''}
              fallback={config.favoriteSongs.sectionTitle}
              fontFamily={getAdeloraFont('songs_section_title')}
              tag="h2"
              maxLength={48}
              className={styles.s3TitleText}
              bridge={editorBridge}
            />
          </header>

          <div className={styles.s2VinylWorkspace}>
            {/* Left Column (Top Curved Carousel on Mobile): Circular Scrollable 5-Song Disc Wheel */}
            <div
              className={styles.s2SleevesCol}
              onWheel={handleSongWheelScroll}
              onPointerDown={(e) => {
                wheelDragRef.current = {
                  pointerId: e.pointerId,
                  startPos: isMobile ? e.clientX : e.clientY,
                  didStep: false,
                };
              }}
              onPointerMove={(e) => {
                const drag = wheelDragRef.current;
                if (!drag || drag.pointerId !== e.pointerId) return;
                const currPos = isMobile ? e.clientX : e.clientY;
                const delta = currPos - drag.startPos;
                const threshold = isMobile ? 34 : 42;
                if (Math.abs(delta) >= threshold) {
                  drag.startPos = currPos;
                  drag.didStep = true;
                  // Dragging up/left advances to next song around the wheel; down/right goes previous
                  handleSelectSong(safeSongIdx + (delta < 0 ? 1 : -1), false);
                }
              }}
              onPointerUp={() => {
                window.setTimeout(() => {
                  wheelDragRef.current = null;
                }, 40);
              }}
              onPointerCancel={() => {
                wheelDragRef.current = null;
              }}
              data-testid="scene2-song-wheel"
            >
              <div className={styles.s2CircularWheelStage}>
                {songs.map((song, idx) => {
                  const total = songs.length;
                  let rel = idx - safeSongIdx;
                  if (rel > Math.floor(total / 2)) rel -= total;
                  if (rel < -Math.floor(total / 2)) rel += total;

                  const isActive = rel === 0;
                  const absRel = Math.abs(rel);

                  // Bold circular wheel arc matching reference diagram (center steps right, ±1 & ±2 curve back left)
                  const angleRad = (rel * 33 * Math.PI) / 180;
                  const wheelStyle: React.CSSProperties = isMobile
                    ? {
                        transform: `translate3d(calc(-50% + ${(
                          Math.sin(angleRad) * 114
                        ).toFixed(1)}px), calc(-50% + ${(
                          (1 - Math.cos(angleRad)) * 38
                        ).toFixed(1)}px), 0) scale(${(1 - absRel * 0.13).toFixed(3)})`,
                        zIndex: 20 - absRel * 3,
                        opacity: absRel > 2 ? 0 : 1 - absRel * 0.1,
                      }
                    : {
                        transform: `translate3d(calc(-50% + ${(
                          Math.cos(angleRad) * 176 - 134
                        ).toFixed(1)}px), calc(-50% + ${(
                          Math.sin(angleRad) * 212
                        ).toFixed(1)}px), 0) scale(${(1 - absRel * 0.065).toFixed(3)})`,
                        zIndex: 20 - absRel * 3,
                        opacity: absRel > 2 ? 0 : 1 - absRel * 0.08,
                      };

                  return (
                    <div
                      key={song.id}
                      role="button"
                      tabIndex={0}
                      className={`${styles.s2SleeveUnit} ${
                        isActive ? styles.s2SleeveUnitActive : ''
                      }`}
                      style={wheelStyle}
                      onClick={() => {
                        if (wheelDragRef.current?.didStep) return;
                        handleSelectSong(idx, true);
                        editorBridge?.onSelectField(song.audioFieldId);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectSong(idx, true);
                          editorBridge?.onSelectField(song.audioFieldId);
                        }
                      }}
                      data-testid={`song-card-${idx}`}
                      data-active={isActive ? 'true' : 'false'}
                    >
                      {/* Black Vinyl Disc: Peeks Slightly (15%) When Unselected, Extends HALFWAY OUT (50%) When Selected! */}
                      <div
                        className={`${styles.s2PeekingBlackDisc} ${
                          isActive ? styles.s2PeekingDiscHalfOut : ''
                        }`}
                        aria-hidden="true"
                      >
                        <img
                          src={`${ASSET_BASE}/vinyl-disc.webp`}
                          alt=""
                          draggable={false}
                          className={styles.s2BlackDiscImg}
                        />
                        <div className={styles.s2BlackDiscCenter} />
                      </div>

                      {/* Larger Square Royal Cream-Parchment & Gold Album Jacket Card */}
                      <div className={styles.s2AlbumJacket}>
                        <div className={styles.s2JacketCoverSlot}>
                          {isUsableMediaUrl(song.coverImage) ? (
                            <img
                              src={song.coverImage}
                              alt={song.title}
                              className={styles.s2JacketCoverImg}
                              draggable={false}
                            />
                          ) : (
                            <div className={styles.s2JacketFallback}>
                              <img
                                src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                                alt=""
                                draggable={false}
                                className={styles.s2JacketSunIcon}
                              />
                              <span className={styles.s2JacketNum}>0{idx + 1}</span>
                            </div>
                          )}
                        </div>
                        <div className={styles.s2JacketSpineLabel}>
                          <span className={styles.s2JacketSongName}>{song.title}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Carved Mahogany & Antique Brass Disc Driver + Now Playing Spectrum Card */}
            <div className={styles.s2PlayerCol}>
              <div className={styles.turntableDeckStage} data-testid="scene2-turntable">
                <img
                  src={`${TANGLED_BASE}/turntable-deck-topdown.webp`}
                  alt=""
                  className={styles.turntableDeckImg}
                  draggable={false}
                />

                {/* 3D Flipping Disc: Black Vinyl Back -> Flips 180deg -> Reveals YouTube Cover Art Spinning on Platter */}
                <div
                  key={`flip-${discFlipNonce}-${currentSong.id}`}
                  className={`${styles.platterDiscAnchor} ${
                    isDiscFlipping ? styles.platterDiscFlipping : ''
                  }`}
                  onClick={handleTogglePlay}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleTogglePlay();
                    }
                  }}
                  aria-label={isPlaying ? 'Pause turntable' : 'Play turntable'}
                >
                  <div className={styles.disc3dFlipBody}>
                    <div className={styles.discFaceBlackBack}>
                      <img
                        src={`${ASSET_BASE}/vinyl-disc.webp`}
                        alt=""
                        draggable={false}
                        className={styles.s2BlackDiscImg}
                      />
                      <div className={styles.s2BlackDiscCenter} />
                    </div>

                    <div className={styles.discFacePictureFront}>
                      <div
                        className={`${styles.pictureDiscSpinRotor} ${
                          isPlaying && !isDiscFlipping ? styles.pictureDiscSpinning : ''
                        }`}
                      >
                        <img
                          src={`${ASSET_BASE}/vinyl-disc.webp`}
                          alt=""
                          draggable={false}
                          className={styles.pictureDiscOuterRim}
                        />
                        <div className={styles.pictureDiscArtCircle}>
                          {isUsableMediaUrl(currentSong.coverImage) ? (
                            <img
                              src={currentSong.coverImage}
                              alt={currentSong.title}
                              draggable={false}
                              className={styles.pictureDiscArtImg}
                            />
                          ) : (
                            <div className={styles.pictureDiscFallbackArt}>
                              <img
                                src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                                alt=""
                                draggable={false}
                                className={styles.pictureDiscFallbackSun}
                              />
                            </div>
                          )}
                          <div className={styles.pictureDiscGrooveSheen} />
                        </div>
                        <div className={styles.pictureDiscSpindlePin} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pivoting Antique Brass S-Tonearm */}
                <img
                  src={`${TANGLED_BASE}/brass-tonearm.svg`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`${styles.turntableTonearm} ${
                    isPlaying && !isDiscFlipping ? styles.turntableTonearmPlaying : ''
                  }`}
                />

                {/* Engraved Brass Start / Stop Switch + Jewel Indicator Dot */}
                <button
                  type="button"
                  className={styles.deckStartStopHitbox}
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Stop turntable' : 'Start turntable'}
                  data-testid="turntable-start-stop"
                >
                  <span className={styles.deckStartStopLabel}>
                    {isPlaying ? 'STOP' : 'START'}
                  </span>
                </button>
                <span
                  className={`${styles.deckPowerLed} ${
                    isPlaying ? styles.deckPowerLedLit : ''
                  }`}
                  aria-hidden="true"
                />

                {/* Interactive Vertical Brass Volume Fader */}
                <div
                  ref={faderTrackRef}
                  className={styles.deckVolumeFaderTrack}
                  role="slider"
                  tabIndex={0}
                  aria-label="Music volume"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(volume * 100)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {}
                    updateVolumeFromPointer(e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons === 1) {
                      updateVolumeFromPointer(e.clientY);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      handleVolumeChange(volume + 0.08);
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      handleVolumeChange(volume - 0.08);
                    }
                  }}
                  data-testid="turntable-volume-fader"
                >
                  <div
                    className={styles.deckVolumeFillGlow}
                    style={{ height: `${Math.round(volume * 100)}%` }}
                  />
                  <div
                    className={styles.deckVolumeBrassKnob}
                    style={{ bottom: `calc(${Math.round(volume * 100)}% - 9px)` }}
                  />
                </div>

                {/* Floating Golden Musical Notes When Spinning */}
                <img
                  src={`${ASSET_BASE}/collage-note-gold.svg`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`${styles.musicBoxFloatingNote} ${
                    isPlaying ? styles.musicBoxNoteActive1 : ''
                  }`}
                />
                <img
                  src={`${ASSET_BASE}/collage-note-gold.svg`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={`${styles.musicBoxFloatingNote} ${
                    isPlaying ? styles.musicBoxNoteActive2 : ''
                  }`}
                />
              </div>

              {/* Below Disc Driver: YouTube Song Name, Singer, "Didengar saat..." & Audio Spectrum Equalizer */}
              <div className={styles.s2NowPlayingPlaque} data-testid="scene2-now-playing">
                <div className={styles.s2NowPlayingLeft}>
                  <div className={styles.s2ListenWhenBadge}>
                    <span aria-hidden="true">✦</span>
                    <CanvasEditableText
                      fieldId={currentSong.whenFieldId}
                      value={c[currentSong.whenFieldId] ?? ''}
                      fallback={currentSong.listenWhen}
                      fontFamily={getAdeloraFont(currentSong.whenFieldId)}
                      tag="span"
                      maxLength={64}
                      className={styles.s2ListenWhenText}
                      bridge={editorBridge}
                    />
                  </div>
                  <h3 className={styles.s2NowSongTitle}>{currentSong.title}</h3>
                  <p className={styles.s2NowSongArtist}>{currentSong.singer}</p>
                </div>

                {/* Warm Antique-Gold Audio Spectrum Filling the Right Side of the Card */}
                <div
                  className={`${styles.s2AudioSpectrum} ${
                    isPlaying ? styles.s2AudioSpectrumPlaying : ''
                  }`}
                  style={
                    {
                      '--vol-scale': (0.28 + volume * 0.72).toFixed(2),
                    } as React.CSSProperties
                  }
                  aria-hidden="true"
                  data-testid="scene2-audio-spectrum"
                >
                  {AUDIO_SPECTRUM_BARS.map((bar, bIdx) => (
                    <span
                      key={bIdx}
                      className={styles.s2SpectrumBar}
                      style={
                        {
                          '--bar-peak': bar.peak,
                          '--bar-rest': bar.rest,
                          '--bar-dur': bar.dur,
                          '--bar-delay': bar.delay,
                        } as React.CSSProperties
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.bottomActionDock}>
            <RoyalPlaqueButton onClick={() => navigateScene(3)} testId="scene2-next-cta">
              <CanvasEditableText
                fieldId="songs_cta_label"
                value={c.songs_cta_label ?? ''}
                fallback={config.favoriteSongs.ctaLabel}
                fontFamily={getAdeloraFont('songs_cta_label')}
                tag="span"
                maxLength={34}
                bridge={editorBridge}
              />
            </RoyalPlaqueButton>
          </div>
        </section>
      )}

      {/* =====================================================================
          SCENE 03: SUBMERGED FLOATING RIVER CRATE (FIGMA 64:56) & 2-TAP WHITE CIRCLE
          - New Figma wooden chest bobbing in the river, faded smoothly at the waterline
            so only the upper chest & iron lock emerge out of the river
          - 5 Figma keepsakes resting on top (Carved Box opens into Crate Opened.png!)
          - Sequential pulsing white circle hotspot (2 taps: wobble -> rattle & open photo)
          - No arrow buttons in modal: closing each photo advances white circle to the next item
          ===================================================================== */}
      {scene === 3 && (
        <section
          key={`s3-${sceneVisitKey}`}
          className={styles.sceneLayer}
          aria-label="Floating Keepsake Crate"
          onClick={(e) => {
            const target = e.target as HTMLElement | null;
            if (target?.closest('button') || target?.closest('[data-crate-interactive]')) return;
            const root = stageRootRef.current;
            if (!root) return;
            const rect = root.getBoundingClientRect();
            const normX = (e.clientX - rect.left) / rect.width;
            const normY = (e.clientY - rect.top) / rect.height;
            if (normY >= 0.58) {
              spawnInteractiveWaterFx(normX, normY);
            }
          }}
        >
          {waterClickRipples.map((rp) => (
            <div
              key={rp.id}
              className={styles.interactiveWaterRipple}
              style={{ left: `${rp.xPct}%`, top: `${rp.yPct}%` }}
              aria-hidden="true"
            />
          ))}

          {/* Realistic Floating Water Lotuses Flanking the River Crate */}
          <div
            className={styles.waterLotusDriftWrap}
            style={{
              left: isMobile ? '10%' : '13%',
              top: isMobile ? '82%' : '83%',
              width: isMobile ? '50px' : '74px',
            }}
            aria-hidden="true"
          >
            <div className={styles.waterLotusBuoyancy}>
              <div className={styles.lotusRippleRing} />
              <img
                src={`${TANGLED_BASE}/realistic-water-lotus.svg`}
                alt=""
                draggable={false}
                className={styles.realisticLotusImg}
              />
            </div>
          </div>
          <div
            className={styles.waterLotusDriftWrap}
            style={{
              left: isMobile ? '89%' : '87%',
              top: isMobile ? '80%' : '81%',
              width: isMobile ? '46px' : '68px',
            }}
            aria-hidden="true"
          >
            <div
              className={styles.waterLotusBuoyancy}
              style={{ '--lotus-delay': '-2.6s' } as React.CSSProperties}
            >
              <div className={styles.lotusRippleRing} />
              <img
                src={`${TANGLED_BASE}/realistic-water-lotus.svg`}
                alt=""
                draggable={false}
                className={styles.realisticLotusImg}
              />
            </div>
          </div>

          <header className={styles.s3TopHeader}>
            <h2 className={styles.s3TitleText}>Memories Adrift on the River</h2>
            <p className={styles.s3InstructionSub}>
              {openedCrateCount < memoryCards.length
                ? `Ketuk 2× lingkaran putih untuk membuka kenangan (${openedCrateCount}/${memoryCards.length})`
                : 'Semua kenangan terbuka · Ketuk benda mana saja untuk melihat kembali'}
            </p>
          </header>

          {/* Submerged Floating Wooden Crate Assembly (Exact Figma 64:56 Layout) */}
          <div className={styles.s3FloatingCrateAnchor} data-testid="scene3-floating-crate">
            <div className={styles.s3CrateWaterBuoyancy}>
              {/* Concentric Water Ripple Rings & Contact Shadow Along Submerged Chest Waterline */}
              <div className={styles.crateWaterRipple1} aria-hidden="true" />
              <div className={styles.crateWaterRipple2} aria-hidden="true" />
              <div className={styles.crateWaterShadow} aria-hidden="true" />

              {/* Figma Node 70:74 — Big Wooden Crate Base Faded Smoothly Into the River */}
              <div className={styles.s3BigCrateOuter} aria-hidden="true">
                <div className={styles.s3BigCrateInner}>
                  <img
                    src={`${TANGLED_BASE}/crate-big-base.png`}
                    alt=""
                    draggable={false}
                    className={styles.s3BigCrateImg}
                  />
                </div>
              </div>

              <div className={styles.crateHullWaterlineMask} aria-hidden="true" />

              {/* 5 Visual Keepsake Objects Resting on Top of the Crate in Exact Figma Positions */}
              {CRATE_KEEPSAKE_SPECS.map((spec) => {
                const card = memoryCards[spec.idx];
                if (!card) return null;
                const isOpened = openedCrateItems[spec.idx];
                const isThisBoxOpen = spec.idx === 2 && boxLidOpened && Boolean(spec.openedImgSrc);
                const activeShake = crateShake?.idx === spec.idx ? crateShake : null;
                const shakeClass =
                  activeShake?.mode === 'tap1'
                    ? styles.s3CrateObjTap1
                    : activeShake?.mode === 'tap2'
                      ? styles.s3CrateObjTap2
                      : activeShake?.mode === 'reopen'
                        ? styles.s3CrateObjReopen
                        : '';

                return (
                  <div
                    key={card.id}
                    className={`${styles.s3CrateObjOuter} ${
                      isOpened ? styles.s3CrateObjOpenedGlow : ''
                    }`}
                    style={{
                      left: spec.outerLeft,
                      top: spec.outerTop,
                      width: spec.outerW,
                      height: spec.outerH,
                      zIndex: spec.zIndex,
                    }}
                    aria-hidden="true"
                  >
                    <div
                      key={activeShake ? `sh-${spec.idx}-${activeShake.nonce}` : `idle-${spec.idx}`}
                      className={`${styles.s3CrateObjShaker} ${shakeClass}`}
                    >
                      <div
                        className={styles.s3CrateObjInner}
                        style={{
                          width: spec.innerW,
                          height: spec.innerH,
                          transform: `rotate(${spec.rot})`,
                        }}
                      >
                        <img
                          src={isThisBoxOpen && spec.openedImgSrc ? spec.openedImgSrc : spec.imgSrc}
                          alt=""
                          draggable={false}
                          className={`${styles.s3CrateObjImg} ${
                            isThisBoxOpen ? styles.s3CrateBoxOpenedImg : ''
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Interactive Object Hitboxes (Active Sequential Target, or All 5 Once Completed / Editor) */}
              {CRATE_KEEPSAKE_SPECS.map((spec) => {
                const card = memoryCards[spec.idx];
                if (!card) return null;
                const isClickableNow =
                  Boolean(editorBridge) ||
                  nextGuidedCrateIdx === -1 ||
                  nextGuidedCrateIdx === spec.idx;
                if (!isClickableNow) return null;

                return (
                  <button
                    key={`hit-${card.id}`}
                    type="button"
                    data-crate-interactive="true"
                    className={styles.s3ObjectHitBtn}
                    style={{
                      left: spec.hitLeft,
                      top: spec.hitTop,
                      width: spec.hitW,
                      height: spec.hitH,
                      zIndex: 14 + spec.zIndex,
                    }}
                    onClick={() => handleTapCrateItem(spec.idx)}
                    aria-label={`Buka kenangan ${spec.idx + 1}: ${spec.name} (${card.category})`}
                    data-testid={`crate-item-${spec.idx}`}
                  />
                );
              })}

              {/* Sequential Pulsing White Tap Circle Hotspot (2x Tap -> Shake & Open -> Advance on Close!) */}
              {nextGuidedCrateIdx !== -1 &&
                crateModalIdx === null &&
                CRATE_KEEPSAKE_SPECS[nextGuidedCrateIdx] && (
                  <button
                    key={`white-tap-${nextGuidedCrateIdx}`}
                    type="button"
                    data-crate-interactive="true"
                    className={`${styles.s3WhiteTapHotspot} ${
                      (crateTapCounts[nextGuidedCrateIdx] ?? 0) >= 1
                        ? styles.s3WhiteTapHotspotHalf
                        : ''
                    }`}
                    style={{
                      left: CRATE_KEEPSAKE_SPECS[nextGuidedCrateIdx].tapLeft,
                      top: CRATE_KEEPSAKE_SPECS[nextGuidedCrateIdx].tapTop,
                    }}
                    onClick={() => handleTapCrateItem(nextGuidedCrateIdx)}
                    aria-label={`Ketuk 2 kali untuk membuka ${CRATE_KEEPSAKE_SPECS[nextGuidedCrateIdx].name}`}
                    data-testid="scene3-white-tap-circle"
                    data-guided-idx={nextGuidedCrateIdx}
                    data-tap-count={crateTapCounts[nextGuidedCrateIdx] ?? 0}
                  >
                    <span className={styles.s3WhiteTapPulseWave} aria-hidden="true" />
                    <svg
                      viewBox="0 0 48 48"
                      className={styles.s3WhiteTapRingSvg}
                      aria-hidden="true"
                    >
                      <circle cx="24" cy="24" r="20" className={styles.s3WhiteTapTrackCircle} />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        strokeDasharray="125.66"
                        strokeDashoffset={
                          (crateTapCounts[nextGuidedCrateIdx] ?? 0) === 0
                            ? 125.66
                            : (crateTapCounts[nextGuidedCrateIdx] ?? 0) === 1
                              ? 62.83
                              : 0
                        }
                        className={styles.s3WhiteTapProgressArc}
                      />
                    </svg>
                    <span className={styles.s3WhiteTapCore} aria-hidden="true" />
                  </button>
                )}
            </div>
          </div>

          {/* Revealed Memory Photo Card Modal (No Left/Right Arrow Buttons — Close Advances Sequence!) */}
          {crateModalIdx !== null && memoryCards[crateModalIdx] && (
            <div
              className={styles.lightboxOverlay}
              role="dialog"
              aria-modal="true"
              aria-label="Keepsake Memory Card"
              onClick={() => setCrateModalIdx(null)}
              data-testid="scene3-memory-modal"
            >
              <div
                className={styles.crateRevealDialog}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className={`${styles.lightboxRoundBtn} ${styles.crateCardCloseBtn}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCrateModalIdx(null);
                  }}
                  aria-label="Tutup foto kenangan"
                  data-testid="crate-modal-close"
                >
                  <X size={17} />
                </button>

                <div className={styles.lightboxCard}>
                  {renderParchmentPhoto(
                    memoryCards[crateModalIdx].photoUrl,
                    memoryCards[crateModalIdx].photoFieldId,
                    memoryCards[crateModalIdx].category
                  )}
                  <img
                    src={`${TANGLED_BASE}/parchment-photo-frame.svg`}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={styles.parchmentFrameSvg}
                  />
                  <div className={styles.parchmentCaptionBand}>
                    <CanvasEditableText
                      fieldId={memoryCards[crateModalIdx].categoryFieldId}
                      value={c[memoryCards[crateModalIdx].categoryFieldId] ?? ''}
                      fallback={memoryCards[crateModalIdx].category}
                      fontFamily={getAdeloraFont(memoryCards[crateModalIdx].categoryFieldId)}
                      tag="p"
                      maxLength={32}
                      className={styles.parchmentMomentTitle}
                      bridge={editorBridge}
                    />
                    <CanvasEditableText
                      fieldId={memoryCards[crateModalIdx].dateFieldId}
                      value={c[memoryCards[crateModalIdx].dateFieldId] ?? ''}
                      fallback={memoryCards[crateModalIdx].date}
                      fontFamily={getAdeloraFont(memoryCards[crateModalIdx].dateFieldId)}
                      tag="p"
                      maxLength={24}
                      className={styles.parchmentMomentDate}
                      bridge={editorBridge}
                    />
                  </div>
                </div>

                <div className={styles.lightboxNavRow}>
                  <RoyalPlaqueButton
                    compact
                    onClick={() => setCrateModalIdx(null)}
                    testId="crate-modal-done"
                  >
                    <span>Tutup Kenangan</span>
                  </RoyalPlaqueButton>
                </div>
              </div>
            </div>
          )}

          <div className={styles.bottomActionDock}>
            <RoyalPlaqueButton onClick={() => navigateScene(4)} testId="scene3-more-cta">
              <CanvasEditableText
                fieldId="memories_cta_label"
                value={c.memories_cta_label ?? ''}
                fallback={config.memories.ctaLabel}
                fontFamily={getAdeloraFont('memories_cta_label')}
                tag="span"
                maxLength={28}
                bridge={editorBridge}
              />
            </RoyalPlaqueButton>
          </div>
        </section>
      )}

      {/* =====================================================================
          SCENE 04: SINGLE HERO LANTERN TAP-TAP-TAP -> CRACK -> SHATTER & Z-AXIS PHOTO PILE
          - Starts with 1 single glowing Sky Lantern: tap 4 times to crack & explode!
          - Out of the explosion, 6 photos float down slowly from behind the camera (Z-axis)
            into an overlapping, gapless physical photo pile accented with torn lantern shards
          ===================================================================== */}
      {scene === 4 && (
        <section
          key={`s4-${sceneVisitKey}`}
          className={styles.sceneLayer}
          aria-label="Shattering Lantern Photo Stack"
        >
          <header className={styles.s3TopHeader}>
            <h2 className={styles.s3TitleText}>Light Burst of 2026</h2>
            <p className={styles.s3InstructionSub}>
              {lanternTaps < 4
                ? lanternTaps === 0
                  ? 'Ketuk lentera berulang kali hingga cahayanya pecah (0 / 4)'
                  : lanternTaps === 1
                    ? 'Mulai retak... ketuk lagi lenteranya (1 / 4)'
                    : lanternTaps === 2
                      ? 'Cahaya memancar dari retakan... ketuk lagi (2 / 4)'
                      : 'Satu ketukan terakhir untuk meledakkan kenangan! (3 / 4)'
                : 'Ketuk foto pada tumpukan untuk memperbesar atau menggeser urutan'}
            </p>
          </header>

          {editorBridge && (
            <div className={styles.s4EditorToggleWrap}>
              <button
                type="button"
                className={styles.s5EditorAction}
                onClick={() => setLanternTaps((t) => (t < 4 ? 4 : 0))}
              >
                {lanternTaps < 4 ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} /> Buka Tumpukan 6 Foto
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <RotateCcw size={14} /> Uji Efek Ketuk Lentera
                  </span>
                )}
              </button>
            </div>
          )}

          {/* STAGE A: Single Hero Lantern — cracks grow per tap, glow & light shafts leak ONLY from the fissures */}
          {lanternTaps < 4 && (
            <div className={styles.s4SingleLanternStage}>
              <button
                type="button"
                className={styles.s4CrackableLanternBtn}
                onClick={handleTapShatterLantern}
                aria-label={`Ketuk lentera (${lanternTaps} dari 4)`}
                data-testid="scene4-hero-lantern"
                data-crack-stage={lanternTaps}
              >
                <div ref={lanternBodyRef} className={styles.s4LanternBody}>
                  <img
                    src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
                    alt=""
                    draggable={false}
                    className={styles.s4HeroLanternImg}
                    style={{ filter: LANTERN_STAGE_FILTERS[lanternTaps] }}
                  />
                  {lanternTaps >= 1 && renderLanternCracks(lanternTaps)}
                </div>

                <span className={styles.s4TapPromptPill}>
                  {lanternTaps === 0 ? 'Ketuk Lentera' : `Ketuk lagi (${lanternTaps}/4)`}
                </span>
              </button>
            </div>
          )}

          {/* STAGE B: Lantern breaks apart along its cracks -> Z-Axis Descending Widened Photo Pile */}
          {lanternTaps >= 4 && (
            <div className={styles.s4ExplosionPileStage} data-testid="scene4-photo-pile">
              {/* Shatter burst: 8 paper fragments split exactly along the crack network */}
              <div className={styles.s4ShatterBurst} aria-hidden="true">
                <div className={styles.s4ImpactFlash} />
                {LANTERN_FRAGMENTS.map((frag, fIdx) => {
                  const scale = isMobile ? 0.62 : 1;
                  const clip = `polygon(${frag.pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
                  const cx = frag.pts.reduce((s, p) => s + p[0], 0) / frag.pts.length;
                  const cy = frag.pts.reduce((s, p) => s + p[1], 0) / frag.pts.length;
                  return (
                    <div
                      key={fIdx}
                      className={styles.s4Frag}
                      style={
                        {
                          '--fx': `${Math.round(frag.fx * scale)}px`,
                          '--fy': `${Math.round(frag.fy * scale)}px`,
                          '--fr': `${frag.rot}deg`,
                          '--fdelay': `${frag.delay}ms`,
                          transformOrigin: `${cx.toFixed(1)}% ${cy.toFixed(1)}%`,
                        } as React.CSSProperties
                      }
                    >
                      <div className={styles.s4FragClip} style={{ clipPath: clip, WebkitClipPath: clip }}>
                        <img
                          src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
                          alt=""
                          draggable={false}
                          className={styles.s4FragImg}
                        />
                      </div>
                    </div>
                  );
                })}
                {renderLanternCracks(3, true)}
              </div>

              {/* Torn Glowing Lantern Shards Scattered Around & Between the Pile */}
              {LANTERN_SHARD_SCATTER.map((sh, i) => (
                <img
                  key={i}
                  src={`${TANGLED_BASE}/lantern-shard.svg`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={styles.s4LanternShard}
                  style={
                    {
                      '--sh-x': isMobile ? sh.txMob : sh.tx,
                      '--sh-y': isMobile ? sh.tyMob : sh.ty,
                      '--sh-rot': sh.rot,
                      '--sh-delay': `${i * 35}ms`,
                      width: `${isMobile ? Math.round(sh.size * 0.78) : sh.size}px`,
                      zIndex: sh.z,
                    } as React.CSSProperties
                  }
                />
              ))}

              {/* 6 Overlapping Keepsake Photos Descending Along the Z-Axis Into a Widened Stack */}
              {collagePhotos.map((item, idx) => {
                const slot = PHOTO_PILE_LAYOUT[idx % PHOTO_PILE_LAYOUT.length];
                const mx = isMobile ? slot.mxM : slot.mxD;
                const my = isMobile ? slot.myM : slot.myD;
                const isBroughtFront = topPileCardIdx === idx;

                return (
                  <div
                    key={item.id}
                    className={`${styles.s4StackedPhotoCard} ${
                      isBroughtFront ? styles.s4StackedPhotoFront : ''
                    }`}
                    style={
                      {
                        '--stack-x': `calc(var(--pw) * ${mx})`,
                        '--stack-y': `calc(var(--pw) * ${my})`,
                        '--stack-rot': slot.rot,
                        '--from-x': slot.fromX,
                        '--from-y': slot.fromY,
                        '--from-rot': slot.fromRot,
                        '--drop-delay': `${240 + idx * 175}ms`,
                        zIndex: isBroughtFront ? 36 : 21 + idx,
                      } as React.CSSProperties
                    }
                    onClick={() => {
                      setTopPileCardIdx(idx);
                      if (!editorBridge) {
                        setLightboxIdx(idx);
                      }
                    }}
                    data-testid={`collage-card-${idx}`}
                  >
                    <div className={styles.parchmentCardBody}>
                      {renderParchmentPhoto(item.photoUrl, item.photoFieldId, item.date, () => {
                        setTopPileCardIdx(idx);
                        setLightboxIdx(idx);
                      })}
                      <img
                        src={`${TANGLED_BASE}/parchment-photo-frame.svg`}
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className={styles.parchmentFrameSvg}
                      />
                      <div className={styles.parchmentCaptionBand}>
                        <CanvasEditableText
                          fieldId={item.dateFieldId}
                          value={c[item.dateFieldId] ?? ''}
                          fallback={item.date}
                          fontFamily={getAdeloraFont(item.dateFieldId)}
                          tag="p"
                          maxLength={24}
                          className={styles.s4TileDate}
                          bridge={editorBridge}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className={styles.bottomActionDock}>
            {lanternTaps >= 4 && !editorBridge && (
              <RoyalPlaqueButton
                compact
                onClick={() => setLanternTaps(0)}
                testId="scene4-replay-lantern"
              >
                <span>Ulangi Lentera</span>
              </RoyalPlaqueButton>
            )}
            <RoyalPlaqueButton onClick={() => navigateScene(5)} testId="scene4-next-cta">
              <CanvasEditableText
                fieldId="more_cta_label"
                value={c.more_cta_label ?? ''}
                fallback={config.moreMemories.ctaLabel}
                fontFamily={getAdeloraFont('more_cta_label')}
                tag="span"
                maxLength={28}
                bridge={editorBridge}
              />
            </RoyalPlaqueButton>
          </div>
        </section>
      )}

      {/* =====================================================================
          SCENE 05: CHOREOGRAPHED 2026 -> 2027 CLIMAX
          1. Same smaller water-blended boat with water ripples as Scene 01
          2. 2027 locks -> 1 Solo Main Highlight Firework launches & explodes FIRST
          3. Accompanying fireworks follow
          4. Golden sky lanterns rise smoothly from BELOW the bottom edge (zero mid-air pop!)
          ===================================================================== */}
      {scene === 5 && (
        <section
          key={`s5-${sceneVisitKey}`}
          className={styles.sceneLayer}
          aria-label="Transition to 2027"
          data-phase={s5Phase}
        >
          <div
            className={`${styles.s5CameraStage} ${
              s5Phase === 'rolling'
                ? styles.s5CameraZooming
                : isS5LockedOrLater
                  ? styles.s5CameraLocked
                  : ''
            }`}
          >
            {/* Realistic Water Lotuses on the River */}
            <div
              className={styles.waterLotusDriftWrap}
              style={{
                left: isMobile ? '12%' : '11%',
                top: '88%',
                width: isMobile ? '50px' : '72px',
              }}
              aria-hidden="true"
            >
              <div className={styles.waterLotusBuoyancy}>
                <div className={styles.lotusRippleRing} />
                <img
                  src={`${TANGLED_BASE}/realistic-water-lotus.svg`}
                  alt=""
                  draggable={false}
                  className={styles.realisticLotusImg}
                />
              </div>
            </div>
            <div
              className={styles.waterLotusDriftWrap}
              style={{
                left: isMobile ? '87%' : '88%',
                top: '87%',
                width: isMobile ? '48px' : '68px',
              }}
              aria-hidden="true"
            >
              <div
                className={styles.waterLotusBuoyancy}
                style={{ '--lotus-delay': '-2.4s' } as React.CSSProperties}
              >
                <div className={styles.lotusRippleRing} />
                <img
                  src={`${TANGLED_BASE}/realistic-water-lotus.svg`}
                  alt=""
                  draggable={false}
                  className={styles.realisticLotusImg}
                />
              </div>
            </div>

            {/* Step 3 of Climax: Royal Sky Lanterns Rising Smoothly From BELOW After Fireworks Begin */}
            {isS5LanternsRising &&
              CLIMAX_ASCENDING_LANTERNS.map((lt, idx) => (
                <img
                  key={idx}
                  src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={styles.s5AscendLantern}
                  style={
                    {
                      left: lt.left,
                      width: isMobile ? `calc(${lt.width} * 0.72)` : lt.width,
                      '--asc-dur': lt.dur,
                      '--asc-delay': lt.delay,
                      '--asc-dx': lt.dx,
                      '--asc-rot': lt.rot,
                    } as React.CSSProperties
                  }
                />
              ))}

            {/* Beat 1: Gratitude Message */}
            <div
              className={`${styles.s5CenterMessage} ${
                s5Phase === 'message' ? styles.s5MessageVisible : ''
              }`}
            >
              <CanvasEditableText
                fieldId="transition_message"
                value={c.transition_message ?? ''}
                fallback={config.transition2027.message}
                fontFamily={getAdeloraFont('transition_message')}
                tag="h2"
                maxLength={70}
                className={styles.s5MessageText}
                bridge={editorBridge}
              />
            </div>

            {/* Beat 2 & 3: All-4-Digit Odometer Roll 2026 -> 2027 */}
            <div
              className={`${styles.s5YearStage} ${
                s5Phase === 'year2026' || s5Phase === 'rolling' || isS5LockedOrLater
                  ? styles.s5YearVisible
                  : ''
              } ${isS5LockedOrLater ? styles.s5YearLocked : ''}`}
              style={{
                filter: s5Phase === 'rolling' ? 'url(#ml-vertical-blur)' : 'none',
              }}
              aria-live="polite"
              data-testid="scene5-year-display"
            >
              {digitStrips.map((reel, idx) => {
                const isAtEnd = s5Phase === 'rolling' || isS5LockedOrLater;
                const targetOffsetPct = isAtEnd
                  ? -((reel.strip.length - 1) / reel.strip.length) * 100
                  : 0;
                return (
                  <div key={idx} className={styles.s5DigitWindow}>
                    <div
                      className={styles.s5DigitReel}
                      style={{
                        transform: `translateY(${targetOffsetPct}%)`,
                        transition:
                          s5Phase === 'rolling'
                            ? `transform ${reel.durationMs}ms cubic-bezier(0.24, 0.02, 0.14, 1)`
                            : 'none',
                      }}
                    >
                      {reel.strip.map((digit, di) => (
                        <span key={di} className={styles.s5DigitCell}>
                          {digit}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Same Smaller Water-Submerged Couple Boat with Ripples as Page 1 */}
            {renderSubmergedBoat()}
          </div>

          {editorBridge && (
            <div className={styles.s5EditorToolbar}>
              <button
                type="button"
                className={styles.s5EditorAction}
                onClick={() => {
                  s5EditorRunRef.current = true;
                  setS5RunNonce((n) => n + 1);
                }}
              >
                Putar Simulasi 2026 → 2027
              </button>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          SCENE 06: THREE WISH LANTERN SCROLLS & ROYAL PARCHMENT LETTER
          - Golden thread physically knotted straight into the brass eyelet of each card
          - Coupled fluid breeze pendulum motion for both mini lanterns and hanging cards
          ===================================================================== */}
      {scene === 6 && (
        <section
          key={`s6-${sceneVisitKey}`}
          className={styles.sceneLayer}
          aria-label="Wish and Goals"
        >
          <header className={styles.s6TopHeader}>
            <CanvasEditableText
              fieldId="wish_section_title"
              value={c.wish_section_title ?? ''}
              fallback={config.wishAndGoals.sectionTitle}
              fontFamily={getAdeloraFont('wish_section_title')}
              tag="h2"
              maxLength={40}
              className={styles.s3TitleText}
              bridge={editorBridge}
            />
          </header>

          <div className={styles.s6LayoutGrid}>
            {/* Left Wing Entrance: 3 Fluid Pendulum Lantern-Suspended Royal Wish Scrolls */}
            <div className={styles.s6WishesRow}>
              {config.wishAndGoals.hopeCards.map((hope, idx) => {
                const isFlipped = flippedHopes[idx];
                const phaseDelay = `${idx * -1.85}s`;
                return (
                  <div
                    key={hope.id}
                    className={`${styles.wishLanternColumn} ${
                      isFlipped ? styles.wishLanternLit : ''
                    }`}
                    style={{ '--wish-delay': phaseDelay } as React.CSSProperties}
                  >
                    <img
                      src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={styles.wishTopLantern}
                    />

                    {/* Coupled Pendulum Joint: Thread + Card Swing Together with Zero Gap at Eyelet! */}
                    <div className={styles.wishPendulumRig}>
                      <div className={styles.wishThread} aria-hidden="true" />
                      <div
                        className={styles.wishScrollPerspective}
                        role="button"
                        tabIndex={0}
                        onClick={() => toggleHopeCard(idx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleHopeCard(idx);
                          }
                        }}
                        aria-pressed={isFlipped}
                        aria-label={`Open wish scroll ${idx + 1}: ${hope.title}`}
                        data-testid={`hope-card-${idx}`}
                        data-flipped={isFlipped ? 'true' : 'false'}
                      >
                        <div
                          className={`${styles.wishScrollInner} ${
                            isFlipped ? styles.wishScrollFlipped : ''
                          }`}
                        >
                          <div className={`${styles.wishScrollFace} ${styles.wishScrollBack}`}>
                            <img
                              src={`${TANGLED_BASE}/wish-scroll-back.svg`}
                              alt=""
                              aria-hidden="true"
                              draggable={false}
                              className={styles.wishScrollSvgBg}
                            />
                          </div>

                          <div className={`${styles.wishScrollFace} ${styles.wishScrollFront}`}>
                            <img
                              src={`${TANGLED_BASE}/wish-scroll-front.svg`}
                              alt=""
                              aria-hidden="true"
                              draggable={false}
                              className={styles.wishScrollSvgBg}
                            />
                            <CanvasEditableText
                              fieldId={hope.titleFieldId}
                              value={c[hope.titleFieldId] ?? ''}
                              fallback={hope.title}
                              fontFamily={getAdeloraFont(hope.titleFieldId)}
                              tag="h3"
                              maxLength={28}
                              className={styles.wishFrontHeading}
                              bridge={editorBridge}
                            />
                            <div
                              className={styles.wishFrontBody}
                              onClick={(e) => {
                                if (editorBridge) e.stopPropagation();
                              }}
                            >
                              <CanvasEditableText
                                fieldId={hope.bodyFieldId}
                                value={c[hope.bodyFieldId] ?? ''}
                                fallback={hope.body}
                                fontFamily={getAdeloraFont(hope.bodyFieldId)}
                                tag="p"
                                multiline
                                maxLength={240}
                                bridge={editorBridge}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Wing Entrance: Grand Royal Parchment Keepsake Letter */}
            <div className={styles.s6LetterWrap}>
              <div className={styles.royalLetterSheet} data-testid="scene6-wish-card">
                <img
                  src={`${TANGLED_BASE}/parchment-letter-scroll.svg`}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className={styles.royalLetterBgImg}
                />
                <div className={styles.royalLetterInner}>
                  <CanvasEditableText
                    fieldId="wish_card_title"
                    value={c.wish_card_title ?? ''}
                    fallback={config.wishAndGoals.wishCard.title}
                    fontFamily={getAdeloraFont('wish_card_title')}
                    tag="h3"
                    maxLength={40}
                    className={styles.royalLetterTitle}
                    bridge={editorBridge}
                  />
                  <div className={styles.royalLetterBody}>
                    <CanvasEditableText
                      fieldId="wish_card_body"
                      value={c.wish_card_body ?? ''}
                      fallback={config.wishAndGoals.wishCard.body}
                      fontFamily={getAdeloraFont('wish_card_body')}
                      tag="p"
                      multiline
                      maxLength={900}
                      bridge={editorBridge}
                    />
                  </div>
                  <CanvasEditableText
                    fieldId="wish_card_signature"
                    value={c.wish_card_signature ?? ''}
                    fallback={config.wishAndGoals.wishCard.signature}
                    fontFamily={getAdeloraFont('wish_card_signature')}
                    tag="p"
                    maxLength={44}
                    className={styles.royalLetterSign}
                    bridge={editorBridge}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className={styles.s6ClosingLinks}>
            <button
              type="button"
              className={styles.s6ClosingLinkBtn}
              onClick={() => navigateScene(5)}
              data-testid="scene6-replay-2027"
            >
              Replay 2027
            </button>
            <span className={styles.s6ClosingDot} aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              className={styles.s6ClosingLinkBtn}
              onClick={() => navigateScene(1)}
              data-testid="scene6-restart-story"
            >
              Start Over
            </button>
          </div>
        </section>
      )}

      {/* Lightbox Modal for Scene 04 Stacked Keepsake Prints */}
      {lightboxIdx !== null && collagePhotos[lightboxIdx] && (
        <div
          className={styles.lightboxOverlay}
          role="dialog"
          aria-modal="true"
          aria-label="Memory Photo Lightbox"
          onClick={() => setLightboxIdx(null)}
          onPointerDown={(e) => {
            lightboxSwipeRef.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (lightboxSwipeRef.current === null) return;
            const dx = e.clientX - lightboxSwipeRef.current;
            lightboxSwipeRef.current = null;
            if (dx < -40) setLightboxIdx((lightboxIdx + 1) % collagePhotos.length);
            else if (dx > 40)
              setLightboxIdx((lightboxIdx - 1 + collagePhotos.length) % collagePhotos.length);
          }}
          data-testid="scene4-lightbox"
        >
          <button
            type="button"
            className={`${styles.lightboxRoundBtn} ${styles.lightboxCloseBtn}`}
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIdx(null);
            }}
            aria-label="Close preview"
            data-testid="lightbox-close-btn"
          >
            <X size={18} />
          </button>

          <div className={styles.lightboxDialog} onClick={(e) => e.stopPropagation()}>
            <div className={styles.lightboxCard}>
              <div className={styles.parchmentPhotoWindow}>
                {isUsableMediaUrl(collagePhotos[lightboxIdx].photoUrl) ? (
                  <img
                    src={collagePhotos[lightboxIdx].photoUrl}
                    alt={collagePhotos[lightboxIdx].date}
                    className={styles.parchmentUserImg}
                  />
                ) : (
                  <div className={styles.parchmentEmptyWindow}>
                    <img
                      src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                      alt=""
                      className={styles.parchmentEmptyCrest}
                    />
                  </div>
                )}
              </div>
              <img
                src={`${TANGLED_BASE}/parchment-photo-frame.svg`}
                alt=""
                className={styles.parchmentFrameSvg}
              />
              <div className={styles.parchmentCaptionBand}>
                <span className={styles.s4TileDate}>{collagePhotos[lightboxIdx].date}</span>
              </div>
            </div>

            {collagePhotos[lightboxIdx].caption && (
              <p className={styles.lightboxStoryText}>{collagePhotos[lightboxIdx].caption}</p>
            )}

            <div className={styles.lightboxNavRow}>
              <button
                type="button"
                className={styles.lightboxRoundBtn}
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + collagePhotos.length) % collagePhotos.length)
                }
                aria-label="Previous photo"
                data-testid="lightbox-prev-btn"
              >
                <ChevronLeft size={18} />
              </button>
              <span className={styles.lightboxCounter}>
                {lightboxIdx + 1} / {collagePhotos.length}
              </span>
              <button
                type="button"
                className={styles.lightboxRoundBtn}
                onClick={() => setLightboxIdx((lightboxIdx + 1) % collagePhotos.length)}
                aria-label="Next photo"
                data-testid="lightbox-next-btn"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Candlelight Optical Exposure Dissolve Veil */}
      {isTransitioning && (
        <div key={`exp-${exposureKey}`} className={styles.exposureVeil} aria-hidden="true" />
      )}
    </div>
  );
}
