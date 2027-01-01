'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
} from 'lucide-react';
import styles from './page.module.css';
import { useAuth } from '@/contexts/AuthContext';
import { FLAT_TEMPLATE_PRICE, templates } from '@/data/templates';
import type { Template } from '@/data/templates';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import TemplatePreviewModal from '@/components/TemplatePreviewModal';
import WorkflowScrollDeck from '@/components/WorkflowScrollDeck';
import PricingShowcase from '@/components/PricingShowcase';
import DeliveryMethods from '@/components/DeliveryMethods';
import WhenToShare from '@/components/WhenToShare';
import { attachSmoothSectionScroll, clamp01, speedRamp } from '@/lib/scrollMotion';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

interface DeckEntry {
  key: string;
  template: Template;
  schemeIndex: number;
  editionLabel: { id: string; en: string };
  recipientSample: string;
  rotDeg: number;
  offsetY: number;
  callout?: { text: { id: string; en: string }; tone: 'ink' | 'pine'; side: 'left' | 'right' };
}

const CURSOR_TOUR_ORDER = [1, 3, 4, 2, 0, 5];

export default function Home() {
  const router = useRouter();
  const { user, language } = useAuth();
  const heroBandRef = useRef<HTMLElement>(null);
  const heroCenterRef = useRef<HTMLDivElement>(null);
  const heroCursorExitRef = useRef<HTMLDivElement>(null);
  const faqSectionRef = useRef<HTMLElement>(null);
  const faqTitleRef = useRef<HTMLHeadingElement>(null);
  const faqRowRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [quickPreview, setQuickPreview] = useState<{
    template: Template;
    schemeIndex: number;
  } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isDeckHovered, setIsDeckHovered] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const sakura = templates.find((t) => t.id === 'sakura-gift') ?? templates[0];
  const velvet = templates.find((t) => t.id === 'velvet-letter') ?? templates[0];
  const sageLily = templates.find((t) => t.id === 'sage-lily') ?? velvet;
  const goldenOdyssey = templates.find((t) => t.id === 'golden-odyssey') ?? sageLily;
  const midnightLantern = templates.find((t) => t.id === 'midnight-lantern-2627') ?? sageLily;

  const deckEntries: DeckEntry[] = useMemo(
    () => [
      {
        key: 'sakura-rose',
        template: sakura,
        schemeIndex: 0,
        editionLabel: { id: 'Sakura Rose', en: 'Sakura Rose' },
        recipientSample: 'Nadia',
        rotDeg: -8.5,
        offsetY: 20,
      },
      {
        key: 'velvet-keepsake',
        template: velvet,
        schemeIndex: 0,
        editionLabel: { id: 'Velvet Letter', en: 'Velvet Letter' },
        recipientSample: 'Alya',
        rotDeg: -4.8,
        offsetY: 7,
        callout: {
          text: { id: '@ulangtahun', en: '@birthday' },
          tone: 'ink',
          side: 'left',
        },
      },
      {
        key: 'sage-lily-wedding',
        template: sageLily,
        schemeIndex: 0,
        editionLabel: { id: 'Sage Lily Wedding', en: 'Sage Lily Wedding' },
        recipientSample: 'Alya & Reza',
        rotDeg: -1.6,
        offsetY: -2,
      },
      {
        key: 'velvet-letter-main',
        template: velvet,
        schemeIndex: 0,
        editionLabel: { id: 'Velvet Romance', en: 'Velvet Romance' },
        recipientSample: 'Dimas',
        rotDeg: 1.8,
        offsetY: -3,
      },
      {
        key: 'golden-odyssey-wedding',
        template: goldenOdyssey,
        schemeIndex: 0,
        editionLabel: { id: 'Golden Odyssey', en: 'Golden Odyssey' },
        recipientSample: 'Mega & Abay',
        rotDeg: 4.8,
        offsetY: 7,
      },
      {
        key: 'midnight-lantern-newyear',
        template: midnightLantern,
        schemeIndex: 0,
        editionLabel: { id: 'Midnight Lantern', en: 'Midnight Lantern' },
        recipientSample: 'Nadia & Bima',
        rotDeg: 8.4,
        offsetY: 20,
        callout: {
          text: { id: '@tahunbaru', en: '@newyear' },
          tone: 'pine',
          side: 'right',
        },
      },
    ],
    [sakura, velvet, sageLily, goldenOdyssey, midnightLantern]
  );

  useEffect(() => {
    if (isDeckHovered) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setTourStep((prev) => (prev + 1) % CURSOR_TOUR_ORDER.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isDeckHovered]);

  // Smooth frame-rate-independent Hero fade-out & cursor downward exit on scroll
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let targetY = window.scrollY;
    let currentY = targetY;
    let rafId = 0;
    let running = false;
    let lastTime = 0;

    const applyHeroScroll = (sy: number) => {
      const centerEl = heroCenterRef.current;
      const cursorExitEl = heroCursorExitRef.current;
      if (!centerEl) return;

      if (reducedMotion.matches) {
        centerEl.style.opacity = '1';
        centerEl.style.transform = 'none';
        if (cursorExitEl) {
          cursorExitEl.style.transform = 'none';
          cursorExitEl.style.opacity = '1';
        }
        return;
      }

      const vh = Math.max(600, window.innerHeight);
      const leaveRaw = clamp01(sy / (vh * 0.62));
      const eased = speedRamp(leaveRaw);

      const heroAlpha = Math.max(0.02, 1 - eased * 0.96);
      centerEl.style.opacity = heroAlpha.toFixed(3);
      centerEl.style.transform = `translate3d(0, ${(-24 * eased).toFixed(1)}px, 0) scale(${(
        1 -
        0.02 * eased
      ).toFixed(4)})`;

      if (cursorExitEl) {
        const cursorDrop = speedRamp(clamp01(sy / (vh * 0.42)));
        cursorExitEl.style.transform = `translate3d(0, ${(260 * cursorDrop).toFixed(1)}px, 0)`;
        cursorExitEl.style.opacity = Math.max(0, 1 - cursorDrop * 1.15).toFixed(3);
      }
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.25 || reducedMotion.matches) {
        currentY = targetY;
        applyHeroScroll(currentY);
        running = false;
        lastTime = 0;
        return;
      }
      const alpha = 1 - Math.exp(-9.5 * dt);
      currentY += diff * alpha;
      applyHeroScroll(currentY);
      rafId = window.requestAnimationFrame(tick);
    };

    const onScroll = () => {
      targetY = window.scrollY;
      if (reducedMotion.matches) {
        currentY = targetY;
        applyHeroScroll(currentY);
        return;
      }
      if (!running) {
        running = true;
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    applyHeroScroll(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Smooth speed-ramped fade-in & reverse fade-out for FAQ section and rows
  useEffect(() => {
    const section = faqSectionRef.current;
    if (!section) return;

    return attachSmoothSectionScroll(
      section,
      (geo) => {
        const titleEl = faqTitleRef.current;
        if (!titleEl) return;

        if (geo.reducedMotion) {
          titleEl.style.opacity = '1';
          titleEl.style.transform = 'none';
          faqRowRefs.current.forEach((row) => {
            if (row) {
              row.style.opacity = '1';
              row.style.transform = 'none';
            }
          });
          return;
        }

        const { rectTop, vh, scrollY, maxScroll } = geo;
        // Ensure FAQ reaches 100% crisp clarity cleanly when near the page bottom
        const bottomBoost =
          maxScroll > 0 ? clamp01((scrollY - (maxScroll - 140)) / 140) : 1;

        const titleRaw = Math.max(
          bottomBoost,
          clamp01((0.94 * vh - rectTop) / (0.36 * vh))
        );
        const titleP = speedRamp(titleRaw);
        titleEl.style.opacity = titleP.toFixed(3);
        titleEl.style.transform = `translate3d(0, ${((1 - titleP) * 26).toFixed(1)}px, 0)`;

        for (let i = 0; i < faqRowRefs.current.length; i++) {
          const row = faqRowRefs.current[i];
          if (!row) continue;
          const startAt = (0.88 - i * 0.055) * vh;
          const raw = Math.max(
            bottomBoost,
            clamp01((startAt - rectTop) / (0.34 * vh))
          );
          const p = speedRamp(raw);
          row.style.opacity = p.toFixed(3);
          row.style.transform = `translate3d(0, ${((1 - p) * 22).toFixed(1)}px, 0)`;
        }
      },
      9.2
    );
  }, []);

  const activeDemoIdx = isDeckHovered ? -1 : CURSOR_TOUR_ORDER[tourStep];
  // Percentage X/Y coordinates of the drifting cursor across the 6 fanned cards
  const cursorLeftPct = 11 + (CURSOR_TOUR_ORDER[tourStep] / (deckEntries.length - 1)) * 76;
  const cursorTopPct =
    66 + Math.abs(CURSOR_TOUR_ORDER[tourStep] - 2.5) * 3.8;

  const handleUseTemplate = (templateId: string) => {
    if (!user) {
      router.push(`/auth/login?next=${encodeURIComponent(`/customize/${templateId}`)}`);
      return;
    }
    router.push(`/customize/${templateId}`);
  };

  const faqItems = [
    {
      q: tr('Apakah semua template memiliki harga yang sama?', 'Do all templates share the same flat price?'),
      a: tr(
        `Ya. Seluruh template di Invigift memiliki satu harga transparan ${formatRp(FLAT_TEMPLATE_PRICE)} per template untuk sekali bayar, sudah mencakup seluruh fitur animasi, musik latar, tautan kustom, dan kartu QR Code cetak.`,
        `Yes. Every template on Invigift shares one transparent ${formatRp(FLAT_TEMPLATE_PRICE)} one-time price with all interactive animations, background music, custom link, and printable QR card included.`
      ),
    },
    {
      q: tr('Berapa lama tautan hadiah digital saya tetap aktif?', 'How long does my digital gift link stay active?'),
      a: tr(
        'Anda cukup membayar sekali per template yang dipublikasikan tanpa biaya langganan bulanan. Halaman kado dan QR Code tetap aktif di cloud selama tidak dihapus dari dasbor Anda.',
        'You pay once per published template with zero monthly subscriptions. Your gift page and QR code remain live in the cloud unless you delete them from your dashboard.'
      ),
    },
    {
      q: tr('Apakah saya bisa mengubah foto, pesan, atau lagu setelah pembayaran?', 'Can I edit photos, messages, or audio after paying?'),
      a: tr(
        'Bisa. Buka menu Dasbor Saya lalu klik tombol Edit pada situs yang sudah aktif. Perubahan teks, foto, maupun lagu langsung tersimpan ke tautan yang sama tanpa biaya tambahan.',
        'Yes. Open My Dashboard and select Edit on any published site. Updates to text, photos, or music apply immediately to the same link and QR code at no extra charge.'
      ),
    },
    {
      q: tr('Bagaimana metode pembayaran & apa yang terjadi jika aktivasi terkendala?', 'What payment methods are accepted and what if activation fails?'),
      a: tr(
        `Pembayaran diproses otomatis 24 jam dalam mata uang Rupiah (${formatRp(FLAT_TEMPLATE_PRICE)}) melalui QRIS, Virtual Account bank nasional, serta Dompet Digital (GoPay, OVO, DANA, ShopeePay). Halaman hadiah langsung aktif detik itu juga setelah lunas, serta dilindungi jaminan bantuan teknis & Kebijakan Pengembalian Dana (Refund 100%) apabila terjadi kegagalan aktivasi sistem.`,
        `Payments are processed 24/7 in Indonesian Rupiah (${formatRp(FLAT_TEMPLATE_PRICE)}) via QRIS, Bank Virtual Accounts, and Digital Wallets (GoPay, OVO, DANA, ShopeePay). Your gift page activates immediately upon confirmation and is covered by our technical assistance and 100% Refund Policy in case of system activation failure.`
      ),
    },
    {
      q: tr('Bagaimana cara mencetak kartu QR Code untuk diselipkan di kado fisik?', 'How do I print the QR code card to slip into a physical gift?'),
      a: tr(
        'Setelah pembayaran terkonfirmasi, halaman sukses dan Dasbor menyediakan tombol Unduh QR Code beresolusi 600x600 PNG lengkap dengan bentuk pilihan Anda (bulat, hati, bintang, berlian, atau kotak) yang tajam untuk dicetak.',
        'Once payment is confirmed, both the success screen and your Dashboard let you download a sharp 600x600 PNG QR code in your chosen silhouette (rounded, heart, star, diamond, or square) ready for print.'
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <section ref={heroBandRef} className={styles.heroBand}>
        <div ref={heroCenterRef} className={styles.heroCenter}>
          <h1 className={styles.heroTitle}>
            {tr(
              'Hadiah digital personal dengan foto, musik, dan QR.',
              'Personal digital gifts with photos, music, and QR.'
            )}
          </h1>

          <div
            className={styles.fanStage}
            onMouseEnter={() => setIsDeckHovered(true)}
            onMouseLeave={() => setIsDeckHovered(false)}
          >
            <div className={styles.fanTrack} role="list" aria-label={tr('Contoh template interaktif', 'Interactive template showcase')}>
              {deckEntries.map((item, idx) => {
                const isDemoActive = activeDemoIdx === idx;
                return (
                  <div
                    key={item.key}
                    role="listitem"
                    className={`${styles.fanSlot} ${isDemoActive ? styles.fanSlotDemo : ''}`}
                    style={
                      {
                        '--rot': `${item.rotDeg}deg`,
                        '--y': `${item.offsetY}px`,
                        '--z': idx + 1,
                      } as React.CSSProperties
                    }
                  >
                    {item.callout && (
                      <span
                        className={`${styles.calloutBubble} ${
                          item.callout.tone === 'pine' ? styles.calloutPine : styles.calloutInk
                        } ${item.callout.side === 'right' ? styles.calloutRight : styles.calloutLeft}`}
                        aria-hidden="true"
                      >
                        {item.callout.text[language]}
                      </span>
                    )}

                    <button
                      type="button"
                      className={styles.fanPlate}
                      onClick={() =>
                        setQuickPreview({
                          template: item.template,
                          schemeIndex: item.schemeIndex,
                        })
                      }
                      aria-label={`${tr('Pratinjau', 'Preview')} ${item.editionLabel[language]}`}
                    >
                      <div className={styles.fanPreviewInner}>
                        <TemplateQuickPreview
                          template={item.template}
                          language={language}
                          schemeIndex={item.schemeIndex}
                          recipientName={item.recipientSample}
                          compact
                        />
                      </div>
                    </button>
                    <span className={styles.fanCaption} aria-hidden="true">
                      {item.editionLabel[language]}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Drifting animated pointer cursor across the stacked cards (exits downward on scroll) */}
            <div
              className={`${styles.floatingCursor} ${isDeckHovered ? styles.floatingCursorHidden : ''}`}
              style={{
                left: `${cursorLeftPct}%`,
                top: `${cursorTopPct}%`,
              }}
              aria-hidden="true"
            >
              <div ref={heroCursorExitRef} className={styles.cursorExitCarrier}>
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 26 26"
                  fill="none"
                  className={styles.cursorSvg}
                >
                  <path
                    d="M5.2 3.4L21.4 11.7C22.4 12.2 22.2 13.7 21.1 14.0L14.4 15.8L11.5 22.1C11.0 23.1 9.5 22.9 9.2 21.8L4.0 4.7C3.7 3.7 4.4 3.0 5.2 3.4Z"
                    fill="#111113"
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          <p className={styles.heroLead}>
            {tr(
              'Pilih template sesuai momen Anda, edit foto, pesan, serta lagu dalam hitungan menit.',
              'Choose a template for your special moment, edit photos, messages, and music in minutes.'
            )}
          </p>

          <div className={styles.heroActions}>
            <Link href="/catalog" className={styles.btnHeroPrimary}>
              Make Your Surprise
            </Link>
            <a href="#pricing" className={styles.btnHeroSecondary}>
              {tr('Lihat Daftar Harga', 'View Pricing')}
            </a>
          </div>
        </div>
      </section>

      <WorkflowScrollDeck language={language} />

      <PricingShowcase
        language={language}
        templates={templates}
        onPreviewTemplate={(tmpl, schemeIndex) =>
          setQuickPreview({ template: tmpl, schemeIndex })
        }
      />

      <DeliveryMethods language={language} />

      <WhenToShare language={language} />

      <section ref={faqSectionRef} id="faq" className={styles.faqBand}>
        <div className={styles.faqContainer}>
          <h2 ref={faqTitleRef} className={`${styles.sectionTitle} ${styles.faqReveal}`}>
            {tr('Pertanyaan yang sering diajukan', 'Frequently asked questions')}
          </h2>

          <div className={styles.faqList}>
            {faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  ref={(el) => {
                    faqRowRefs.current[idx] = el;
                  }}
                  className={`${styles.faqRow} ${styles.faqReveal}`}
                >
                  <button
                    type="button"
                    className={styles.faqTrigger}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      strokeWidth={1.75}
                      className={`${styles.faqChevron} ${isOpen ? styles.faqChevronOpen : ''}`}
                    />
                  </button>
                  {isOpen && <p className={styles.faqAnswer}>{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {quickPreview && (
        <TemplatePreviewModal
          template={quickPreview.template}
          schemeIndex={quickPreview.schemeIndex}
          language={language}
          onClose={() => setQuickPreview(null)}
          onSelectTemplate={handleUseTemplate}
        />
      )}
    </div>
  );
}
