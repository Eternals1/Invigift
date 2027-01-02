'use client';

import React from 'react';
import { Gift } from 'lucide-react';
import type { Template } from '@/types';
import styles from './TemplateQuickPreview.module.css';

interface TemplateQuickPreviewProps {
  template: Template;
  language?: string;
  schemeIndex?: number;
  compact?: boolean;
  recipientName?: string;
  introText?: string;
}

const PETAL_SEEDS = [
  { id: 0, left: 6, size: 17, dur: 7.4, delay: -1.2, sway: 16, opacity: 0.76 },
  { id: 1, left: 14, size: 13, dur: 9.1, delay: -5.4, sway: -14, opacity: 0.62 },
  { id: 2, left: 23, size: 19, dur: 8.2, delay: -2.8, sway: 20, opacity: 0.78 },
  { id: 3, left: 32, size: 14, dur: 10.4, delay: -7.1, sway: -18, opacity: 0.58 },
  { id: 4, left: 41, size: 16, dur: 7.9, delay: -0.6, sway: 14, opacity: 0.72 },
  { id: 5, left: 50, size: 20, dur: 8.8, delay: -4.2, sway: -16, opacity: 0.8 },
  { id: 6, left: 59, size: 14, dur: 9.6, delay: -6.3, sway: 18, opacity: 0.64 },
  { id: 7, left: 68, size: 18, dur: 7.6, delay: -3.1, sway: -15, opacity: 0.75 },
  { id: 8, left: 77, size: 15, dur: 8.9, delay: -5.9, sway: 15, opacity: 0.68 },
  { id: 9, left: 85, size: 19, dur: 8.1, delay: -1.9, sway: -20, opacity: 0.76 },
  { id: 10, left: 92, size: 13, dur: 9.8, delay: -7.8, sway: 12, opacity: 0.6 },
  { id: 11, left: 19, size: 15, dur: 10.1, delay: -8.5, sway: 12, opacity: 0.56 },
  { id: 12, left: 64, size: 16, dur: 8.4, delay: -2.2, sway: -12, opacity: 0.7 },
  { id: 13, left: 46, size: 13, dur: 9.3, delay: -6.9, sway: 14, opacity: 0.58 },
];

const SAKURA_PETAL_FILTERS = [
  'none',
  'hue-rotate(255deg) brightness(1.06)',
  'hue-rotate(38deg) saturate(1.15) brightness(1.08)',
];

