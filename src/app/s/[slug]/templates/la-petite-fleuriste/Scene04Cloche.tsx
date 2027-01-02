'use client';

import React, { useEffect, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type {
  FleuristeClochePhoto,
  LaPetiteFleuristeConfig,
} from '@/lib/laPetiteFleuristeConfig';
import {
  FLEURISTE_ASSETS,
  HerbariumPhotoSlot,
  OrnateFrenchCard,
  PETAL_IMAGES,
  ScallopedPageButton,
  type StemId,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene04ClocheProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  isMobile: boolean;
  collectedStems: StemId[];
  onCollectStem: (id: StemId) => void;
  onNextPage: () => void;
}

const DESKTOP_SCATTER = [
  { x: -1.35, y: -0.34, rot: -7.5 },
  { x: -0.02, y: -0.4, rot: 2 },
  { x: 1.33, y: -0.32, rot: 7 },
  { x: -1.22, y: 0.48, rot: 5 },
  { x: 0.03, y: 0.54, rot: -3 },
  { x: 1.26, y: 0.46, rot: -6 },
];

const MOBILE_SCATTER = [
  { x: -0.54, y: -0.92, rot: -5.5 },
  { x: 0.54, y: -0.88, rot: 5 },
  { x: -0.56, y: 0.02, rot: 4 },
  { x: 0.56, y: 0.06, rot: -4.5 },
  { x: -0.52, y: 0.96, rot: -4 },
  { x: 0.52, y: 1.0, rot: 4.5 },
];

const BLOOM_BURST_PETALS = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  img: PETAL_IMAGES[i % PETAL_IMAGES.length],
  tx: `${Math.round(Math.cos((i / 16) * Math.PI * 2) * (115 + (i % 3) * 42))}px`,
  ty: `${Math.round(Math.sin((i / 16) * Math.PI * 2) * (90 + (i % 4) * 32) - 20)}px`,
  rot: `${(i % 2 === 0 ? 1 : -1) * (90 + i * 22)}deg`,
}));

