'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, RotateCw } from 'lucide-react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { LaPetiteFleuristeConfig } from '@/lib/laPetiteFleuristeConfig';
import {
  VolumetricBouquet3DScene,
  type EnvelopeHitProjection,
} from '@/lib/fleuriste3dInspect';
import { FLEURISTE_ASSETS, OrnateFrenchCard, PETAL_IMAGES } from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene00CoverProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  onEnterAtelier: () => void;
}

type PuzzleStage = 'table' | 'inspect-bouquet' | 'inspect-envelope' | 'card';
type EnvelopeUnwrapPhase = 'tied' | 'untying' | 'flap-open' | 'card-rising';

const BURST_PETALS = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  img: PETAL_IMAGES[i % PETAL_IMAGES.length],
  tx: `${(i % 2 === 0 ? -1 : 1) * (75 + ((i * 37) % 185))}px`,
  ty: `${-95 + ((i * 53) % 210)}px`,
  rot: `${(i % 2 === 0 ? 1 : -1) * (110 + i * 26)}deg`,
}));

function normalizeDeg(deg: number): number {
  let d = (((deg + 180) % 360) + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

export default function Scene00Cover({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  onEnterAtelier,
}: Scene00CoverProps) {
  const [stage, setStage] = useState<PuzzleStage>('table');
  const [unwrapPhase, setUnwrapPhase] = useState<EnvelopeUnwrapPhase>('tied');
  const [entering, setEntering] = useState(false);

  // True 3D Volumetric Bouquet Scene Instance + Canvas Refs
  const scene3DRef = useRef<VolumetricBouquet3DScene | null>(null);
  const tableCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inspectCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [envProj, setEnvProj] = useState<EnvelopeHitProjection>({
    isFacingCamera: false,
    facingScore: -1,
    screenX: 160,
    screenY: 140,
    hitRadius: 40,
  });

  // 3D Inspection Euler Angles (rotX, rotY) + Smooth Momentum Inertia
  const [rot, setRot] = useState<{ x: number; y: number }>({ x: 10, y: -16 });
  const rotRef = useRef<{ x: number; y: number }>({ x: 10, y: -16 });
  const velRef = useRef<{ vx: number; vy: number }>({ vx: 0, vy: 0 });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    lastX: number;
    lastY: number;
    movedDist: number;
  }>({ active: false, pointerId: -1, lastX: 0, lastY: 0, movedDist: 0 });
  const inertiaRafRef = useRef<number | null>(null);

  // Card stage gentle hover tilt
  const [cardTilt, setCardTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  if (!scene3DRef.current) {
    scene3DRef.current = new VolumetricBouquet3DScene();
  }

  // Jump straight to 'card' in customizer when buyer selects a door/card text field in sidebar
  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    if (
      [
        'atelier_label',
        'recipient_name',
        'sender_name',
        'door_headline',
        'door_subtitle',
        'door_cta',
      ].includes(sel)
    ) {
      setStage('card');
    } else if (sel === 'seal_initials' && stage === 'table') {
      setStage('inspect-envelope');
    }
  }, [editorBridge?.selectedFieldId]);

  // Render Stage 1 Table 3D Bouquet Preview
  useEffect(() => {
    if (stage !== 'table') return;
    const canvas = tableCanvasRef.current;
    const engine = scene3DRef.current;
    if (!canvas || !engine) return;

    const paintTable = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(220, Math.round(rect.width));
      const ch = Math.max(240, Math.round(rect.height));
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.render(ctx, cw, ch, 18, -18, false);
    };

    paintTable();
    window.addEventListener('resize', paintTable);
    return () => window.removeEventListener('resize', paintTable);
  }, [stage]);

  // Render Stage 2 Interactive 360-Degree Volumetric 3D Bouquet
  useEffect(() => {
    if (stage !== 'inspect-bouquet') return;
    const canvas = inspectCanvasRef.current;
    const engine = scene3DRef.current;
    if (!canvas || !engine) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(260, Math.round(rect.width));
    const ch = Math.max(280, Math.round(rect.height));
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const hit = engine.render(ctx, cw, ch, rot.x, rot.y, envProj.isFacingCamera);
    if (
      hit.isFacingCamera !== envProj.isFacingCamera ||
      Math.abs(hit.screenX - envProj.screenX) > 1.5 ||
      Math.abs(hit.screenY - envProj.screenY) > 1.5
    ) {
      setEnvProj(hit);
    }
  }, [stage, rot.x, rot.y, envProj.isFacingCamera, envProj.screenX, envProj.screenY]);

  const stopInertia = useCallback(() => {
    if (inertiaRafRef.current !== null) {
      window.cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  useEffect(() => () => stopInertia(), [stopInertia]);

  const setRotationImmediate = useCallback((nx: number, ny: number) => {
    const clampedX = Math.max(-34, Math.min(34, nx));
    const next = { x: clampedX, y: ny };
    rotRef.current = next;
    setRot(next);
  }, []);

  const startCoastInertia = useCallback(() => {
    stopInertia();
    const step = () => {
      velRef.current.vx *= 0.91;
      velRef.current.vy *= 0.91;
      if (Math.abs(velRef.current.vx) < 0.08 && Math.abs(velRef.current.vy) < 0.08) {
        inertiaRafRef.current = null;
        return;
      }
      const nx = Math.max(-34, Math.min(34, rotRef.current.x + velRef.current.vx));
      const ny = rotRef.current.y + velRef.current.vy;
      rotRef.current = { x: nx, y: ny };
      setRot({ x: nx, y: ny });
      inertiaRafRef.current = window.requestAnimationFrame(step);
    };
    inertiaRafRef.current = window.requestAnimationFrame(step);
  }, [stopInertia]);

  const handleInspectPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage === 'inspect-envelope' && unwrapPhase !== 'tied') return;
    stopInertia();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
      movedDist: 0,
    };
    velRef.current = { vx: 0, vy: 0 };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleInspectPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.movedDist += Math.hypot(dx, dy);

    const vy = dx * 0.56;
    const vx = -dy * 0.38;
    velRef.current = { vx, vy };
    setRotationImmediate(rotRef.current.x + vx, rotRef.current.y + vy);
  };

  const handleInspectPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}

    // If user tapped (didn't drag) directly on the visible 3D tucked envelope on the canvas, extract it!
    if (stage === 'inspect-bouquet' && dragRef.current.movedDist < 12 && envProj.isFacingCamera) {
      const canvas = inspectCanvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const lx = e.clientX - rect.left;
        const ly = e.clientY - rect.top;
        if (Math.hypot(lx - envProj.screenX, ly - envProj.screenY) <= envProj.hitRadius * 1.35) {
          handleExtractEnvelope();
          return;
        }
      }
    }

    startCoastInertia();
  };

  const nudgeRotateY = (deltaDeg: number) => {
    stopInertia();
    velRef.current = { vx: 0, vy: deltaDeg * 0.16 };
    setRotationImmediate(rotRef.current.x, rotRef.current.y + deltaDeg * 0.35);
    startCoastInertia();
  };

  const handlePickUpBouquetFromTable = () => {
    stopInertia();
    setRotationImmediate(10, -14);
    setStage('inspect-bouquet');
  };

  const normY = normalizeDeg(rot.y);
  const isEnvelopeDiscovered = envProj.isFacingCamera;

  const handleExtractEnvelope = () => {
    stopInertia();
    setUnwrapPhase('tied');
    setRotationImmediate(5, -14);
    setStage('inspect-envelope');
  };

  const handleUntieEnvelopeRibbon = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (unwrapPhase !== 'tied') return;
    if (dragRef.current.movedDist > 18 && e) return;
    stopInertia();
    setRotationImmediate(6, 0);
    setUnwrapPhase('untying');

    window.setTimeout(() => {
      setUnwrapPhase('flap-open');
    }, 520);

    window.setTimeout(() => {
      setUnwrapPhase('card-rising');
    }, 1060);

    window.setTimeout(() => {
      setStage('card');
    }, 1780);
  };

  const handleEnterAtelierClick = () => {
    if (entering) return;
    setEntering(true);
    window.setTimeout(() => {
      onEnterAtelier();
    }, 520);
  };

  return (
    <section
      className={`${styles.pageViewport} ${styles.puzzleCoverViewport} ${
        entering ? styles.pageExiting : ''
      }`}
      data-testid="fleuriste-gate-cover"
    >
      {Boolean(editorBridge) && (
        <div className={styles.editorPuzzleStageTabs}>
          {(
            [
              ['table', '1. Meja'],
              ['inspect-bouquet', '2. Buket 3D'],
              ['inspect-envelope', '3. Amplop 3D'],
              ['card', '4. Kartu'],
            ] as const
          ).map(([st, lbl]) => (
            <button
              key={st}
              type="button"
              className={`${styles.editorPuzzleTabBtn} ${
                stage === st ? styles.editorPuzzleTabBtnActive : ''
              }`}
              onClick={() => {
                stopInertia();
                if (st === 'inspect-envelope') setUnwrapPhase('tied');
                setRotationImmediate(10, -14);
                setStage(st);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}

      {/* =====================================================================
          STAGE 1: SUNLIT ATELIER TABLE WITH TRUE 3D BOUQUET
          ===================================================================== */}
      {stage === 'table' && (
        <div className={styles.tablePuzzleStage} data-testid="puzzle-stage-table">
          <div className={styles.tableHintPlaque}>
            <span className={styles.inspectHudKicker}>MEJA ATELIER</span>
            <p className={styles.tableHintTitle}>
              Ada sebuah buket bunga yang ditinggalkan khusus untukmu
            </p>
            <span className={styles.tableHintSub}>
              Ketuk buket bunga di atas meja untuk memeriksanya lebih dekat
            </span>
          </div>

          <div
            className={styles.tableBouquetHitbox}
            onClick={handlePickUpBouquetFromTable}
            role="button"
            tabIndex={0}
            aria-label="Periksa buket bunga di atas meja"
            data-testid="inspect-table-bouquet-btn"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') handlePickUpBouquetFromTable();
            }}
          >
            <div className={styles.tableMarbleShadow} aria-hidden="true" />
            <canvas ref={tableCanvasRef} className={styles.tableBouquet3DCanvas} />
            <span className={styles.tableTapPulse} aria-hidden="true">
              <span className={styles.pulsingTapRing} />
              <span className={styles.pulsingTapCore} />
            </span>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 2: TRUE VOLUMETRIC 3D CURVED MESH BOUQUET INSPECT (ZERO 2D LAYERS!)
          ===================================================================== */}
      {stage === 'inspect-bouquet' && (
        <div className={styles.inspectOverlayStage} data-testid="puzzle-stage-inspect-bouquet">
          <div className={styles.inspectViewfinderCorners} aria-hidden="true">
            <span className={styles.vfTL} />
            <span className={styles.vfTR} />
            <span className={styles.vfBL} />
            <span className={styles.vfBR} />
          </div>

          <div className={styles.inspectHudHeader}>
            <span className={styles.inspectHudKicker}>
              PERIKSA OBJEK 3D • BUKET BUNGA ({Math.round(normY)}°)
            </span>
            <p
              className={`${styles.inspectHudClue} ${
                isEnvelopeDiscovered ? styles.inspectHudClueFound : ''
              }`}
            >
              {isEnvelopeDiscovered
                ? 'Ada amplop pesan berpita terselip di balik buket! Ketuk amplopnya untuk mengambil.'
                : 'Geser & putar buket bunga 360° untuk mencari sesuatu yang terselip di dalamnya...'}
            </p>
          </div>

          <div
            className={styles.inspect3DArena}
            onPointerDown={handleInspectPointerDown}
            onPointerMove={handleInspectPointerMove}
            onPointerUp={handleInspectPointerUp}
            onPointerCancel={handleInspectPointerUp}
          >
            <div className={styles.inspectSpotlightHalo} aria-hidden="true" />

            <div className={styles.bouquetCanvasStage}>
              <canvas
                ref={inspectCanvasRef}
                className={styles.bouquetInspect3DCanvas}
                data-testid="bouquet-3d-canvas"
              />

              {/* Pixel-Locked Pulsing Tap Indicator Projected onto the 3D Tucked Envelope */}
              {isEnvelopeDiscovered && (
                <button
                  type="button"
                  className={styles.projectedEnvelopeHitBtn}
                  style={{
                    left: `${envProj.screenX}px`,
                    top: `${envProj.screenY}px`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExtractEnvelope();
                  }}
                  aria-label="Ambil amplop pesan yang terselip"
                  data-testid="tucked-bouquet-envelope"
                >
                  <span className={styles.pulsingTapRing} />
                  <span className={styles.pulsingTapCore} />
                </button>
              )}
            </div>
          </div>

          <div className={styles.inspectBottomControls}>
            <button
              type="button"
              className={styles.inspectRotateNudgeBtn}
              onClick={() => nudgeRotateY(-58)}
              aria-label="Putar ke kiri"
            >
              <RotateCcw size={15} />
              <span>Putar Kiri</span>
            </button>

            {isEnvelopeDiscovered ? (
              <button
                type="button"
                className={styles.inspectActionHighlightBtn}
                onClick={handleExtractEnvelope}
                data-testid="extract-envelope-btn"
              >
                Ambil Amplop Pesan
              </button>
            ) : (
              <span className={styles.inspectDragHintChip}>Geser Bebas 360°</span>
            )}

            <button
              type="button"
              className={styles.inspectRotateNudgeBtn}
              onClick={() => nudgeRotateY(58)}
              aria-label="Putar ke kanan"
            >
              <span>Putar Kanan</span>
              <RotateCw size={15} />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 3: SOLID-EXTRUDED 3D RIBBON-TIED ENVELOPE INSPECT & UNWRAP
          ===================================================================== */}
      {stage === 'inspect-envelope' && (
        <div className={styles.inspectOverlayStage} data-testid="puzzle-stage-inspect-envelope">
          <div className={styles.inspectViewfinderCorners} aria-hidden="true">
            <span className={styles.vfTL} />
            <span className={styles.vfTR} />
            <span className={styles.vfBL} />
            <span className={styles.vfBR} />
          </div>

          <div className={styles.inspectHudHeader}>
            <span className={styles.inspectHudKicker}>OBJEK DITEMUKAN • AMPLOP PESAN</span>
            <p className={styles.inspectHudClue}>
              {unwrapPhase === 'tied'
                ? 'Amplop ini terikat pita satin & segel lilin. Putar untuk melihat sisinya, lalu ketuk pita untuk membuka.'
                : 'Membuka ikatan pita satin & mengeluarkan kartu undangan...'}
            </p>
          </div>

          <div
            className={styles.inspect3DArena}
            onPointerDown={handleInspectPointerDown}
            onPointerMove={handleInspectPointerMove}
            onPointerUp={handleInspectPointerUp}
            onPointerCancel={handleInspectPointerUp}
          >
            <div className={styles.inspectSpotlightHalo} aria-hidden="true" />

            <div
              className={`${styles.envelope3DRig} ${
                unwrapPhase !== 'tied' ? styles.envelope3DRigAligning : ''
              }`}
              style={{
                transform: `rotateX(${rot.x.toFixed(2)}deg) rotateY(${rot.y.toFixed(2)}deg)`,
              }}
            >
              {/* 4 SOLID 3D THICKNESS SIDE WALLS SO EDGE-ON VIEW HAS ZERO GAP! */}
              <div className={styles.env3DEdgeTop} aria-hidden="true" />
              <div className={styles.env3DEdgeBottom} aria-hidden="true" />
              <div className={styles.env3DEdgeLeft} aria-hidden="true" />
              <div className={styles.env3DEdgeRight} aria-hidden="true" />

              {/* BACK FACE OF 3D ENVELOPE */}
              <div className={styles.env3DBackFace}>
                <img
                  src={FLEURISTE_ASSETS.blushEnvelopeBack}
                  alt=""
                  draggable={false}
                  className={styles.env3DFullImg}
                />
                {unwrapPhase === 'tied' && (
                  <>
                    <img
                      src={FLEURISTE_ASSETS.blushRibbonBand}
                      alt=""
                      draggable={false}
                      className={styles.env3DRibbonH}
                    />
                    <img
                      src={FLEURISTE_ASSETS.blushRibbonBand}
                      alt=""
                      draggable={false}
                      className={styles.env3DRibbonV}
                    />
                  </>
                )}
                <div className={styles.env3DBackInscription}>
                  <span>Untuk {config.opening.recipientName}</span>
                  <small>Dari {config.opening.senderName}</small>
                </div>
              </div>

              {/* FRONT POCKET FACE OF 3D ENVELOPE */}
              <div className={styles.env3DFrontAssembly}>
                <img
                  src={FLEURISTE_ASSETS.blushEnvelopeBack}
                  alt=""
                  draggable={false}
                  className={styles.env3DInnerBack}
                />

                <div
                  className={`${styles.env3DSlidingCardPreview} ${
                    unwrapPhase === 'card-rising' ? styles.env3DSlidingCardRisen : ''
                  }`}
                >
                  <span className={styles.slidingCardKicker}>LA PETITE FLEURISTE</span>
                  <strong className={styles.slidingCardName}>
                    {config.opening.recipientName}
                  </strong>
                </div>

                <img
                  src={FLEURISTE_ASSETS.blushEnvelopeFront}
                  alt="Amplop Blush"
                  draggable={false}
                  className={styles.env3DPocketFront}
                />

                <div
                  className={`${styles.env3DFlapHinge} ${
                    unwrapPhase === 'flap-open' || unwrapPhase === 'card-rising'
                      ? styles.env3DFlapHingeOpened
                      : ''
                  }`}
                >
                  <img
                    src={FLEURISTE_ASSETS.blushEnvelopeFlap}
                    alt=""
                    draggable={false}
                    className={styles.env3DFlapImg}
                  />
                </div>

                <div
                  className={`${styles.env3DRibbonWrapLayer} ${
                    unwrapPhase !== 'tied' ? styles.env3DRibbonUntying : ''
                  }`}
                  onClick={handleUntieEnvelopeRibbon}
                  role="button"
                  tabIndex={0}
                  aria-label="Lepas ikatan pita satin amplop"
                  data-testid="untie-envelope-ribbon-hotspot"
                >
                  <img
                    src={FLEURISTE_ASSETS.blushRibbonBand}
                    alt=""
                    draggable={false}
                    className={styles.env3DRibbonH}
                  />
                  <img
                    src={FLEURISTE_ASSETS.blushRibbonBand}
                    alt=""
                    draggable={false}
                    className={styles.env3DRibbonV}
                  />
                  <img
                    src={FLEURISTE_ASSETS.blushRibbonBow}
                    alt=""
                    draggable={false}
                    className={styles.env3DSatinBow}
                  />
                  <div className={styles.env3DWaxSealBadge}>
                    <img
                      src={FLEURISTE_ASSETS.waxSealRose}
                      alt=""
                      draggable={false}
                      className={styles.env3DWaxSealImg}
                    />
                    <span className={styles.env3DWaxSealMono}>
                      {config.opening.monogram}
                    </span>
                  </div>

                  {unwrapPhase === 'tied' && (
                    <span className={styles.envRibbonPulse} aria-hidden="true">
                      <span className={styles.pulsingTapRing} />
                      <span className={styles.pulsingTapCore} />
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.inspectBottomControls}>
            <button
              type="button"
              className={styles.inspectRotateNudgeBtn}
              onClick={() => nudgeRotateY(-90)}
              disabled={unwrapPhase !== 'tied'}
            >
              <RotateCcw size={15} />
              <span>Balik Sisi</span>
            </button>

            <button
              type="button"
              className={styles.inspectActionHighlightBtn}
              onClick={() => handleUntieEnvelopeRibbon()}
              disabled={unwrapPhase !== 'tied'}
              data-testid="untie-envelope-btn"
            >
              {unwrapPhase === 'tied' ? 'Lepas Ikatan Pita' : 'Membuka Amplop...'}
            </button>

            <button
              type="button"
              className={styles.inspectRotateNudgeBtn}
              onClick={() => nudgeRotateY(90)}
              disabled={unwrapPhase !== 'tied'}
            >
              <span>Balik Sisi</span>
              <RotateCw size={15} />
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE 4: REVEALED ORNATE INVITATION CARD & "MASUK KE ATELIER" CTA
          ===================================================================== */}
      {stage === 'card' && (
        <div
          className={styles.inspectOverlayStage}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
            const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
            setCardTilt({ rx: -ny * 10, ry: nx * 12 });
          }}
          onPointerLeave={() => setCardTilt({ rx: 0, ry: 0 })}
          data-testid="puzzle-stage-card-revealed"
        >
          <div className={styles.inspectViewfinderCorners} aria-hidden="true">
            <span className={styles.vfTL} />
            <span className={styles.vfTR} />
            <span className={styles.vfBL} />
            <span className={styles.vfBR} />
          </div>

          <div
            className={styles.revealedCard3DWrap}
            style={{
              transform: `perspective(1100px) rotateX(${cardTilt.rx.toFixed(
                2
              )}deg) rotateY(${cardTilt.ry.toFixed(2)}deg)`,
            }}
          >
            <OrnateFrenchCard variant="arched" className={styles.gateOrnateCard}>
              <CanvasEditableText
                fieldId="atelier_label"
                value={c.atelier_label ?? ''}
                fallback={config.opening.atelierLabel}
                fontFamily={getBodyFont('atelier_label')}
                tag="p"
                maxLength={56}
                className={styles.gateKicker}
                bridge={editorBridge}
              />

              <div className={styles.gateDedicationRow}>
                <span className={styles.gatePourPrefix}>Khusus Untuk</span>
                <CanvasEditableText
                  fieldId="recipient_name"
                  value={c.recipient_name ?? ''}
                  fallback={config.opening.recipientName}
                  fontFamily={getDisplayFont('recipient_name')}
                  tag="h1"
                  maxLength={36}
                  className={styles.gateRecipientTitle}
                  bridge={editorBridge}
                />
              </div>

              <div className={styles.botanicalRule} aria-hidden="true">
                <span className={styles.botanicalRuleLine} />
                <span className={styles.botanicalRuleDiamond} />
                <span className={styles.botanicalRuleLine} />
              </div>

              <CanvasEditableText
                fieldId="door_headline"
                value={c.door_headline ?? ''}
                fallback={config.opening.doorHeadline}
                fontFamily={getDisplayFont('door_headline')}
                tag="p"
                maxLength={85}
                className={styles.gateHeadline}
                bridge={editorBridge}
              />

              <CanvasEditableText
                fieldId="door_subtitle"
                value={c.door_subtitle ?? ''}
                fallback={config.opening.doorSubtitle}
                fontFamily={getBodyFont('door_subtitle')}
                tag="p"
                multiline
                maxLength={140}
                className={styles.gateSubtitle}
                bridge={editorBridge}
              />

              <button
                type="button"
                className={styles.gateEnterBtn}
                onClick={handleEnterAtelierClick}
                data-testid="enter-atelier-btn"
              >
                <span className={styles.gateEnterSealWrap} aria-hidden="true">
                  <img
                    src={FLEURISTE_ASSETS.waxSealRose}
                    alt=""
                    className={styles.gateEnterSealImg}
                  />
                  <span className={styles.gateEnterSealMono}>{config.opening.monogram}</span>
                </span>
                <CanvasEditableText
                  fieldId="door_cta"
                  value={c.door_cta ?? ''}
                  fallback={config.opening.doorCta}
                  fontFamily={getDisplayFont('door_cta')}
                  tag="span"
                  maxLength={34}
                  className={styles.gateEnterLabel}
                  bridge={editorBridge}
                />
              </button>

              <div className={styles.gateFromLine}>
                <span>Dirangkai dengan cinta oleh</span>{' '}
                <CanvasEditableText
                  fieldId="sender_name"
                  value={c.sender_name ?? ''}
                  fallback={config.opening.senderName}
                  fontFamily={getDisplayFont('sender_name')}
                  tag="span"
                  maxLength={36}
                  className={styles.gateSenderHighlight}
                  bridge={editorBridge}
                />
              </div>
            </OrnateFrenchCard>
          </div>

          <button
            type="button"
            className={styles.replayInspectTextBtn}
            onClick={() => {
              stopInertia();
              setUnwrapPhase('tied');
              setStage('table');
            }}
          >
            Periksa Ulang Buket di Meja
          </button>
        </div>
      )}

      {entering && (
        <div className={styles.gatePetalBurstLayer} aria-hidden="true">
          {BURST_PETALS.map((p) => (
            <img
              key={p.id}
              src={p.img}
              alt=""
              className={styles.gateBurstPetal}
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
