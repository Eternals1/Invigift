'use client';

import React, { useCallback, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { LaPetiteFleuristeConfig } from '@/lib/laPetiteFleuristeConfig';
import {
  FLEURISTE_ASSETS,
  OrnateFrenchCard,
  PETAL_IMAGES,
  ScallopedPageButton,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene01EntreeProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  onNextPage: () => void;
}

interface BasinPetalState {
  id: string;
  img: string;
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
  rot: number;
  scale: number;
}

interface FallingPetal {
  id: number;
  img: string;
  leftPct: number;
  driftPx: number;
  durationMs: number;
}

interface WaterRipple {
  id: number;
  xPct: number;
  yPct: number;
}

const INITIAL_BASIN_PETALS: BasinPetalState[] = [
  { id: 'bp1', img: PETAL_IMAGES[0], baseX: 28, baseY: 38, dx: 0, dy: 0, rot: -18, scale: 1.0 },
  { id: 'bp2', img: PETAL_IMAGES[1], baseX: 66, baseY: 35, dx: 0, dy: 0, rot: 26, scale: 0.94 },
  { id: 'bp3', img: PETAL_IMAGES[2], baseX: 48, baseY: 50, dx: 0, dy: 0, rot: 8, scale: 1.06 },
  { id: 'bp4', img: PETAL_IMAGES[0], baseX: 35, baseY: 62, dx: 0, dy: 0, rot: 44, scale: 0.88 },
  { id: 'bp5', img: PETAL_IMAGES[1], baseX: 62, baseY: 60, dx: 0, dy: 0, rot: -32, scale: 0.92 },
  { id: 'bp6', img: FLEURISTE_ASSETS.peonyBudHead, baseX: 52, baseY: 34, dx: 0, dy: 0, rot: 12, scale: 1.1 },
  { id: 'bp7', img: PETAL_IMAGES[2], baseX: 74, baseY: 49, dx: 0, dy: 0, rot: -15, scale: 0.84 },
];

export default function Scene01Entree({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  onNextPage,
}: Scene01EntreeProps) {
  const [fallingPetals, setFallingPetals] = useState<FallingPetal[]>([]);
  const [basinPetals, setBasinPetals] = useState<BasinPetalState[]>(INITIAL_BASIN_PETALS);
  const [ripples, setRipples] = useState<WaterRipple[]>([]);

  const handleStageAirTap = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[data-basin-stage="true"]')) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const now = Date.now();
    const spawned: FallingPetal[] = Array.from({ length: 5 }, (_, idx) => ({
      id: now + idx,
      img: PETAL_IMAGES[(now + idx) % PETAL_IMAGES.length],
      leftPct: Math.max(8, Math.min(92, clickPct + (idx - 2) * 8)),
      driftPx: (idx % 2 === 0 ? 1 : -1) * (24 + idx * 10),
      durationMs: 3000 + idx * 260,
    }));

    setFallingPetals((prev) => [...prev.slice(-12), ...spawned]);
    window.setTimeout(() => {
      const ids = new Set(spawned.map((s) => s.id));
      setFallingPetals((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 4400);
  }, []);

  const handleBasinInteract = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const yPct = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;

    const rid = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-5), { id: rid, xPct, yPct }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== rid));
    }, 1450);

    setBasinPetals((prev) =>
      prev.map((p) => {
        const curX = p.baseX + p.dx;
        const curY = p.baseY + p.dy;
        const vx = curX - xPct;
        const vy = curY - yPct;
        const dist = Math.hypot(vx, vy) || 1;
        if (dist > 44) return p;
        const force = ((44 - dist) / 44) * 14;
        return {
          ...p,
          dx: Math.max(-16, Math.min(16, p.dx + (vx / dist) * force)),
          dy: Math.max(-11, Math.min(11, p.dy + (vy / dist) * force * 0.72)),
          rot: p.rot + (vx >= 0 ? 16 : -16),
        };
      })
    );
  }, []);

  return (
    <section
      className={styles.pageViewport}
      onClick={handleStageAirTap}
      data-testid="scene-01-entree"
    >
      {/* Live Falling Blush Petals Layer */}
      <div className={styles.fallingPetalsViewport} aria-hidden="true">
        {fallingPetals.map((fp) => (
          <img
            key={fp.id}
            src={fp.img}
            alt=""
            className={styles.fallingPetalSprite}
            style={
              {
                left: `${fp.leftPct}%`,
                '--drift-x': `${fp.driftPx}px`,
                animationDuration: `${fp.durationMs}ms`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className={styles.entreePageStage}>
        {/* Scalloped Crest Header Plaque + Ornate Welcome Note Card */}
        <div className={styles.entreeCardColumn}>
          <div className={styles.crestBannerWrap}>
            <img
              src={FLEURISTE_ASSETS.scallopedCrestBanner}
              alt=""
              className={styles.crestBannerImg}
              aria-hidden="true"
            />
            <CanvasEditableText
              fieldId="welcome_eyebrow"
              value={c.welcome_eyebrow ?? ''}
              fallback={config.opening.welcomeEyebrow}
              fontFamily={getBodyFont('welcome_eyebrow')}
              tag="span"
              maxLength={48}
              className={styles.crestBannerText}
              bridge={editorBridge}
            />
          </div>

          <OrnateFrenchCard variant="scalloped" className={styles.welcomeOrnateCard}>
            <CanvasEditableText
              fieldId="welcome_title"
              value={c.welcome_title ?? ''}
              fallback={config.opening.welcomeTitle}
              fontFamily={getDisplayFont('welcome_title')}
              tag="h2"
              maxLength={68}
              className={styles.welcomeCardTitle}
              bridge={editorBridge}
            />

            <div className={styles.botanicalRule} aria-hidden="true">
              <span className={styles.botanicalRuleLine} />
              <span className={styles.botanicalRuleDiamond} />
              <span className={styles.botanicalRuleLine} />
            </div>

            <CanvasEditableText
              fieldId="welcome_quote"
              value={c.welcome_quote ?? ''}
              fallback={config.opening.welcomeQuote}
              fontFamily={getBodyFont('welcome_quote')}
              tag="p"
              multiline
              maxLength={260}
              className={styles.welcomeQuoteBody}
              bridge={editorBridge}
            />
          </OrnateFrenchCard>
        </div>

        {/* Interactive Porcelain Rosewater Basin */}
        <div className={styles.basinStageWrap} data-basin-stage="true">
          <div
            className={styles.basinHitStage}
            onClick={handleBasinInteract}
            role="button"
            tabIndex={0}
            aria-label="Sentuh permukaan air mawar untuk membuat riak kelopak"
            data-testid="rosewater-basin-hit"
          >
            <img
              src={FLEURISTE_ASSETS.rosewaterBasin}
              alt="Mangkuk Porselen Air Mawar"
              className={styles.basinBowlImg}
            />

            <div className={styles.basinWaterZone} aria-hidden="true">
              {ripples.map((rp) => (
                <span
                  key={rp.id}
                  className={styles.basinWaterRipple}
                  style={{ left: `${rp.xPct}%`, top: `${rp.yPct}%` }}
                />
              ))}

              {basinPetals.map((p) => (
                <div
                  key={p.id}
                  className={styles.basinFloatingPetalWrap}
                  style={{
                    left: `${p.baseX + p.dx}%`,
                    top: `${p.baseY + p.dy}%`,
                    transform: `translate(-50%, -50%) rotate(${p.rot}deg) scale(${p.scale})`,
                  }}
                >
                  <span className={styles.basinPetalContactShadow} />
                  <img src={p.img} alt="" className={styles.basinFloatingPetalImg} />
                </div>
              ))}
            </div>
          </div>
          <p className={styles.interactionCaption}>
            Sentuh air mawar pada mangkuk (atau latar ruangan) untuk menggerakkan kelopak bunga
          </p>
        </div>
      </div>

      <div className={styles.pageBottomActionRow}>
        <ScallopedPageButton
          label="Putar Kotak Musik Bunga"
          onClick={onNextPage}
          testId="next-to-music-btn"
        />
      </div>
    </section>
  );
}
