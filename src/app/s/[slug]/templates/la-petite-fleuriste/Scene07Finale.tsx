'use client';

import React, { useEffect, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { LaPetiteFleuristeConfig } from '@/lib/laPetiteFleuristeConfig';
import { FLEURISTE_ASSETS, OrnateFrenchCard } from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene07FinaleProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  onRestartStory: () => void;
}

const RIBBON_LENGTHS = [46, 62, 42];

export default function Scene07Finale({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  onRestartStory,
}: Scene07FinaleProps) {
  const [voucherUnsealed, setVoucherUnsealed] = useState(false);
  const [swayImpulseId, setSwayImpulseId] = useState<string | null>(null);

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    if (sel.startsWith('voucher_') || sel === 'closing_signature') {
      if (sel !== 'voucher_ribbon_prompt') {
        setVoucherUnsealed(true);
      }
    }
  }, [editorBridge?.selectedFieldId]);

  return (
    <section className={styles.pageViewport} data-testid="scene-07-finale">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrowLight}>{config.finale.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="finale_section_title"
          value={c.finale_section_title ?? ''}
          fallback={config.finale.sectionTitle}
          fontFamily={getDisplayFont('finale_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeadingLight}
          bridge={editorBridge}
        />
      </div>

      <div className={styles.finalePageBody}>
        {/* Rose Trellis Beam & 3 Hanging Scalloped Promise Cards */}
        <div className={styles.trellisHangingStage}>
          <div className={styles.trellisBrassBar} aria-hidden="true" />

          <div className={styles.hangingPromisesGrid}>
            {config.finale.promiseCards.map((card, idx) => {
              const ribbonH = RIBBON_LENGTHS[idx % RIBBON_LENGTHS.length];
              const boosted = swayImpulseId === card.id;

              return (
                <div
                  key={card.id}
                  className={`${styles.pendulumAssembly} ${
                    boosted ? styles.pendulumAssemblyBoost : ''
                  }`}
                  style={{ animationDelay: `${idx * -1.35}s` }}
                  onClick={() => {
                    setSwayImpulseId(card.id);
                    window.setTimeout(() => setSwayImpulseId(null), 1600);
                  }}
                  data-testid={`promise-card-${idx + 1}`}
                >
                  <span className={styles.trellisBrassRing} aria-hidden="true" />
                  <div
                    className={styles.hangingSilkRibbon}
                    style={{ height: `${ribbonH}px` }}
                    aria-hidden="true"
                  />

                  <OrnateFrenchCard variant="arched" className={styles.hangingPromiseOrnate}>
                    <div className={styles.cardBrassEyelet} aria-hidden="true">
                      <span className={styles.eyeletSilkKnot} />
                    </div>

                    <span className={styles.promiseRomanTag}>PROMESSE 0{idx + 1}</span>

                    <CanvasEditableText
                      fieldId={card.titleFieldId}
                      value={c[card.titleFieldId] ?? ''}
                      fallback={card.title}
                      fontFamily={getDisplayFont(card.titleFieldId)}
                      tag="h3"
                      maxLength={34}
                      className={styles.promiseCardTitle}
                      bridge={editorBridge}
                    />

                    <div className={styles.promiseHairline} aria-hidden="true" />

                    <CanvasEditableText
                      fieldId={card.bodyFieldId}
                      value={c[card.bodyFieldId] ?? ''}
                      fallback={card.body}
                      fontFamily={getBodyFont(card.bodyFieldId)}
                      tag="p"
                      multiline
                      maxLength={220}
                      className={styles.promiseCardBody}
                      bridge={editorBridge}
                    />
                  </OrnateFrenchCard>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filigree Vintage Valentine Date / Surprise Voucher */}
        <div className={styles.valentineVoucherWrap}>
          {!voucherUnsealed ? (
            <div
              className={styles.sealedVoucherEnvelope}
              onClick={() => setVoucherUnsealed(true)}
              role="button"
              tabIndex={0}
              data-testid="unseal-valentine-voucher-btn"
            >
              <img
                src={FLEURISTE_ASSETS.valentineVoucherCard}
                alt=""
                className={styles.ornateTicketTex}
                aria-hidden="true"
              />
              <div className={styles.sealedRibbonCrossH} aria-hidden="true" />
              <div className={styles.sealedRibbonCrossV} aria-hidden="true" />

              <div className={styles.sealedVoucherCenterKnot}>
                <img
                  src={FLEURISTE_ASSETS.waxSealRose}
                  alt=""
                  className={styles.sealedVoucherSealImg}
                />
                <span className={styles.sealedVoucherMono}>{config.opening.monogram}</span>
              </div>

              <div className={styles.sealedVoucherPromptPill}>
                <CanvasEditableText
                  fieldId="voucher_ribbon_prompt"
                  value={c.voucher_ribbon_prompt ?? ''}
                  fallback={config.finale.voucher.ribbonPrompt}
                  fontFamily={getDisplayFont('voucher_ribbon_prompt')}
                  tag="span"
                  maxLength={48}
                  className={styles.sealedVoucherPromptText}
                  bridge={editorBridge}
                />
              </div>
            </div>
          ) : (
            <OrnateFrenchCard
              variant="ticket"
              className={styles.unsealedVoucherOrnate}
            >
              <CanvasEditableText
                fieldId="voucher_eyebrow"
                value={c.voucher_eyebrow ?? ''}
                fallback={config.finale.voucher.eyebrow}
                fontFamily={getBodyFont('voucher_eyebrow')}
                tag="p"
                maxLength={44}
                className={styles.voucherEyebrow}
                bridge={editorBridge}
              />

              <CanvasEditableText
                fieldId="voucher_title"
                value={c.voucher_title ?? ''}
                fallback={config.finale.voucher.title}
                fontFamily={getDisplayFont('voucher_title')}
                tag="h3"
                maxLength={75}
                className={styles.voucherMainTitle}
                bridge={editorBridge}
              />

              <div className={styles.voucherMetaBand}>
                <CanvasEditableText
                  fieldId="voucher_datetime"
                  value={c.voucher_datetime ?? ''}
                  fallback={config.finale.voucher.dateTime}
                  fontFamily={getDisplayFont('voucher_datetime')}
                  tag="p"
                  maxLength={52}
                  className={styles.voucherDateTime}
                  bridge={editorBridge}
                />
              </div>

              <CanvasEditableText
                fieldId="voucher_location"
                value={c.voucher_location ?? ''}
                fallback={config.finale.voucher.locationNote}
                fontFamily={getBodyFont('voucher_location')}
                tag="p"
                multiline
                maxLength={190}
                className={styles.voucherLocationNote}
                bridge={editorBridge}
              />

              <div className={styles.voucherSignOffRow}>
                <CanvasEditableText
                  fieldId="closing_signature"
                  value={c.closing_signature ?? ''}
                  fallback={config.finale.voucher.closingSignature}
                  fontFamily={getDisplayFont('closing_signature')}
                  tag="p"
                  maxLength={54}
                  className={styles.voucherSignature}
                  bridge={editorBridge}
                />
              </div>
            </OrnateFrenchCard>
          )}
        </div>
      </div>

      <div className={styles.pageBottomActionRow}>
        <button
          type="button"
          className={styles.backToTopBotanicalBtn}
          onClick={onRestartStory}
        >
          Kembali ke Pembuka Atelier
        </button>
      </div>
    </section>
  );
}
