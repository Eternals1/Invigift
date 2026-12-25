'use client';

import React from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { MidnightLanternConfig } from '@/lib/midnightLanternConfig';
import {
  RoyalPlaqueButton,
  SCENE1_WATER_LOTUSES,
  SubmergedBoat,
  TANGLED_BASE,
  type ClickRippleFx,
} from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene01.module.css';

const styles = { ...baseStyles, ...sceneStyles };

interface Scene01Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  getActivistsFont: (fieldId: string) => string;
  isMobile: boolean;
  sceneVisitKey: number;
  waterClickRipples: ClickRippleFx[];
  lotusOffsets: Array<{ dx: number; dy: number }>;
  handleScene1StageClick: (e: React.MouseEvent<HTMLElement>) => void;
  handleOpenStory: () => void;
}

export default function Scene01({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  getActivistsFont,
  isMobile,
  sceneVisitKey,
  waterClickRipples,
  lotusOffsets,
  handleScene1StageClick,
  handleOpenStory,
}: Scene01Props) {
  return (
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
      <SubmergedBoat />
    </section>
  );
}
