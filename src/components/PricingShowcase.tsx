'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import type { Template } from '@/data/templates';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import {
  attachSmoothSectionScroll,
  clamp01,
  computeSectionExit,
  speedRamp,
} from '@/lib/scrollMotion';
import styles from './PricingShowcase.module.css';

interface PricingShowcaseProps {
  language: 'id' | 'en';
  templates: Template[];
  onPreviewTemplate: (template: Template, schemeIndex: number) => void;
}

interface BenefitPoint {
  id: string;
  slotClass: string;
  isRight: boolean;
  order: number;
  title: { id: string; en: string };
  detail: { id: string; en: string };
}

interface RisingPlate {
  key: string;
  template: Template;
  schemeIndex: number;
  recipientSample: string;
  label: { id: string; en: string };
  rotDeg: number;
  restY: number;
  zIndex: number;
  revealOrder: number;
}

const BENEFITS: BenefitPoint[] = [
  {
    id: 'full-access',
    slotClass: 'slotLeftTop',
    isRight: false,
    order: 0,
    title: { id: 'Akses Penuh', en: 'Full Access' },
    detail: { id: 'Seluruh animasi & bab cerita', en: 'Every animation & story chapter' },
  },
  {
    id: 'custom-qr',
    slotClass: 'slotRightTop',
    isRight: true,
    order: 1,
    title: { id: 'QR Code Custom', en: 'Custom QR Code' },
    detail: { id: 'Bentuk unik siap cetak tajam', en: 'Custom shapes ready for print' },
  },
  {
    id: 'gallery-upload',
    slotClass: 'slotLeftMid',
    isRight: false,
    order: 2,
    title: { id: 'Unggah Galeri', en: 'Gallery Upload' },
    detail: { id: 'Foto kenangan & musik latar', en: 'Memory photos & background music' },
  },
  {
    id: 'custom-link',
    slotClass: 'slotRightMid',
    isRight: true,
    order: 3,
    title: { id: 'Tautan Kustom', en: 'Custom Link' },
    detail: { id: 'Alamat link sesuai nama pilihan', en: 'Personal URL with your chosen slug' },
  },
  {
    id: 'free-revision',
    slotClass: 'slotLeftLow',
    isRight: false,
    order: 4,
    title: { id: 'Bebas Revisi Kapan Saja', en: 'Edit Anytime' },
    detail: { id: 'Ubah isi tanpa bayar ulang', en: 'Update content at zero extra cost' },
  },
  {
    id: 'all-payments',
    slotClass: 'slotRightLow',
    isRight: true,
    order: 5,
    title: { id: 'Mendukung Seluruh Pembayaran', en: 'All Payments Supported' },
    detail: { id: 'QRIS, Virtual Account, E-Wallet', en: 'QRIS, Virtual Account, E-Wallet' },
  },
];

