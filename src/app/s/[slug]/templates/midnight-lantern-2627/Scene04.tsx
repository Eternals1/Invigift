'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Sparkles, X } from 'lucide-react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import {
  isUsableMediaUrl,
  type MidnightLanternConfig,
} from '@/lib/midnightLanternConfig';
import type { TangledRiverCanvasController } from '@/lib/tangledRiverCanvas';
import {
  ParchmentPhoto,
  RoyalPlaqueButton,
  TANGLED_BASE,
  type SceneId,
} from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene04.module.css';

const styles = { ...baseStyles, ...sceneStyles };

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

/** Glowing crack network: multi-pass incandescent fissure bloom + directional light shafts
    strictly aligned with each crack crevice (zero detached circular glow) */
function renderLanternCracks(taps: number, flashOut = false) {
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
}

interface Scene04Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  isMobile: boolean;
  sceneVisitKey: number;
  canvasCtrlRef: React.RefObject<TangledRiverCanvasController | null>;
  navigateScene: (next: SceneId) => void;
}

export default function Scene04({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  isMobile,
  sceneVisitKey,
  canvasCtrlRef,
  navigateScene,
}: Scene04Props) {
  const collagePhotos = config.moreMemories.photos;
  const [lanternTaps, setLanternTaps] = useState<number>(() =>
    editorBridge?.selectedFieldId && editorBridge.selectedFieldId.startsWith('collage_') ? 4 : 0
  );
  const [topPileCardIdx, setTopPileCardIdx] = useState<number | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const lightboxSwipeRef = useRef<number | null>(null);
  const lanternBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // In editor mode, reveal the 6-photo stack right away if a collage field is selected
    const editingCollage = Boolean(
      editorBridge?.selectedFieldId && editorBridge.selectedFieldId.startsWith('collage_')
    );
    setLanternTaps(editingCollage ? 4 : 0);
    setTopPileCardIdx(null);
  }, [sceneVisitKey]);

  useEffect(() => {
    if (
      editorBridge?.selectedFieldId &&
      editorBridge.selectedFieldId.startsWith('collage_')
    ) {
      setLanternTaps(4);
      const m = editorBridge.selectedFieldId.match(/^collage_(\d+)_/);
      if (m) {
        setTopPileCardIdx(Number(m[1]) - 1);
      }
    }
  }, [editorBridge?.selectedFieldId]);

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
  }, [lanternTaps, canvasCtrlRef]);

  return (
    <>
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
                    <ParchmentPhoto
                      photoUrl={item.photoUrl}
                      fieldId={item.photoFieldId}
                      label={item.date}
                      editorBridge={editorBridge}
                      onClick={() => {
                        setTopPileCardIdx(idx);
                        setLightboxIdx(idx);
                      }}
                    />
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

      {/* Lightbox Modal for Scene 04 Stacked Keepsake Prints (Rendered as direct child of stageRoot!) */}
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
    </>
  );
}
