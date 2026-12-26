'use client';

import React, { useEffect, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { MidnightLanternConfig } from '@/lib/midnightLanternConfig';
import { TANGLED_BASE, type SceneId } from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene06.module.css';

const styles = { ...baseStyles, ...sceneStyles };

interface Scene06Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  sceneVisitKey: number;
  navigateScene: (next: SceneId) => void;
}

export default function Scene06({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  sceneVisitKey,
  navigateScene,
}: Scene06Props) {
  // Scene 06: 3D Fluid Pendulum Wish Scrolls Physically Tied Under Royal Lanterns
  const [flippedHopes, setFlippedHopes] = useState<boolean[]>(() =>
    editorBridge ? [true, true, false] : [false, false, false]
  );

  useEffect(() => {
    setFlippedHopes(editorBridge ? [true, true, false] : [false, false, false]);
  }, [sceneVisitKey, editorBridge]);

  // Auto-flip matching wish scroll open when selected from the Customize Editor sidebar
  useEffect(() => {
    if (!editorBridge?.selectedFieldId) return;
    const match = editorBridge.selectedFieldId.match(/^hope_(\d+)_/);
    if (match) {
      const idx = Number(match[1]) - 1;
      if (idx >= 0 && idx < config.wishAndGoals.hopeCards.length) {
        setFlippedHopes((prev) =>
          prev[idx] ? prev : prev.map((v, i) => (i === idx ? true : v))
        );
      }
    }
  }, [editorBridge?.selectedFieldId, config.wishAndGoals.hopeCards.length]);

  const toggleHopeCard = (idx: number) => {
    setFlippedHopes((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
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
                            className={styles.wishFrontBodyText}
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
                  className={styles.royalLetterBodyText}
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
  );
}
