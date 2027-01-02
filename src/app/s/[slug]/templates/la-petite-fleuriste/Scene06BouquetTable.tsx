'use client';

import React, { useEffect, useState } from 'react';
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
  STEM_CATALOG,
  type StemId,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene06BouquetTableProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  collectedStems: StemId[];
  onCollectAllStems: () => void;
  bouquetTied: boolean;
  onTieBouquet: () => void;
  onResetBouquet: () => void;
  onNextPage: () => void;
}

const BOUQUET_STEM_SLOTS: Array<{
  id: StemId;
  leftPct: number;
  topPct: number;
  widthPct: number;
  rotDeg: number;
  zIndex: number;
  hotspotX: number;
  hotspotY: number;
}> = [
  { id: 2, leftPct: 33, topPct: 12, widthPct: 33, rotDeg: -21, zIndex: 3, hotspotX: 27, hotspotY: 24 },
  { id: 3, leftPct: 67, topPct: 11, widthPct: 34, rotDeg: 20, zIndex: 3, hotspotX: 73, hotspotY: 23 },
  { id: 5, leftPct: 53, topPct: 5, widthPct: 38, rotDeg: 6, zIndex: 2, hotspotX: 55, hotspotY: 14 },
  { id: 4, leftPct: 40, topPct: 20, widthPct: 36, rotDeg: -10, zIndex: 4, hotspotX: 37, hotspotY: 35 },
  { id: 1, leftPct: 55, topPct: 17, widthPct: 41, rotDeg: 5, zIndex: 5, hotspotX: 58, hotspotY: 33 },
];

const TIE_CELEBRATION_PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  img: PETAL_IMAGES[i % PETAL_IMAGES.length],
  tx: `${Math.round(Math.cos((i / 18) * Math.PI * 2) * (130 + (i % 4) * 40))}px`,
  ty: `${Math.round(Math.sin((i / 18) * Math.PI * 2) * (115 + (i % 3) * 35))}px`,
  rot: `${(i % 2 === 0 ? 1 : -1) * (110 + i * 24)}deg`,
}));

