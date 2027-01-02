'use client';

import React, { useEffect, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type {
  FleuristeDrawerItem,
  LaPetiteFleuristeConfig,
} from '@/lib/laPetiteFleuristeConfig';
import {
  FLEURISTE_ASSETS,
  HerbariumPhotoSlot,
  OrnateFrenchCard,
  ScallopedPageButton,
  type StemId,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene03CabinetProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  collectedStems: StemId[];
  onCollectStem: (id: StemId) => void;
  onNextPage: () => void;
}

export default function Scene03Cabinet({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  collectedStems,
  onCollectStem,
  onNextPage,
}: Scene03CabinetProps) {
  const drawers = config.herbariumCabinet.drawers;
  const [tapCounts, setTapCounts] = useState<Record<number, number>>({});
  const [openedIndices, setOpenedIndices] = useState<number[]>([]);
  const [activeSeqIdx, setActiveSeqIdx] = useState<number>(0);
  const [modalIdx, setModalIdx] = useState<number | null>(null);

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const m = sel.match(/^drawer_([1-5])_/);
    if (m) {
      setModalIdx(Number(m[1]) - 1);
    }
  }, [editorBridge?.selectedFieldId]);

  const getDrawerArtifactImg = (idx: number, isAjarOrOpened: boolean): string => {
    if (idx === 0) return FLEURISTE_ASSETS.keepsakePerfume;
    if (idx === 1) {
      return isAjarOrOpened
        ? FLEURISTE_ASSETS.keepsakeLocketOpened
        : FLEURISTE_ASSETS.keepsakeLocketClosed;
    }
    if (idx === 2) return FLEURISTE_ASSETS.keepsakeJournal;
    if (idx === 3) return FLEURISTE_ASSETS.keepsakeCamera;
    return FLEURISTE_ASSETS.keepsakeMacaron;
  };

  const handleTapDrawer = (idx: number) => {
    if (openedIndices.includes(idx)) {
      setModalIdx(idx);
      return;
    }
    const nextTap = (tapCounts[idx] ?? 0) + 1;
    setTapCounts((prev) => ({ ...prev, [idx]: nextTap }));
    if (nextTap >= 2) {
      setOpenedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      setModalIdx(idx);
      onCollectStem(2);
    }
  };

  const handleCloseModal = () => {
    if (modalIdx !== null) {
      for (let step = 1; step <= drawers.length; step += 1) {
        const candidate = (modalIdx + step) % drawers.length;
        if (!openedIndices.includes(candidate)) {
          setActiveSeqIdx(candidate);
          break;
        }
      }
    }
    setModalIdx(null);
  };

  const activeModalItem: FleuristeDrawerItem | null =
    modalIdx !== null ? drawers[modalIdx] ?? null : null;

  const allOpened = openedIndices.length >= drawers.length;
  const stem2Collected = collectedStems.includes(2);

  return (
    <section className={styles.pageViewport} data-testid="scene-03-cabinet">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrow}>{config.herbariumCabinet.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="cabinet_section_title"
          value={c.cabinet_section_title ?? ''}
          fallback={config.herbariumCabinet.sectionTitle}
          fontFamily={getDisplayFont('cabinet_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeading}
          bridge={editorBridge}
        />
        <p className={styles.compactSubHint}>
          {stem2Collected
            ? `Tangkai II (Ranunculus) terpetik • ${openedIndices.length}/5 laci terbuka`
            : 'Ketuk 2 kali pada lingkaran putih di laci untuk membuka benda kenangan'}
        </p>
      </div>

      <div className={styles.apothecaryCabinetShell}>
        <div className={styles.cabinetCrownMolding} aria-hidden="true" />

        <div className={styles.cabinetDrawersGrid}>
          {drawers.map((drawer, idx) => {
            const taps = tapCounts[idx] ?? 0;
            const isAjar = taps === 1 && !openedIndices.includes(idx);
            const isOpened = openedIndices.includes(idx);
            const isCurrentTarget = !allOpened && activeSeqIdx === idx && !isOpened;
            const artifactSrc = getDrawerArtifactImg(idx, isAjar || isOpened);

            return (
              <div
                key={drawer.id}
                className={`${styles.cabinetDrawerCell} ${
                  isAjar ? styles.cabinetDrawerCellAjar : ''
                } ${isOpened ? styles.cabinetDrawerCellOpened : ''}`}
              >
                <button
                  type="button"
                  className={styles.cabinetDrawerHitbox}
                  onClick={() => handleTapDrawer(idx)}
                  aria-label={`Laci ${drawer.roman}: ${drawer.title}`}
                  data-testid={`cabinet-drawer-${idx + 1}`}
                >
                  <OrnateFrenchCard variant="scalloped" className={styles.drawerScallopedFace}>
                    <div className={styles.drawerInnerWarmGlow} aria-hidden="true" />

                    <div className={styles.drawerBrassLabelPlate}>
                      <span className={styles.drawerRomanNum}>LACI {drawer.roman}</span>
                      <span className={styles.drawerArtifactTag}>{drawer.artifactLabel}</span>
                    </div>

                    <div className={styles.drawerArchedNiche}>
                      {idx === 0 && (isAjar || isOpened) && (
                        <span className={styles.perfumeRoseMist} aria-hidden="true" />
                      )}
                      <img
                        src={artifactSrc}
                        alt={drawer.artifactLabel}
                        className={styles.drawerKeepsakeImg}
                      />
                    </div>

                    <div className={styles.drawerBottomBar}>
                      <span className={styles.porcelainKnob} aria-hidden="true" />
                      <span className={styles.drawerPreviewTitle}>{drawer.title}</span>
                    </div>
                  </OrnateFrenchCard>
                </button>

                {(isCurrentTarget || isAjar) && (
                  <button
                    type="button"
                    className={`${styles.pulsingTapTarget} ${
                      isAjar ? styles.pulsingTapTargetSecond : ''
                    }`}
                    onClick={() => handleTapDrawer(idx)}
                    aria-label={`Ketuk laci ${drawer.roman}`}
                  >
                    <span className={styles.pulsingTapRing} />
                    <span className={styles.pulsingTapCore} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className={styles.cabinetBasePlinth} aria-hidden="true" />
      </div>

      <div className={styles.pageBottomActionRow}>
        <ScallopedPageButton
          label="Menuju Rumah Kaca"
          onClick={onNextPage}
          testId="next-to-cloche-btn"
        />
      </div>

      {activeModalItem && modalIdx !== null && (
        <div
          className={styles.atelierModalBackdrop}
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
          data-testid="cabinet-memory-modal"
        >
          <div className={styles.atelierModalWrap} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.modalCornerCloseBtn}
              onClick={handleCloseModal}
              aria-label="Tutup kenangan"
              data-testid="cabinet-modal-close"
            >
              ✕
            </button>

            <OrnateFrenchCard variant="arched" className={styles.modalOrnateCard}>
              <div className={styles.modalKeepsakeHeader}>
                <img
                  src={getDrawerArtifactImg(modalIdx, true)}
                  alt=""
                  className={styles.modalKeepsakeBadgeImg}
                />
                <div>
                  <span className={styles.modalKeepsakeEyebrow}>
                    LACI {activeModalItem.roman} • {activeModalItem.artifactLabel}
                  </span>
                  <CanvasEditableText
                    fieldId={activeModalItem.dateFieldId}
                    value={c[activeModalItem.dateFieldId] ?? ''}
                    fallback={activeModalItem.date}
                    fontFamily={getBodyFont(activeModalItem.dateFieldId)}
                    tag="p"
                    maxLength={32}
                    className={styles.modalDateLabel}
                    bridge={editorBridge}
                  />
                </div>
              </div>

              <div className={styles.modalPhotoFrame}>
                <HerbariumPhotoSlot
                  fieldId={activeModalItem.photoFieldId}
                  photoUrl={activeModalItem.photoUrl}
                  fallbackIndex={modalIdx}
                  labelHint={activeModalItem.title}
                  editorBridge={editorBridge}
                />
              </div>

              <CanvasEditableText
                fieldId={activeModalItem.titleFieldId}
                value={c[activeModalItem.titleFieldId] ?? ''}
                fallback={activeModalItem.title}
                fontFamily={getDisplayFont(activeModalItem.titleFieldId)}
                tag="h3"
                maxLength={54}
                className={styles.modalMemoryTitle}
                bridge={editorBridge}
              />

              <CanvasEditableText
                fieldId={activeModalItem.storyFieldId}
                value={c[activeModalItem.storyFieldId] ?? ''}
                fallback={activeModalItem.story}
                fontFamily={getBodyFont(activeModalItem.storyFieldId)}
                tag="p"
                multiline
                maxLength={280}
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
