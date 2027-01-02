'use client';

import React, { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { Template, TemplateCategory } from '@/data/templates';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import styles from './TemplatePreviewModal.module.css';

const LIVE_DEMO_ROUTES: Record<string, string> = {
  'sakura-gift': '/demo/sakura-gift',
  'velvet-letter': '/demo/velvet-letter',
  'sage-lily': '/demo/sage-lily',
  'midnight-lantern-2627': '/demo/midnight-lantern-2627',
  'golden-odyssey': '/demo/golden-odyssey',
  'la-petite-fleuriste': '/demo/la-petite-fleuriste',
};

export const TEMPLATE_CATEGORY_LABELS: Record<
  TemplateCategory,
  { id: string; en: string }
> = {
  gift: { id: 'Gift', en: 'Gift' },
  greeting: { id: 'Greeting Card', en: 'Greeting Card' },
  wedding: { id: 'Wedding', en: 'Wedding' },
};

interface TemplatePreviewModalProps {
  template: Template;
  schemeIndex?: number;
  language: 'id' | 'en';
  onClose: () => void;
  onSelectTemplate: (templateId: string) => void;
  effectivePrice?: number;
  originalRetailPrice?: number;
  isPartnerPrice?: boolean;
  hidePrice?: boolean;
  ctaLabel?: string;
}

const formatIdr = (price: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);

export default function TemplatePreviewModal({
  template,
  schemeIndex = 0,
  language,
  onClose,
  onSelectTemplate,
  effectivePrice,
  originalRetailPrice,
  isPartnerPrice = false,
  hidePrice = false,
  ctaLabel,
}: TemplatePreviewModalProps) {
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="template-preview-title"
    >
      <div className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label={tr('Tutup pratinjau', 'Close preview')}
        >
          <X size={18} strokeWidth={1.85} />
        </button>

        <div className={styles.stageOuter}>
          <div className={styles.stageCanvas}>
            <TemplateQuickPreview
              template={template}
              language={language}
              schemeIndex={schemeIndex}
            />
          </div>
        </div>

        <div className={styles.infoCol}>
          <div className={styles.headBlock}>
            <h2 id="template-preview-title" className={styles.title}>
              {template.name[language]}
            </h2>
            <p className={styles.typeLine}>
              {TEMPLATE_CATEGORY_LABELS[template.category][language]}
            </p>
          </div>

          <div className={styles.featureSection}>
            <p className={styles.featureHeading}>
              {tr('Yang termasuk di template ini', 'Included in this template')}
            </p>
            <ul className={styles.bulletList}>
              {template.features.map((feature, idx) => (
                <li key={idx} className={styles.bulletPoint}>
                  {feature[language]}
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.actionBlock}>
            {!hidePrice && (
              <div className={styles.priceRow}>
                <span className={styles.priceLabel}>
                  {isPartnerPrice
                    ? tr('Harga Mitra', 'Partner Price')
                    : tr('Harga', 'Price')}
                </span>
                <span className={styles.priceValue}>
                  {originalRetailPrice &&
                    effectivePrice !== undefined &&
                    originalRetailPrice > effectivePrice && (
                      <span
                        style={{
                          textDecoration: 'line-through',
                          opacity: 0.55,
                          fontSize: '0.84em',
                          marginRight: '0.45rem',
                          fontWeight: 500,
                        }}
                      >
                        {formatIdr(originalRetailPrice)}
                      </span>
                    )}
                  {formatIdr(effectivePrice ?? template.price)}
                </span>
              </div>
            )}

            <button
              type="button"
              className={styles.customizeBtn}
              onClick={() => onSelectTemplate(template.id)}
            >
              {ctaLabel || tr('Kustomisasi Template Ini', 'Customize this template')}
            </button>

            {LIVE_DEMO_ROUTES[template.id] && (
              <a
                href={LIVE_DEMO_ROUTES[template.id]}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.demoLinkBtn}
              >
                <ExternalLink size={15} strokeWidth={1.75} />
                <span>Live Demo</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