export default function Scene04Cloche({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  isMobile,
  collectedStems,
  onCollectStem,
  onNextPage,
}: Scene04ClocheProps) {
  const photos = config.crystalCloche.photos;
  const [bloomTaps, setBloomTaps] = useState(0);
  const [mistSprayKey, setMistSprayKey] = useState(0);
  const [activeLightboxIdx, setActiveLightboxIdx] = useState<number | null>(null);
  const [frontCardIdx, setFrontCardIdx] = useState<number | null>(null);

  const isFullyBloomed = bloomTaps >= 4;

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const m = sel.match(/^cloche_([1-6])_/);
    if (m) {
      setBloomTaps(4);
      setFrontCardIdx(Number(m[1]) - 1);
    }
  }, [editorBridge?.selectedFieldId]);

  const handleTapCloche = () => {
    if (isFullyBloomed) return;
    const next = bloomTaps + 1;
    setBloomTaps(next);
    setMistSprayKey((k) => k + 1);
    if (next >= 4) {
      onCollectStem(3);
    }
  };

  const scatterLayout = isMobile ? MOBILE_SCATTER : DESKTOP_SCATTER;
  const activePhoto: FleuristeClochePhoto | null =
    activeLightboxIdx !== null ? photos[activeLightboxIdx] ?? null : null;
  const stem3Collected = collectedStems.includes(3);

  return (
    <section className={styles.pageViewport} data-testid="scene-04-cloche">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrow}>{config.crystalCloche.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="cloche_section_title"
          value={c.cloche_section_title ?? ''}
          fallback={config.crystalCloche.sectionTitle}
          fontFamily={getDisplayFont('cloche_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeading}
          bridge={editorBridge}
        />
        <p className={styles.compactSubHint}>
          {stem3Collected
            ? 'Tangkai III (French Parrot Tulip) terpetik • Klik kartu untuk melihat foto penuh'
            : `Ketuk kubah kristal 4 kali untuk memekarkan peony (${bloomTaps} / 4)`}
        </p>
      </div>

      {!isFullyBloomed ? (
        <div className={styles.clocheStageContainer}>
          <div
            className={`${styles.clocheInteractiveBell} ${
              bloomTaps === 1
                ? styles.clocheStageTap1
                : bloomTaps === 2
                  ? styles.clocheStageTap2
                  : bloomTaps === 3
                    ? styles.clocheStageTap3
                    : ''
            }`}
            onClick={handleTapCloche}
            role="button"
            tabIndex={0}
            aria-label={`Teteskan embun pada kubah kaca (${bloomTaps}/4)`}
            data-testid="crystal-cloche-trigger"
          >
            {mistSprayKey > 0 && (
              <div key={`mist-${mistSprayKey}`} className={styles.dewMistSpray} aria-hidden="true" />
            )}

            {bloomTaps > 0 && (
              <svg
                viewBox="0 0 320 340"
                className={styles.petalSeamGlowSvg}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="petalShaftGrad" x1="0.5" y1="1" x2="0.5" y2="0">
                    <stop offset="0%" stopColor="rgba(255, 224, 186, 0.92)" />
                    <stop offset="45%" stopColor="rgba(248, 174, 198, 0.58)" />
                    <stop offset="100%" stopColor="rgba(248, 174, 198, 0)" />
                  </linearGradient>
                  <filter id="petalSeamBloom" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="5" />
                  </filter>
                </defs>
                <polygon
                  points="154,208 118,78 138,70 160,204"
                  fill="url(#petalShaftGrad)"
                  filter="url(#petalSeamBloom)"
                  opacity={Math.min(1, bloomTaps * 0.34)}
                />
                {bloomTaps >= 2 && (
                  <>
                    <polygon
                      points="160,202 152,50 174,50 166,202"
                      fill="url(#petalShaftGrad)"
                      filter="url(#petalSeamBloom)"
                      opacity={Math.min(1, (bloomTaps - 0.8) * 0.42)}
                    />
                    <polygon
                      points="166,208 198,76 218,88 172,212"
                      fill="url(#petalShaftGrad)"
                      filter="url(#petalSeamBloom)"
                      opacity={Math.min(1, (bloomTaps - 1) * 0.45)}
                    />
                  </>
                )}
                {bloomTaps >= 3 && (
                  <>
                    <polygon
                      points="146,216 74,118 90,102 152,212"
                      fill="url(#petalShaftGrad)"
                      filter="url(#petalSeamBloom)"
                      opacity="0.88"
                    />
                    <polygon
                      points="174,216 238,110 250,128 178,220"
                      fill="url(#petalShaftGrad)"
                      filter="url(#petalSeamBloom)"
                      opacity="0.88"
                    />
                  </>
                )}
              </svg>
            )}

            <div className={styles.glassBellDome} aria-hidden="true">
              <div className={styles.glassBellBrassFinial} />
              <div className={styles.glassBellBody}>
                <div className={styles.glassBellSpecularLeft} />
                <div className={styles.glassBellSpecularRight} />
                <div className={styles.glassBellCondensation} />
              </div>

              <div className={styles.clocheFlowerCore}>
                <img
                  src={
                    bloomTaps >= 2
                      ? FLEURISTE_ASSETS.peonyBloomHead
                      : FLEURISTE_ASSETS.peonyBudHead
                  }
                  alt="Kuncup Peony"
                  className={styles.clochePeonyImg}
                  style={{ transform: `scale(${0.82 + bloomTaps * 0.11})` }}
                />
              </div>
            </div>

            <div className={styles.clocheBrassPedestal} aria-hidden="true" />

            <span className={styles.clocheTapPulse} aria-hidden="true">
              <span className={styles.pulsingTapRing} />
              <span className={styles.pulsingTapCore} />
            </span>
          </div>

          <div className={styles.dewProgressRow}>
            {[1, 2, 3, 4].map((step) => (
              <span
                key={step}
                className={`${styles.dewProgressDot} ${
                  bloomTaps >= step ? styles.dewProgressDotFilled : ''
                }`}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.bloomedGalleryStage} data-testid="cloche-photo-pile">
          <div className={styles.clocheBurstPetalsWrap} aria-hidden="true">
            {BLOOM_BURST_PETALS.map((bp) => (
              <img
                key={bp.id}
                src={bp.img}
                alt=""
                className={styles.clocheBurstPetal}
                style={
                  {
                    '--tx': bp.tx,
                    '--ty': bp.ty,
                    '--rot': bp.rot,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <div className={styles.wideHerbariumPile}>
            {photos.map((photo, idx) => {
              const pos = scatterLayout[idx] ?? scatterLayout[0];
              const isFront = frontCardIdx === idx;
              return (
                <div
                  key={photo.id}
                  className={`${styles.herbariumPileCard} ${
                    isFront ? styles.herbariumPileCardFront : ''
                  }`}
                  style={
                    {
                      '--cx': pos.x,
                      '--cy': pos.y,
                      '--crot': `${pos.rot}deg`,
                      zIndex: isFront ? 24 : 10 + idx,
                      animationDelay: `${idx * 70}ms`,
                    } as React.CSSProperties
                  }
                  onClick={() => {
                    setFrontCardIdx(idx);
                    if (!editorBridge) setActiveLightboxIdx(idx);
                  }}
                  data-testid={`herbarium-card-${idx + 1}`}
                >
                  <OrnateFrenchCard variant="scalloped" className={styles.pileScallopedCard}>
                    <div className={styles.herbariumCardPhotoArea}>
                      <HerbariumPhotoSlot
                        fieldId={photo.photoFieldId}
                        photoUrl={photo.photoUrl}
                        fallbackIndex={idx}
                        labelHint={photo.caption}
                        editorBridge={editorBridge}
                        onNormalClick={() => setActiveLightboxIdx(idx)}
                      />
                    </div>
                    <div className={styles.herbariumCardFooter}>
                      <CanvasEditableText
                        fieldId={photo.dateFieldId}
                        value={c[photo.dateFieldId] ?? ''}
                        fallback={photo.date}
                        fontFamily={getBodyFont(photo.dateFieldId)}
                        tag="span"
                        maxLength={28}
                        className={styles.herbariumCardDate}
                        bridge={editorBridge}
                      />
                      <CanvasEditableText
                        fieldId={photo.captionFieldId}
                        value={c[photo.captionFieldId] ?? ''}
                        fallback={photo.caption}
                        fontFamily={getBodyFont(photo.captionFieldId)}
                        tag="p"
                        maxLength={160}
                        className={styles.herbariumCardCaption}
                        bridge={editorBridge}
                      />
                    </div>
                  </OrnateFrenchCard>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className={styles.pageBottomActionRow}>
        {isFullyBloomed && (
          <button
            type="button"
            className={styles.replayBloomTextBtn}
            onClick={() => {
              setBloomTaps(0);
              setFrontCardIdx(null);
            }}
          >
            Ulangi Mekar
          </button>
        )}
        <ScallopedPageButton
          label="Lihat Jam Musim Cinta"
          onClick={onNextPage}
          testId="next-to-clock-btn"
        />
      </div>

      {activePhoto && activeLightboxIdx !== null && (
        <div
          className={styles.atelierModalBackdrop}
          onClick={() => setActiveLightboxIdx(null)}
          role="dialog"
          aria-modal="true"
          data-testid="cloche-lightbox-modal"
        >
          <div className={styles.atelierModalWrap} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.modalCornerCloseBtn}
              onClick={() => setActiveLightboxIdx(null)}
              aria-label="Tutup foto"
            >
              ✕
            </button>

            <OrnateFrenchCard variant="arched" className={styles.modalOrnateCard}>
              <div className={styles.modalPhotoFrame}>
                <HerbariumPhotoSlot
                  fieldId={activePhoto.photoFieldId}
                  photoUrl={activePhoto.photoUrl}
                  fallbackIndex={activeLightboxIdx}
                  labelHint={activePhoto.caption}
                  editorBridge={editorBridge}
                />
              </div>

              <CanvasEditableText
                fieldId={activePhoto.dateFieldId}
                value={c[activePhoto.dateFieldId] ?? ''}
                fallback={activePhoto.date}
                fontFamily={getBodyFont(activePhoto.dateFieldId)}
                tag="p"
                maxLength={28}
                className={styles.modalDateLabel}
                bridge={editorBridge}
              />

              <CanvasEditableText
                fieldId={activePhoto.captionFieldId}
                value={c[activePhoto.captionFieldId] ?? ''}
                fallback={activePhoto.caption}
                fontFamily={getDisplayFont(activePhoto.captionFieldId)}
                tag="p"
                multiline
                maxLength={160}
                className={styles.modalMemoryStory}
                bridge={editorBridge}
              />
            </OrnateFrenchCard>
          </div>
        </div>
      )}
    </section>
  );
}