function CornerArrow({ mirror = false }: { mirror?: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className={`${styles.cornerArrow} ${mirror ? styles.cornerArrowMirror : ''}`}
    >
      <path
        d="M3.2 3.2L10.8 10.8M10.8 10.8V4.6M10.8 10.8H4.6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function PricingShowcase({
  language,
  templates,
  onPreviewTemplate,
}: PricingShowcaseProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLHeadingElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const pileHorizonRef = useRef<HTMLDivElement>(null);
  const benefitRefs = useRef<Array<HTMLDivElement | null>>([]);
  const plateRefs = useRef<Array<HTMLDivElement | null>>([]);

  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const sakura = templates.find((t) => t.id === 'sakura-gift') ?? templates[0];
  const velvet = templates.find((t) => t.id === 'velvet-letter') ?? templates[0];
  const sageLily = templates.find((t) => t.id === 'sage-lily') ?? velvet;
  const goldenOdyssey = templates.find((t) => t.id === 'golden-odyssey') ?? sageLily;
  const midnightLantern = templates.find((t) => t.id === 'midnight-lantern-2627') ?? sageLily;

  const risingPlates: RisingPlate[] = useMemo(
    () => [
      {
        key: 'pile-golden-odyssey',
        template: goldenOdyssey,
        schemeIndex: 0,
        recipientSample: 'Mega & Abay',
        label: { id: 'Golden Odyssey', en: 'Golden Odyssey' },
        rotDeg: -14,
        restY: 46,
        zIndex: 2,
        revealOrder: 3,
      },
      {
        key: 'pile-midnight-lantern',
        template: midnightLantern,
        schemeIndex: 0,
        recipientSample: 'Nadia & Bima',
        label: { id: 'Midnight Lantern', en: 'Midnight Lantern' },
        rotDeg: 15,
        restY: 24,
        zIndex: 1,
        revealOrder: 2,
      },
      {
        key: 'pile-velvet-letter',
        template: velvet,
        schemeIndex: 0,
        recipientSample: 'Nadia',
        label: { id: 'Velvet Letter', en: 'Velvet Letter' },
        rotDeg: -7.5,
        restY: 6,
        zIndex: 3,
        revealOrder: 0,
      },
      {
        key: 'pile-sage-lily-main',
        template: sageLily,
        schemeIndex: 0,
        recipientSample: 'Alya & Reza',
        label: { id: 'Sage Lily', en: 'Sage Lily' },
        rotDeg: 14.5,
        restY: 12,
        zIndex: 5,
        revealOrder: 1,
      },
      {
        key: 'pile-sakura-rose',
        template: sakura,
        schemeIndex: 0,
        recipientSample: 'Rania',
        label: { id: 'Sakura Rose', en: 'Sakura Rose' },
        rotDeg: -11.5,
        restY: 52,
        zIndex: 2,
        revealOrder: 4,
      },
    ],
    [sakura, velvet, sageLily, goldenOdyssey, midnightLantern]
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const setReveal = (el: HTMLElement | null, progress: number, travelY: number) => {
      if (!el) return;
      const eased = speedRamp(progress);
      el.style.opacity = eased.toFixed(3);
      el.style.transform = `translate3d(0, ${((1 - eased) * travelY).toFixed(1)}px, 0)`;
    };

    return attachSmoothSectionScroll(
      section,
      (geo) => {
        const wrap = wrapRef.current;
        if (!wrap) return;

        if (geo.reducedMotion) {
          wrap.style.opacity = '1';
          wrap.style.transform = 'none';
          setReveal(priceRef.current, 1, 0);
          setReveal(subtitleRef.current, 1, 0);
          setReveal(ctaRef.current, 1, 0);
          benefitRefs.current.forEach((el) => setReveal(el, 1, 0));
          plateRefs.current.forEach((el) => {
            if (el) {
              el.style.opacity = '1';
              el.style.setProperty('--rise', '0px');
            }
          });
          return;
        }

        const { rectTop, vh } = geo;

        // Unified height-aware exit fade + gentle upward lift into Cara Memberikan
        const exit = computeSectionExit(geo, {
          startVh: 0.48,
          endVh: 0.05,
          minAlpha: 0.04,
          driftY: 22,
          scaleDelta: 0.014,
        });
        wrap.style.opacity = exit.alpha.toFixed(3);
        wrap.style.transform = `translate3d(0, ${exit.driftY.toFixed(1)}px, 0) scale(${exit.scale.toFixed(4)})`;

        // 1. Centerpiece beats: 38K -> 1 Harga untuk Semua -> Make Your Surprise
        setReveal(priceRef.current, clamp01((0.90 * vh - rectTop) / (0.28 * vh)), 26);
        setReveal(subtitleRef.current, clamp01((0.82 * vh - rectTop) / (0.26 * vh)), 20);
        setReveal(ctaRef.current, clamp01((0.74 * vh - rectTop) / (0.24 * vh)), 16);

        // 2. 6 Flanking small benefits fading in ONE BY ONE (element-aware on stacked tablet/mobile)
        const stackedGrid = geo.vw <= 960;
        for (let i = 0; i < BENEFITS.length; i++) {
          const b = BENEFITS[i];
          const el = benefitRefs.current[b.order];
          if (!el) continue;
          if (stackedGrid) {
            const bTop = el.getBoundingClientRect().top;
            const p = clamp01(((0.92 - (b.order % 2) * 0.05) * vh - bTop) / (0.26 * vh));
            setReveal(el, p, 14);
          } else {
            const startAt = (0.68 - b.order * 0.072) * vh;
            const span = 0.21 * vh;
            const p = clamp01((startAt - rectTop) / span);
            setReveal(el, p, 16);
          }
        }

        // 3. 5 Bottom template cards emerging upward from below ONE BY ONE into stacked collage
        const pileTop = pileHorizonRef.current
          ? pileHorizonRef.current.getBoundingClientRect().top
          : rectTop + geo.height * 0.55;

        for (let i = 0; i < risingPlates.length; i++) {
          const plate = risingPlates[i];
          const el = plateRefs.current[i];
          if (!el) continue;

          let raw: number;
          if (stackedGrid) {
            const startAt = (0.98 - plate.revealOrder * 0.045) * vh;
            raw = clamp01((startAt - pileTop) / (0.30 * vh));
          } else {
            const startAt = (0.56 - plate.revealOrder * 0.068) * vh;
            const span = 0.28 * vh;
            raw = clamp01((startAt - rectTop) / span);
          }
          const eased = speedRamp(raw);
          const risePx = (1 - eased) * (geo.isCompact ? 135 : 215);

          el.style.opacity = clamp01(eased * 1.15).toFixed(3);
          el.style.setProperty('--rise', `${risePx.toFixed(1)}px`);
        }
      },
      9.2
    );
  }, [risingPlates]);

  return (
    <section
      ref={sectionRef}
      id="pricing"
      className={styles.section}
      aria-label={tr('Satu harga 38 ribu untuk semua template', 'Single 38K price for all templates')}
    >
      <div ref={wrapRef} className={styles.container}>
        <div className={styles.constellation}>
          {/* Center Column: Big 38K + 1 Harga untuk Semua + Make Your Surprise CTA */}
          <div className={styles.centerHero}>
            <h2 ref={subtitleRef} className={styles.subtitle}>
              {tr('1 Harga untuk Semua', '1 Price for Everything')}
            </h2>

            <div
              ref={priceRef}
              className={styles.priceGiant}
              aria-label={tr('38 ribu rupiah per template', '38 thousand rupiah per template')}
            >
              38K
            </div>

            <div ref={ctaRef} className={styles.ctaWrap}>
              <Link href="/catalog" className={styles.btnMakeSurprise}>
                Make Your Surprise
              </Link>
            </div>
          </div>

          {/* 6 Concise Benefit Notes flanking left & right (fading in 1-by-1 on scroll) */}
          {BENEFITS.map((b) => (
            <div
              key={b.id}
              ref={(el) => {
                benefitRefs.current[b.order] = el;
              }}
              className={`${styles.benefitNote} ${styles[b.slotClass]} ${
                b.isRight ? styles.benefitNoteRight : ''
              }`}
            >
              <CornerArrow mirror={b.isRight} />
              <p className={styles.benefitTitle}>{b.title[language]}</p>
              <p className={styles.benefitDetail}>{b.detail[language]}</p>
            </div>
          ))}
        </div>

        {/* Bottom Horizon: Template previews emerging upward from below into a stacked collage */}
        <div ref={pileHorizonRef} className={styles.pileHorizon}>
          <div
            className={styles.pileTrack}
            role="list"
            aria-label={tr('Contoh template dalam paket 38K', 'Templates included in 38K flat price')}
          >
            {risingPlates.map((item, idx) => (
              <div
                key={item.key}
                ref={(el) => {
                  plateRefs.current[idx] = el;
                }}
                role="listitem"
                className={styles.pileSlot}
                style={
                  {
                    '--rot': `${item.rotDeg}deg`,
                    '--rest-y': `${item.restY}px`,
                    '--z': item.zIndex,
                    '--rise': '215px',
                  } as React.CSSProperties
                }
              >
                <button
                  type="button"
                  className={styles.pilePlate}
                  onClick={() => onPreviewTemplate(item.template, item.schemeIndex)}
                  aria-label={`${tr('Pratinjau', 'Preview')} ${item.label[language]}`}
                >
                  <div className={styles.pilePreviewInner}>
                    <TemplateQuickPreview
                      template={item.template}
                      language={language}
                      schemeIndex={item.schemeIndex}
                      recipientName={item.recipientSample}
                      compact
                    />
                  </div>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
