'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import styles from './catalog.module.css';
import { useAuth } from '@/contexts/AuthContext';
import { templates } from '@/data/templates';
import type { Template, TemplateCategory } from '@/data/templates';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import TemplatePreviewModal, {
  TEMPLATE_CATEGORY_LABELS,
} from '@/components/TemplatePreviewModal';

const formatPrice = (price: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);

function getEditableSummary(template: Template, language: 'id' | 'en'): string {
  const photoCount = Math.max(
    1,
    template.fields.filter((f) => f.type === 'photo').length
  );
  const textCount = Math.max(
    1,
    template.fields.filter((f) => f.type === 'text' || f.type === 'textarea').length
  );
  return language === 'id'
    ? `${photoCount} slot foto, ${textCount} teks dapat diedit`
    : `${photoCount} photo slots, ${textCount} editable texts`;
}

export default function CatalogPage() {
  const router = useRouter();
  const { user, partner, language } = useAuth();

  const [selectedCategory, setSelectedCategory] = useState<'all' | TemplateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const filteredTemplates = templates.filter((tmpl) => {
    if (selectedCategory !== 'all' && tmpl.category !== selectedCategory) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      tmpl.name.id.toLowerCase().includes(q) ||
      tmpl.name.en.toLowerCase().includes(q) ||
      tmpl.description.id.toLowerCase().includes(q) ||
      tmpl.description.en.toLowerCase().includes(q) ||
      tmpl.features.some(
        (f) => f.id.toLowerCase().includes(q) || f.en.toLowerCase().includes(q)
      )
    );
  });

  const handleSelectTemplate = (templateId: string) => {
    if (!user) {
      router.push(`/auth/login?next=${encodeURIComponent(`/customize/${templateId}`)}`);
      return;
    }
    router.push(`/customize/${templateId}`);
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
  };

  const categoryTabs: Array<{ value: 'all' | TemplateCategory; label: string }> = [
    { value: 'all', label: tr('Semua Kategori', 'All Categories') },
    { value: 'gift', label: TEMPLATE_CATEGORY_LABELS.gift[language] },
    { value: 'greeting', label: tr('Kartu Ucapan', 'Greeting Card') },
    { value: 'wedding', label: tr('Pernikahan', 'Wedding') },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Centered Header: Title -> Subtitle -> Long Search Bar -> Category Pills */}
        <header className={styles.heroHeader}>
          <h1 className={styles.title}>Template Catalog</h1>
          <p className={styles.subtitle}>
            {tr(
              'Bangun hadiahmu dalam hitungan menit.',
              'Build your gift in minutes.'
            )}
          </p>

          <div className={styles.searchWrap}>
            <Search size={18} strokeWidth={1.85} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder={tr(
                'Cari nama template atau momen...',
                'Search template name or occasion...'
              )}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label={tr('Cari template', 'Search templates')}
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.searchClear}
                onClick={() => setSearchQuery('')}
                aria-label={tr('Bersihkan pencarian', 'Clear search')}
              >
                <X size={15} strokeWidth={2} />
              </button>
            )}
          </div>

          <div
            className={styles.categoryRow}
            role="group"
            aria-label={tr('Filter kategori', 'Filter by category')}
          >
            {categoryTabs.map((tab) => (
              <button
                key={tab.value}
                type="button"
                className={`${styles.filterPill} ${
                  selectedCategory === tab.value ? styles.filterPillActive : ''
                }`}
                onClick={() => setSelectedCategory(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        {/* Centered Responsive Grid (fits 3 across on desktop, 4 on ultrawide, 2 on tablet, 1 on phone) */}
        <div className={styles.grid}>
          {filteredTemplates.length > 0 ? (
            filteredTemplates.map((template) => {
              const isComingSoon = Boolean(template.comingSoon);
              return (
                <article
                  key={template.id}
                  className={`${styles.catalogPlate} ${isComingSoon ? styles.catalogPlateComingSoon : ''}`}
                >
                  <div
                    role={isComingSoon ? undefined : 'button'}
                    tabIndex={isComingSoon ? undefined : 0}
                    className={`${styles.previewStage} ${isComingSoon ? styles.previewStageLocked : ''}`}
                    onClick={isComingSoon ? undefined : () => setPreviewTemplate(template)}
                    onKeyDown={
                      isComingSoon
                        ? undefined
                        : (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setPreviewTemplate(template);
                            }
                          }
                    }
                    aria-label={
                      isComingSoon
                        ? `${template.name[language]} — ${tr('Segera Hadir', 'Coming Soon')}`
                        : `${tr('Buka pratinjau', 'Open preview')} ${template.name[language]}`
                    }
                  >
                    <div className={styles.previewInner}>
                      <TemplateQuickPreview
                        template={template}
                        language={language}
                        schemeIndex={0}
                        compact
                      />
                    </div>
                    {isComingSoon && (
                      <div className={styles.comingSoonOverlay}>
                        <span className={styles.comingSoonPill}>
                          {tr('Segera Hadir', 'Coming Soon')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className={styles.content}>
                    <div className={styles.cardTop}>
                      <h2 className={styles.cardTitle}>{template.name[language]}</h2>
                      <span
                        className={`${styles.categoryBadge} ${
                          isComingSoon ? styles.comingSoonBadge : ''
                        }`}
                      >
                        {isComingSoon
                          ? tr('Segera Hadir', 'Coming Soon')
                          : TEMPLATE_CATEGORY_LABELS[template.category][language]}
                      </span>
                    </div>

                    <p className={styles.editableMeta}>
                      {isComingSoon
                        ? tr(
                            'Sedang dalam tahap penyempurnaan akhir',
                            'Currently in final polish'
                          )
                        : getEditableSummary(template, language)}
                    </p>

                    <div className={styles.cardFooter}>
                      <span className={styles.currentPrice}>
                        {isComingSoon ? (
                          tr('Segera Hadir', 'Coming Soon')
                        ) : partner ? (
                          <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2 }}>
                            <span style={{ fontSize: '0.72rem', textDecoration: 'line-through', opacity: 0.55, fontWeight: 500 }}>
                              {formatPrice(template.price)}
                            </span>
                            <span>{formatPrice(partner.partnerPrice)}</span>
                          </span>
                        ) : (
                          formatPrice(template.price)
                        )}
                      </span>

                      <button
                        type="button"
                        className={`${styles.selectBtn} ${
                          isComingSoon ? styles.selectBtnDisabled : ''
                        }`}
                        disabled={isComingSoon}
                        onClick={
                          isComingSoon ? undefined : () => handleSelectTemplate(template.id)
                        }
                      >
                        {isComingSoon
                          ? tr('Coming Soon', 'Coming Soon')
                          : tr('Pilih & Edit Template', 'Select & Customize')}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className={styles.emptyState}>
              <p className={styles.emptyTitle}>
                {tr(
                  'Belum ada template untuk pencarian ini',
                  'No templates match your filter yet'
                )}
              </p>
              <p className={styles.emptyText}>
                {tr(
                  'Coba kata kunci lain atau pilih kategori Gift untuk melihat koleksi template interaktif yang tersedia.',
                  'Try a different keyword or select the Gift category to explore available interactive templates.'
                )}
              </p>
              <button type="button" className={styles.clearBtn} onClick={resetFilters}>
                {tr('Tampilkan Semua Template', 'Show All Templates')}
              </button>
            </div>
          )}
        </div>
      </div>

      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          schemeIndex={0}
          language={language}
          onClose={() => setPreviewTemplate(null)}
          onSelectTemplate={handleSelectTemplate}
          effectivePrice={partner ? partner.partnerPrice : previewTemplate.price}
          originalRetailPrice={partner ? previewTemplate.price : undefined}
          isPartnerPrice={Boolean(partner)}
        />
      )}
    </div>
  );
}