export default function TemplateQuickPreview({
  template,
  language = 'id',
  schemeIndex = 0,
  compact = false,
  recipientName,
}: TemplateQuickPreviewProps) {
  const safeIndex =
    schemeIndex >= 0 && schemeIndex < template.colorSchemes.length ? schemeIndex : 0;
  const col = template.colorSchemes[safeIndex] || {
    primary: '#E8547A',
    secondary: '#F4A0B5',
    accent: '#FFD6E7',
    background: '#1A0A0F',
    text: '#FFE8F0',
  };

  const stageClass = `${styles.stage} ${compact ? styles.stageCompact : ''}`;

  if (template.id === 'sakura-gift') {
    const petalFilter = SAKURA_PETAL_FILTERS[safeIndex % SAKURA_PETAL_FILTERS.length];
    const displayRecipient =
      recipientName || (language === 'id' ? 'Nama Penerima' : 'Recipient Name');

    return (
      <div
        className={stageClass}
        style={{ background: col.background, color: col.text }}
      >
        <div className={styles.petalLayer} aria-hidden="true">
          {PETAL_SEEDS.map((p) => (
            <div
              key={p.id}
              className={styles.petal}
              style={
                {
                  '--petal-left': `${p.left}%`,
                  '--petal-size': `${compact ? Math.round(p.size * 0.82) : p.size}px`,
                  '--petal-dur': `${p.dur}s`,
                  '--petal-delay': `${p.delay}s`,
                  '--petal-sway': `${p.sway}px`,
                  '--petal-opacity': p.opacity,
                } as React.CSSProperties
              }
            >
              <img
                src="/pink_flower_single.png"
                alt=""
                className={styles.petalImg}
                style={{ filter: petalFilter }}
              />
            </div>
          ))}
        </div>

        <div className={styles.sakuraContent}>
          <div className={styles.sakuraJp} style={{ color: col.secondary }}>
            お誕生日おめでとう
          </div>

          <div className={styles.giftFloatWrap}>
            <div
              className={styles.giftBox}
              style={{
                background: `linear-gradient(135deg, ${col.primary}, ${col.secondary})`,
              }}
            >
              <div
                className={styles.giftLid}
                style={{
                  background: `linear-gradient(135deg, ${col.accent}, ${col.primary})`,
                }}
              />
              <div className={styles.ribbonV} style={{ background: `${col.accent}DD` }} />
              <div className={styles.ribbonH} style={{ background: `${col.accent}DD` }} />

              <svg
                className={styles.giftBow}
                width={compact ? 42 : 52}
                height={compact ? 24 : 30}
                viewBox="0 0 56 32"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M28 20 C20 6, 4 6, 6 18 C8 27, 21 25, 28 20 Z"
                  fill={col.accent}
                  stroke={col.primary}
                  strokeWidth="1.5"
                />
                <path
                  d="M28 20 C36 6, 52 6, 50 18 C48 27, 35 25, 28 20 Z"
                  fill={col.accent}
                  stroke={col.primary}
                  strokeWidth="1.5"
                />
                <circle cx="28" cy="20" r="5" fill={col.primary} stroke={col.accent} strokeWidth="2" />
              </svg>

              <svg
                className={`${styles.glint} ${styles.glintA}`}
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" fill={col.accent} />
              </svg>
              <svg
                className={`${styles.glint} ${styles.glintB}`}
                width="11"
                height="11"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" fill={col.secondary} />
              </svg>
              <svg
                className={`${styles.glint} ${styles.glintC}`}
                width="12"
                height="12"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" fill={col.accent} />
              </svg>
            </div>
          </div>

          <p className={styles.sakuraTitle} style={{ color: col.primary }}>
            Happy Birthday
          </p>
          <p className={styles.sakuraRecipient} style={{ color: col.text }}>
            {displayRecipient}
          </p>

          {!compact && (
            <p className={styles.sakuraNote} style={{ color: col.secondary }}>
              {language === 'id' ? 'Hadiah spesial untukmu' : 'This is a present for you'}
            </p>
          )}

          <div
            className={styles.sakuraBtn}
            style={{
              background: `linear-gradient(135deg, ${col.primary}, ${col.secondary})`,
            }}
          >
            <Gift size={compact ? 12 : 14} strokeWidth={2} />
            <span>{language === 'id' ? 'Buka Hadiahmu' : 'Open Your Gift'}</span>
          </div>
        </div>
      </div>
    );
  }

  if (template.id === 'velvet-letter') {
    const roseImgs = [
      '/images/velvet-letter/petal-1.png',
      '/images/velvet-letter/petal-3.png',
      '/images/velvet-letter/petal-4.png',
    ];
    const shownPetals = compact ? PETAL_SEEDS.slice(0, 6) : PETAL_SEEDS.slice(0, 10);
    const sampleRecipient = recipientName || 'Nadia';

    return (
      <div
        className={`${stageClass} ${styles.velvetStageBg}`}
      >
        <div className={styles.velvetSunlight} aria-hidden="true" />
        <div className={styles.petalLayer} aria-hidden="true">
          {shownPetals.map((seed, idx) => (
            <div
              key={seed.id}
              className={styles.petal}
              style={
                {
                  '--petal-left': `${seed.left}%`,
                  '--petal-size': `${compact ? Math.round(seed.size * 0.8) : seed.size}px`,
                  '--petal-dur': `${seed.dur + 2}s`,
                  '--petal-delay': `${seed.delay}s`,
                  '--petal-sway': `${seed.sway}px`,
                  '--petal-opacity': seed.opacity,
                } as React.CSSProperties
              }
            >
              <img
                src={roseImgs[idx % roseImgs.length]}
                alt=""
                className={styles.petalImg}
              />
            </div>
          ))}
        </div>

        <div className={styles.velvetCardCol}>
          <p className={styles.velvetKicker}>Velvet Letter</p>
          <p className={styles.velvetName}>
            {language === 'id' ? `Untuk ${sampleRecipient}` : `For ${sampleRecipient}`}
          </p>

          <div className={styles.velvetEnvBox}>
            <img
              src="/images/velvet-letter/envelope-back.png"
              alt=""
              className={styles.velvetEnvImg}
            />
            <img
              src="/images/velvet-letter/envelope-front.png"
              alt=""
              className={styles.velvetEnvImg}
            />
            <img
              src="/images/velvet-letter/envelope-flap.png"
              alt=""
              className={styles.velvetEnvFlapImg}
            />
            <img
              src="/images/velvet-letter/ribbon-band.png"
              alt=""
              className={styles.velvetRibbonBand}
            />
            <img
              src="/images/velvet-letter/ribbon-bow.png"
              alt=""
              className={styles.velvetRibbonBow}
            />
            <img
              src="/images/velvet-letter/wax-seal.png"
              alt=""
              className={styles.velvetWaxBadge}
            />
          </div>

          <span className={styles.velvetCtaPill}>
            {language === 'id' ? 'Ketuk Segel Lilin' : 'Tap Wax Seal'}
          </span>
        </div>
      </div>
    );
  }

  if (template.id === 'sage-lily') {
    const lilyPetals = [
      '/images/sage-lily/petal-white-1.png',
      '/images/sage-lily/petal-pink-1.png',
      '/images/sage-lily/petal-white-2.png',
    ];
    const shownPetals = compact ? PETAL_SEEDS.slice(0, 5) : PETAL_SEEDS.slice(0, 9);
    const coupleLabel = recipientName && recipientName.includes('&') ? recipientName : 'Alya & Reza';

    return (
      <div className={`${stageClass} ${styles.sageStageBg}`}>
        <div className={styles.sageVeil} aria-hidden="true" />

        {/* Hanging Top Corner White Lilies */}
        <img
          src="/images/sage-lily/white-lily-1.png"
          alt=""
          aria-hidden="true"
          className={styles.sageTopLilyLeft}
        />
        <img
          src="/images/sage-lily/white-lily-1.png"
          alt=""
          aria-hidden="true"
          className={styles.sageTopLilyRight}
        />

        {/* Lower Side Eucalyptus Sprigs */}
        <img
          src="/images/sage-lily/eucalyptus-2.png"
          alt=""
          aria-hidden="true"
          className={styles.sageSideLeafLeft}
        />
        <img
          src="/images/sage-lily/eucalyptus-1.png"
          alt=""
          aria-hidden="true"
          className={styles.sageSideLeafRight}
        />

        {/* Bottom Lily & Hydrangea Garland (height-bounded so it never covers the center hero) */}
        <img
          src="/images/sage-lily/rangkaian-atas.png"
          alt=""
          aria-hidden="true"
          className={styles.sageBottomBorder}
        />

        <div className={styles.petalLayer} aria-hidden="true">
          {shownPetals.map((seed, idx) => (
            <div
              key={seed.id}
              className={styles.petal}
              style={
                {
                  '--petal-left': `${seed.left}%`,
                  '--petal-size': `${compact ? Math.round(seed.size * 0.72) : seed.size}px`,
                  '--petal-dur': `${seed.dur + 2.5}s`,
                  '--petal-delay': `${seed.delay}s`,
                  '--petal-sway': `${seed.sway}px`,
                  '--petal-opacity': seed.opacity,
                } as React.CSSProperties
              }
            >
              <img
                src={lilyPetals[idx % lilyPetals.length]}
                alt=""
                className={styles.petalImg}
              />
            </div>
          ))}
        </div>

        <div className={styles.sageCenterCol}>
          <p className={styles.sageKicker}>The Wedding Of</p>
          <p className={styles.sageCoupleName}>{coupleLabel}</p>
          {!compact && <p className={styles.sageDateLine}>08.08.2026</p>}

          <div className={styles.sageArchRow}>
            <img
              src="/images/sage-lily/doves-1.png"
              alt=""
              aria-hidden="true"
              className={styles.sageDoveLeft}
            />
            <img
              src="/images/sage-lily/doves-2.png"
              alt=""
              aria-hidden="true"
              className={styles.sageDoveRight}
            />

            <div className={styles.sageArchPreview}>
              <div className={styles.sageArchInnerSlot}>
                <img
                  src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=500&q=75"
                  alt=""
                  className={styles.sageArchSamplePhoto}
                />
              </div>
              <img
                src="/images/sage-lily/arch-frame.png"
                alt=""
                className={styles.sageArchImg}
              />
              <img
                src="/images/sage-lily/lily-cluster.png"
                alt=""
                className={styles.sageArchBloomTR}
              />
              <img
                src="/images/sage-lily/white-lily-1.png"
                alt=""
                className={styles.sageArchBloomBL}
              />
            </div>
          </div>

          <div className={styles.sageGuestPlaque}>
            <img
              src="/images/sage-lily/guest-cream-card.png"
              alt=""
              aria-hidden="true"
              className={styles.sageGuestPlaqueBg}
            />
            <span className={styles.sageGuestSmall}>Untuk</span>
            <span className={styles.sageGuestName}>Tamu &amp; Rekan</span>
          </div>
        </div>
      </div>
    );
  }

  if (template.id === 'midnight-lantern-2627') {
    const sampleRecipient = recipientName || 'Adelsa';
    const tangledBase = '/templates/midnight-lantern-2627/assets/tangled';
    const assetBase = '/templates/midnight-lantern-2627/assets';

    return (
      <div className={`${stageClass} ${styles.midnightStageBg}`}>
        <img
          src={`${tangledBase}/river-kingdom-panorama.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightPanoramaImg}
        />
        <img
          src={`${assetBase}/firework-burst-png.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightFwRight}
        />
        <img
          src={`${tangledBase}/willow-bough-corner.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightTreeLeft}
        />
        <img
          src={`${tangledBase}/willow-bough-corner.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightTreeRight}
        />
        <img
          src={`${tangledBase}/royal-sky-lantern.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightLanternLeft}
        />
        <img
          src={`${tangledBase}/royal-sky-lantern.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightLanternRight}
        />
        <div className={styles.midnightTextBlock}>
          <p className={styles.midnightEyebrow}>chapter 2026 • For {sampleRecipient}</p>
          <p className={styles.midnightHeadline}>Before the Clock Strikes Twelve</p>
          {!compact && <p className={styles.midnightFrom}>From Aska</p>}
          <div className={styles.midnightCtaChip}>
            <img
              src={`${tangledBase}/golden-lantern-cta.svg`}
              alt=""
              aria-hidden="true"
              className={styles.midnightCtaBg}
            />
            <span className={styles.midnightCtaLabel}>Open Our Story</span>
          </div>
        </div>
        <img
          src={`${tangledBase}/realistic-water-lotus.svg`}
          alt=""
          aria-hidden="true"
          className={styles.midnightLotusLeft}
        />
        <img
          src={`${tangledBase}/realistic-water-lotus.svg`}
          alt=""
          aria-hidden="true"
          className={styles.midnightLotusRight}
        />
        <img
          src={`${tangledBase}/couple-wooden-boat.webp`}
          alt=""
          aria-hidden="true"
          className={styles.midnightBoatCouple}
        />
      </div>
    );
  }

  if (template.id === 'golden-odyssey') {
    const coupleSample = recipientName || 'Mega & Abay';
    const figmaBase = '/images/golden-odyssey/figma';
    const goAssets = '/templates/golden-odyssey/assets';

    const coupleParts = coupleSample
      .split(/&|and|dan/i)
      .map((part) => part.trim())
      .filter(Boolean);
    const firstInitial = (coupleParts[0]?.[0] || 'M').toUpperCase();
    const secondInitial = (coupleParts[1]?.[0] || 'A').toUpperCase();

    return (
      <div className={`${stageClass} ${styles.odysseyStageBg}`}>
        <img
          src={`${goAssets}/olympus-sunlit-panorama.webp`}
          alt=""
          aria-hidden="true"
          className={styles.odysseyPanoramaImg}
        />
        <div className={styles.odysseySunGlow} aria-hidden="true" />

        <div className={styles.odysseyStarsLayer} aria-hidden="true">
          <span className={`${styles.odysseyStar} ${styles.odysseyStar1}`} />
          <span className={`${styles.odysseyStar} ${styles.odysseyStar2}`} />
          <span className={`${styles.odysseyStar} ${styles.odysseyStar3}`} />
          <span className={`${styles.odysseyStar} ${styles.odysseyStar4}`} />
        </div>

        <img
          src={`${figmaBase}/844016c1080a958d.webp`}
          alt=""
          aria-hidden="true"
          className={`${styles.odysseyPillar} ${styles.odysseyPillarLeft}`}
        />
        <img
          src={`${figmaBase}/844016c1080a958d.webp`}
          alt=""
          aria-hidden="true"
          className={`${styles.odysseyPillar} ${styles.odysseyPillarRight}`}
        />

        <img
          src={`${figmaBase}/5c1af05d1d35313c.webp`}
          alt=""
          aria-hidden="true"
          className={`${styles.odysseyBlossom} ${styles.odysseyBlossomLeft}`}
        />
        <img
          src={`${figmaBase}/5c1af05d1d35313c.webp`}
          alt=""
          aria-hidden="true"
          className={`${styles.odysseyBlossom} ${styles.odysseyBlossomRight}`}
        />

        <div className={styles.odysseyCenterStack}>
          <p className={styles.odysseyEyebrow}>
            {language === 'id' ? 'PERNIKAHAN' : 'THE WEDDING OF'}
          </p>
          <p className={styles.odysseyCoupleTitle}>{coupleSample}</p>
          {!compact && <p className={styles.odysseyDateLine}>22 • 05 • 2027</p>}

          <div className={styles.odysseyMedallionWrap} aria-hidden="true">
            <span className={styles.odysseyMedallionHalo} />
            <img
              src={`${figmaBase}/clean_baroque_seal.webp`}
              alt=""
              className={styles.odysseyMedallionSvg}
            />
            <span className={styles.odysseyMonogramPair}>
              <span className={styles.odysseyMonogramLead}>{firstInitial}</span>
              <span className={styles.odysseyMonogramTrail}>{secondInitial}</span>
            </span>
          </div>
        </div>

        <div className={styles.odysseyWaterShimmer} aria-hidden="true" />

        <div className={styles.odysseyBarqueTrack} aria-hidden="true">
          <img
            src={`${figmaBase}/clean_royal_barque.webp`}
            alt=""
            className={styles.odysseyBarqueImg}
          />
          <img
            src={`${figmaBase}/clean_royal_barque.webp`}
            alt=""
            className={styles.odysseyBarqueReflect}
          />
        </div>
      </div>
    );
  }

  if (template.id === 'la-petite-fleuriste') {
    const sampleRecipient = recipientName || 'Clarissa';
    const lpfAssets = '/templates/la-petite-fleuriste/assets';

    return (
      <div className={`${stageClass} ${styles.fleuristeStageBg}`}>
        <img
          src={`${lpfAssets}/atelier-morning-bg.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristeBgImg}
        />
        <div className={styles.fleuristeSunHalo} aria-hidden="true" />

        <img
          src={`${lpfAssets}/scalloped-crest-banner.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristeTopCrest}
        />

        <img
          src={`${lpfAssets}/stem-1-peony.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristePeonyLeft}
        />
        <img
          src={`${lpfAssets}/stem-4-juliet-rose.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristeRoseRight}
        />

        <div className={styles.fleuristePlaqueCard}>
          <p className={styles.fleuristeKicker}>LA PETITE FLEURISTE</p>
          <p className={styles.fleuristePour}>
            {language === 'id' ? 'Khusus Untuk' : 'Prepared For'} {sampleRecipient}
          </p>
          {!compact && (
            <p className={styles.fleuristeTagline}>
              {language === 'id'
                ? '5 Tangkai Cerita & Buket Pita Satin'
                : '5 Botanical Stems & Satin Bouquet'}
            </p>
          )}
          <div className={styles.fleuristeCtaPill}>
            <img
              src={`${lpfAssets}/wax-seal-rose.webp`}
              alt=""
              aria-hidden="true"
              className={styles.fleuristeCtaSeal}
            />
            <span className={styles.fleuristeCtaText}>
              {language === 'id' ? 'Masuk ke Atelier' : 'Enter Atelier'}
            </span>
          </div>
        </div>

        <img
          src={`${lpfAssets}/blush-envelope-front.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristeBasinBottom}
        />
        <img
          src={`${lpfAssets}/bouquet-satin-bow.webp`}
          alt=""
          aria-hidden="true"
          className={styles.fleuristePreviewBow}
        />
      </div>
    );
  }

  return (
    <div
      className={stageClass}
      style={{ background: col.background, color: col.text }}
    >
      <p style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', color: col.text }}>
        {template.name[language === 'id' ? 'id' : 'en']}
      </p>
    </div>
  );
}
