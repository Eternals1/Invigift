'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { MidnightLanternConfig } from '@/lib/midnightLanternConfig';
import type { TangledRiverCanvasController } from '@/lib/tangledRiverCanvas';
import {
  ParchmentPhoto,
  RoyalPlaqueButton,
  TANGLED_BASE,
  type ClickRippleFx,
  type SceneId,
} from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene03.module.css';

const styles = { ...baseStyles, ...sceneStyles };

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

interface Scene03Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  isMobile: boolean;
  sceneVisitKey: number;
  stageRootRef: React.RefObject<HTMLDivElement | null>;
  canvasCtrlRef: React.RefObject<TangledRiverCanvasController | null>;
  waterClickRipples: ClickRippleFx[];
  spawnInteractiveWaterFx: (normX: number, normY: number) => void;
  openedCrateItems: boolean[];
  setOpenedCrateItems: React.Dispatch<React.SetStateAction<boolean[]>>;
  crateTapCounts: number[];
  setCrateTapCounts: React.Dispatch<React.SetStateAction<number[]>>;
  boxLidOpened: boolean;
  setBoxLidOpened: React.Dispatch<React.SetStateAction<boolean>>;
  navigateScene: (next: SceneId) => void;
}

export default function Scene03({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  isMobile,
  sceneVisitKey,
  stageRootRef,
  canvasCtrlRef,
  waterClickRipples,
  spawnInteractiveWaterFx,
  openedCrateItems,
  setOpenedCrateItems,
  crateTapCounts,
  setCrateTapCounts,
  boxLidOpened,
  setBoxLidOpened,
  navigateScene,
}: Scene03Props) {
  const memoryCards = config.memories.cards;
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
    if (!editorBridge?.selectedFieldId) return;
    const match = editorBridge.selectedFieldId.match(/^moment_(\d+)_/);
    if (match) {
      const idx = Number(match[1]) - 1;
      if (idx >= 0 && idx < memoryCards.length) {
        if (idx === 2) setBoxLidOpened(true);
        setCrateModalIdx(idx);
      }
    }
  }, [editorBridge?.selectedFieldId, memoryCards.length, setBoxLidOpened]);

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
      canvasCtrlRef,
      setBoxLidOpened,
      setOpenedCrateItems,
      setCrateTapCounts,
    ]
  );

  return (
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
              <ParchmentPhoto
                photoUrl={memoryCards[crateModalIdx].photoUrl}
                fieldId={memoryCards[crateModalIdx].photoFieldId}
                label={memoryCards[crateModalIdx].category}
                editorBridge={editorBridge}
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
  );
}
