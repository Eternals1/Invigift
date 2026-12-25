'use client';

import React, { useMemo } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type { MidnightLanternConfig } from '@/lib/midnightLanternConfig';
import {
  SubmergedBoat,
  TANGLED_BASE,
  type Scene5Phase,
} from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene05.module.css';

const styles = { ...baseStyles, ...sceneStyles };

/* Strictly POSITIVE delays & bottom below screen so lanterns rise smoothly from below after fireworks */
const CLIMAX_ASCENDING_LANTERNS = [
  { left: '8%', width: '54px', dur: '10.5s', delay: '0s', dx: '22px', rot: '-5deg' },
  { left: '87%', width: '58px', dur: '10.2s', delay: '0.55s', dx: '-22px', rot: '6deg' },
  { left: '18%', width: '38px', dur: '12.2s', delay: '1.15s', dx: '14px', rot: '4deg' },
  { left: '78%', width: '42px', dur: '11.6s', delay: '1.7s', dx: '-16px', rot: '-5deg' },
  { left: '28%', width: '28px', dur: '13.4s', delay: '2.3s', dx: '-10px', rot: '-3deg' },
  { left: '70%', width: '30px', dur: '12.8s', delay: '2.85s', dx: '14px', rot: '5deg' },
];

function buildDigitStrip(fromChar: string, toChar: string, extraFullTurns: number): string[] {
  const fromNum = Number.parseInt(fromChar, 10);
  const toNum = Number.parseInt(toChar, 10);
  if (Number.isNaN(fromNum) || Number.isNaN(toNum)) {
    return [fromChar, toChar];
  }
  const delta = (toNum - fromNum + 10) % 10;
  const totalSteps = extraFullTurns * 10 + (delta === 0 ? 10 : delta);
  const out: string[] = [];
  for (let i = 0; i <= totalSteps; i += 1) {
    out.push(String((fromNum + i) % 10));
  }
  return out;
}

interface Scene05Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  isMobile: boolean;
  sceneVisitKey: number;
  s5Phase: Scene5Phase;
  isS5LockedOrLater: boolean;
  isS5LanternsRising: boolean;
  onReplaySimulation: () => void;
}

export default function Scene05({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  isMobile,
  sceneVisitKey,
  s5Phase,
  isS5LockedOrLater,
  isS5LanternsRising,
  onReplaySimulation,
}: Scene05Props) {
  const digitStrips = useMemo(() => {
    const fromChars = config.transition2027.fromYear.padEnd(4, '6').slice(0, 4).split('');
    const toChars = config.transition2027.toYear.padEnd(4, '7').slice(0, 4).split('');
    const turns = [1, 2, 1, 2];
    const durations = [1180, 1300, 1380, 1460];
    return fromChars.map((fc, idx) => ({
      strip: buildDigitStrip(fc, toChars[idx], turns[idx]),
      durationMs: durations[idx],
    }));
  }, [config.transition2027.fromYear, config.transition2027.toYear]);

  return (
    <section
      key={`s5-${sceneVisitKey}`}
      className={styles.sceneLayer}
      aria-label="Transition to 2027"
      data-phase={s5Phase}
    >
      <div
        className={`${styles.s5CameraStage} ${
          s5Phase === 'rolling'
            ? styles.s5CameraZooming
            : isS5LockedOrLater
              ? styles.s5CameraLocked
              : ''
        }`}
      >
        {/* Realistic Water Lotuses on the River */}
        <div
          className={styles.waterLotusDriftWrap}
          style={{
            left: isMobile ? '12%' : '11%',
            top: '88%',
            width: isMobile ? '50px' : '72px',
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
            left: isMobile ? '87%' : '88%',
            top: '87%',
            width: isMobile ? '48px' : '68px',
          }}
          aria-hidden="true"
        >
          <div
            className={styles.waterLotusBuoyancy}
            style={{ '--lotus-delay': '-2.4s' } as React.CSSProperties}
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

        {/* Step 3 of Climax: Royal Sky Lanterns Rising Smoothly From BELOW After Fireworks Begin */}
        {isS5LanternsRising &&
          CLIMAX_ASCENDING_LANTERNS.map((lt, idx) => (
            <img
              key={idx}
              src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
              alt=""
              aria-hidden="true"
              draggable={false}
              className={styles.s5AscendLantern}
              style={
                {
                  left: lt.left,
                  width: isMobile ? `calc(${lt.width} * 0.72)` : lt.width,
                  '--asc-dur': lt.dur,
                  '--asc-delay': lt.delay,
                  '--asc-dx': lt.dx,
                  '--asc-rot': lt.rot,
                } as React.CSSProperties
              }
            />
          ))}

        {/* Beat 1: Gratitude Message */}
        <div
          className={`${styles.s5CenterMessage} ${
            s5Phase === 'message' ? styles.s5MessageVisible : ''
          }`}
        >
          <CanvasEditableText
            fieldId="transition_message"
            value={c.transition_message ?? ''}
            fallback={config.transition2027.message}
            fontFamily={getAdeloraFont('transition_message')}
            tag="h2"
            maxLength={70}
            className={styles.s5MessageText}
            bridge={editorBridge}
          />
        </div>

        {/* Beat 2 & 3: All-4-Digit Odometer Roll 2026 -> 2027 */}
        <div
          className={`${styles.s5YearStage} ${
            s5Phase === 'year2026' || s5Phase === 'rolling' || isS5LockedOrLater
              ? styles.s5YearVisible
              : ''
          } ${isS5LockedOrLater ? styles.s5YearLocked : ''}`}
          style={{
            filter: s5Phase === 'rolling' ? 'url(#ml-vertical-blur)' : 'none',
          }}
          aria-live="polite"
          data-testid="scene5-year-display"
        >
          {digitStrips.map((reel, idx) => {
            const isAtEnd = s5Phase === 'rolling' || isS5LockedOrLater;
            const targetOffsetPct = isAtEnd
              ? -((reel.strip.length - 1) / reel.strip.length) * 100
              : 0;
            return (
              <div key={idx} className={styles.s5DigitWindow}>
                <div
                  className={styles.s5DigitReel}
                  style={{
                    transform: `translateY(${targetOffsetPct}%)`,
                    transition:
                      s5Phase === 'rolling'
                        ? `transform ${reel.durationMs}ms cubic-bezier(0.24, 0.02, 0.14, 1)`
                        : 'none',
                  }}
                >
                  {reel.strip.map((digit, di) => (
                    <span key={di} className={styles.s5DigitCell}>
                      {digit}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Same Smaller Water-Submerged Couple Boat with Ripples as Page 1 */}
        <SubmergedBoat />
      </div>

      {editorBridge && (
        <div className={styles.s5EditorToolbar}>
          <button
            type="button"
            className={styles.s5EditorAction}
            onClick={onReplaySimulation}
          >
            Putar Simulasi 2026 → 2027
          </button>
        </div>
      )}
    </section>
  );
}
