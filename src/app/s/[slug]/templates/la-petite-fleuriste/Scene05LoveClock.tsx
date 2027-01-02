'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { LaPetiteFleuristeConfig } from '@/lib/laPetiteFleuristeConfig';
import {
  FLEURISTE_ASSETS,
  OrnateFrenchCard,
  ScallopedPageButton,
  type StemId,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene05LoveClockProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  collectedStems: StemId[];
  onCollectStem: (id: StemId) => void;
  onNextPage: () => void;
}

interface ElapsedBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  formattedOrigin: string;
}

function parseAnniversary(rawDate: string): ElapsedBreakdown {
  const safeStr = /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())
    ? `${rawDate.trim()}T00:00:00`
    : '2024-02-14T00:00:00';
  const parsed = new Date(safeStr);
  const startMs = Number.isNaN(parsed.getTime())
    ? new Date('2024-02-14T00:00:00').getTime()
    : parsed.getTime();
  const diffSec = Math.max(0, Math.floor(Math.abs(Date.now() - startMs) / 1000));

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  const monthsId = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const validDate = Number.isNaN(parsed.getTime()) ? new Date('2024-02-14T00:00:00') : parsed;
  const formattedOrigin = `${validDate.getDate()} ${
    monthsId[validDate.getMonth()] ?? 'Februari'
  } ${validDate.getFullYear()}`;

  return { days, hours, minutes, seconds, formattedOrigin };
}

export default function Scene05LoveClock({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  collectedStems,
  onCollectStem,
  onNextPage,
}: Scene05LoveClockProps) {
  const [elapsed, setElapsed] = useState<ElapsedBreakdown>(() =>
    parseAnniversary(config.loveClock.anniversaryDate)
  );
  const [dialSpinNonce, setDialSpinNonce] = useState(0);

  useEffect(() => {
    setElapsed(parseAnniversary(config.loveClock.anniversaryDate));
    const timer = window.setInterval(() => {
      setElapsed(parseAnniversary(config.loveClock.anniversaryDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.loveClock.anniversaryDate]);

  const pad2 = (n: number) => String(n).padStart(2, '0');
  const stem4Collected = collectedStems.includes(4);

  const handleTurnClockDial = () => {
    setDialSpinNonce((n) => n + 1);
    onCollectStem(4);
    onCollectStem(5);
  };

  const formattedDays = useMemo(
    () => elapsed.days.toLocaleString('id-ID'),
    [elapsed.days]
  );

  return (
    <section className={styles.pageViewport} data-testid="scene-05-loveclock">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrowLight}>{config.loveClock.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="clock_section_title"
          value={c.clock_section_title ?? ''}
          fallback={config.loveClock.sectionTitle}
          fontFamily={getDisplayFont('clock_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeadingLight}
          bridge={editorBridge}
        />
      </div>

      <div className={styles.clockPageSplit}>
        {/* LEFT / TOP: Ornate Brass Botanical Perpetual Love Clock */}
        <div className={styles.brassClockStage}>
          <div
            key={`clock-${dialSpinNonce}`}
            className={`${styles.brassClockInteractive} ${
              dialSpinNonce > 0 ? styles.brassClockPulse : ''
            }`}
            onClick={handleTurnClockDial}
            role="button"
            tabIndex={0}
            aria-label="Sentuh jam kuningan tanggal jadian untuk memetik mawar Juliet"
            data-testid="brass-love-clock-trigger"
          >
            <img
              src={FLEURISTE_ASSETS.brassLoveClock}
              alt="Jam Kuningan Tanggal Jadian"
              className={styles.brassClockFrameImg}
            />

            <div className={styles.brassClockDialFace}>
              <CanvasEditableText
                fieldId="counter_heading"
                value={c.counter_heading ?? ''}
                fallback={config.loveClock.counterHeading}
                fontFamily={getBodyFont('counter_heading')}
                tag="p"
                maxLength={68}
                className={styles.clockDialKicker}
                bridge={editorBridge}
              />

              <div className={styles.clockHeroDaysBlock}>
                <span className={styles.clockHeroDaysNum}>{formattedDays}</span>
                <span className={styles.clockHeroDaysUnit}>Hari Musim Cinta</span>
              </div>

              <div className={styles.clockSubUnitsRow}>
                <div className={styles.clockSubUnitCell}>
                  <span className={styles.clockSubUnitNum}>{pad2(elapsed.hours)}</span>
                  <span className={styles.clockSubUnitLbl}>Jam</span>
                </div>
                <span className={styles.clockSubSep}>:</span>
                <div className={styles.clockSubUnitCell}>
                  <span className={styles.clockSubUnitNum}>{pad2(elapsed.minutes)}</span>
                  <span className={styles.clockSubUnitLbl}>Menit</span>
                </div>
                <span className={styles.clockSubSep}>:</span>
                <div className={styles.clockSubUnitCell}>
                  <span className={styles.clockSubUnitNum}>{pad2(elapsed.seconds)}</span>
                  <span className={styles.clockSubUnitLbl}>Detik</span>
                </div>
              </div>

              <div
                className={styles.clockOriginDateBadge}
                onClick={(e) => {
                  if (editorBridge) {
                    e.stopPropagation();
                    editorBridge.onSelectField('anniversary_date');
                  }
                }}
              >
                <span>Sejak {elapsed.formattedOrigin}</span>
              </div>
            </div>
          </div>

          <p className={styles.interactionCaptionLight}>
            {stem4Collected
              ? 'Tangkai IV (Juliet Rose) & V (Sweet Pea) telah siap di meja rangkai'
              : 'Sentuh jam kuningan untuk memetik Mawar Juliet & Tangkai Kelima'}
          </p>
        </div>

        {/* RIGHT / BOTTOM: Ornate Arched French Love Letter Card */}
        <OrnateFrenchCard variant="arched" className={styles.clockLetterOrnateCard}>
          <CanvasEditableText
            fieldId="letter_greeting"
            value={c.letter_greeting ?? ''}
            fallback={config.loveClock.letterGreeting}
            fontFamily={getDisplayFont('letter_greeting')}
            tag="h3"
            maxLength={72}
            className={styles.loveLetterGreeting}
            bridge={editorBridge}
          />

          <div className={styles.botanicalRule} aria-hidden="true">
            <span className={styles.botanicalRuleLine} />
            <span className={styles.botanicalRuleDiamond} />
            <span className={styles.botanicalRuleLine} />
          </div>

          <CanvasEditableText
            fieldId="letter_body"
            value={c.letter_body ?? ''}
            fallback={config.loveClock.letterBody}
            fontFamily={getBodyFont('letter_body')}
            tag="p"
            multiline
            maxLength={520}
            className={styles.loveLetterBody}
            bridge={editorBridge}
          />
        </OrnateFrenchCard>
      </div>

      <div className={styles.pageBottomActionRow}>
        <ScallopedPageButton
          label="Rangkai Buket Valentine"
          onClick={() => {
            onCollectStem(4);
            onCollectStem(5);
            onNextPage();
          }}
          light
          testId="next-to-bouquet-btn"
        />
      </div>
    </section>
  );
}