export default function Scene06BouquetTable({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  collectedStems,
  onCollectAllStems,
  bouquetTied,
  onTieBouquet,
  onResetBouquet,
  onNextPage,
}: Scene06BouquetTableProps) {
  const [selectedStemIdx, setSelectedStemIdx] = useState<number>(0);
  const [tieBurstNonce, setTieBurstNonce] = useState(0);

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const m = sel.match(/^stem_([1-5])_note$/);
    if (m) {
      if (!bouquetTied) onTieBouquet();
      setSelectedStemIdx(Number(m[1]) - 1);
    }
  }, [editorBridge?.selectedFieldId, bouquetTied, onTieBouquet]);

  const handleTieRibbonClick = () => {
    onCollectAllStems();
    onTieBouquet();
    setTieBurstNonce((n) => n + 1);
  };

  const stemsData = config.bouquetTable.stems;
  const activeStemNote = stemsData[selectedStemIdx] ?? stemsData[0];

  return (
    <section className={styles.pageViewport} data-testid="scene-06-bouquet">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrowLight}>{config.bouquetTable.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="bouquet_section_title"
          value={c.bouquet_section_title ?? ''}
          fallback={config.bouquetTable.sectionTitle}
          fontFamily={getDisplayFont('bouquet_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeadingLight}
          bridge={editorBridge}
        />
      </div>

      <div className={styles.workbenchGrid}>
        <div
          className={`${styles.bouquetAssemblyStage} ${
            bouquetTied ? styles.bouquetAssemblyTied : ''
          }`}
        >
          <div className={styles.wrapPaperBackCone} aria-hidden="true">
            <div className={styles.wrapVellumInnerHalo} />
          </div>

          <div className={styles.bouquetStemsCluster}>
            {BOUQUET_STEM_SLOTS.map((slot) => {
              const meta = STEM_CATALOG[slot.id];
              const isPresent = bouquetTied || collectedStems.includes(slot.id);
              const isSelected = bouquetTied && selectedStemIdx === slot.id - 1;

              return (
                <div
                  key={slot.id}
                  className={`${styles.bouquetStemLayer} ${
                    isPresent ? styles.bouquetStemLayerPresent : styles.bouquetStemLayerGhost
                  } ${isSelected ? styles.bouquetStemLayerSelected : ''}`}
                  style={{
                    left: `${slot.leftPct}%`,
                    top: `${slot.topPct}%`,
                    width: `${slot.widthPct}%`,
                    zIndex: slot.zIndex,
                    transform: `translate(-50%, 0) rotate(${slot.rotDeg}deg)`,
                  }}
                >
                  <img
                    src={meta.asset}
                    alt={meta.name}
                    className={styles.bouquetStemLayerImg}
                  />
                </div>
              );
            })}
          </div>

          <div
            className={`${styles.wrapPaperFrontLeft} ${
              bouquetTied ? styles.wrapPaperFrontFolded : ''
            }`}
            aria-hidden="true"
          />
          <div
            className={`${styles.wrapPaperFrontRight} ${
              bouquetTied ? styles.wrapPaperFrontFolded : ''
            }`}
            aria-hidden="true"
          />

          {!bouquetTied ? (
            <button
              type="button"
              className={styles.untiedRibbonPromptBtn}
              onClick={handleTieRibbonClick}
              data-testid="tie-bouquet-ribbon-btn"
            >
              <span>Tarik Pita Satin & Ikat Buket</span>
            </button>
          ) : (
            <div className={styles.tiedBowAndSealMount}>
              <img
                src={FLEURISTE_ASSETS.bouquetSatinBow}
                alt="Pita Satin Buket Valentine"
                className={styles.tiedSatinBowImg}
              />
              <div className={styles.bouquetWaxSealCrest}>
                <img
                  src={FLEURISTE_ASSETS.waxSealRose}
                  alt=""
                  className={styles.bouquetWaxSealImg}
                />
                <CanvasEditableText
                  fieldId="seal_initials"
                  value={c.seal_initials ?? ''}
                  fallback={config.opening.monogram}
                  fontFamily={getDisplayFont('seal_initials')}
                  tag="span"
                  maxLength={7}
                  className={styles.bouquetWaxSealMono}
                  bridge={editorBridge}
                />
              </div>
            </div>
          )}

          {tieBurstNonce > 0 && (
            <div
              key={`tie-burst-${tieBurstNonce}`}
              className={styles.bouquetBurstOverlay}
              aria-hidden="true"
            >
              {TIE_CELEBRATION_PETALS.map((tp) => (
                <img
                  key={tp.id}
                  src={tp.img}
                  alt=""
                  className={styles.clocheBurstPetal}
                  style={
                    {
                      '--tx': tp.tx,
                      '--ty': tp.ty,
                      '--rot': tp.rot,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {bouquetTied &&
            BOUQUET_STEM_SLOTS.map((slot) => {
              const idx = slot.id - 1;
              const isSelected = selectedStemIdx === idx;
              return (
                <button
                  key={`hs-${slot.id}`}
                  type="button"
                  className={`${styles.flowerHeadHotspot} ${
                    isSelected ? styles.flowerHeadHotspotActive : ''
                  }`}
                  style={{ left: `${slot.hotspotX}%`, top: `${slot.hotspotY}%` }}
                  onClick={() => setSelectedStemIdx(idx)}
                  aria-label={`Baca pesan pada ${STEM_CATALOG[slot.id].name}`}
                  data-testid={`bouquet-flower-hotspot-${slot.id}`}
                >
                  <span className={styles.hotspotNum}>0{slot.id}</span>
                </button>
              );
            })}
        </div>

        {/* Ornate Scalloped Dedication & 5 Secret Flower Notes Panel */}
        <div className={styles.bouquetDedicationPanel}>
          <div className={styles.bouquetGreetingBanner}>
            <CanvasEditableText
              fieldId="valentine_greeting"
              value={c.valentine_greeting ?? ''}
              fallback={config.bouquetTable.valentineGreeting}
              fontFamily={getDisplayFont('valentine_greeting')}
              tag="h3"
              maxLength={72}
              className={styles.valentineGreetingTitle}
              bridge={editorBridge}
            />
          </div>

          <div className={styles.stemTabsRow} role="tablist">
            {stemsData.map((st, idx) => {
              const active = selectedStemIdx === idx;
              return (
                <button
                  key={st.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.stemTabPill} ${active ? styles.stemTabPillActive : ''}`}
                  onClick={() => {
                    if (!bouquetTied) handleTieRibbonClick();
                    setSelectedStemIdx(idx);
                  }}
                >
                  0{idx + 1}
                </button>
              );
            })}
          </div>

          {activeStemNote && (
            <OrnateFrenchCard variant="scalloped" className={styles.stemSecretOrnateCard}>
              <div className={styles.stemNoteHeader}>
                <img
                  src={STEM_CATALOG[(selectedStemIdx + 1) as StemId].asset}
                  alt=""
                  className={styles.stemNoteThumbImg}
                />
                <div>
                  <span className={styles.stemNoteMeaning}>{activeStemNote.meaning}</span>
                  <h4 className={styles.stemNoteFlowerTitle}>{activeStemNote.flowerName}</h4>
                </div>
              </div>

              <CanvasEditableText
                fieldId={activeStemNote.noteFieldId}
                value={c[activeStemNote.noteFieldId] ?? ''}
                fallback={activeStemNote.note}
                fontFamily={getBodyFont(activeStemNote.noteFieldId)}
                tag="p"
                multiline
                maxLength={220}
                className={styles.stemNoteBodyText}
                bridge={editorBridge}
              />
            </OrnateFrenchCard>
          )}

          {bouquetTied && (
            <button
              type="button"
              className={styles.replayRibbonLink}
              onClick={onResetBouquet}
            >
              Ulangi Momen Mengikat Pita
            </button>
          )}
        </div>
      </div>

      <div className={styles.pageBottomActionRow}>
        <ScallopedPageButton
          label="Buka Janji & Kejutan Akhir"
          onClick={onNextPage}
          light
          testId="next-to-finale-btn"
        />
      </div>
    </section>
  );
}
