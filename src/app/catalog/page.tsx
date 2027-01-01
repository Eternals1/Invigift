'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Search, X } from 'lucide-react';
import styles from './catalog.module.css';
import { useAuth } from '@/contexts/AuthContext';
import { templates } from '@/data/templates';
import type { Template, TemplateCategory } from '@/data/templates';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import TemplatePreviewModal, {
  TEMPLATE_CATEGORY_LABELS,
} from '@/components/TemplatePreviewModal';

const NEW_TEMPLATE_IDS = new Set<string>(['golden-odyssey']);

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
    ? `${photoCount} slot foto · ${textCount} teks dapat diedit`
    : `${photoCount} photo slots · ${textCount} editable texts`;
}

export default function CatalogPage() {
  const router = useRouter();
  const { user, language } = useAuth();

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

  const categoryTabs = useMemo(() => {
    const counts: Record<TemplateCategory, number> = {
      gift: 0,
      greeting: 0,
      wedding: 0,
    };
    for (const tmpl of templates) {
      counts[tmpl.category] = (counts[tmpl.category] ?? 0) + 1;
    }

    const tabs: Array<{ value: 'all' | TemplateCategory; label: string; count: number }> = [
      { value: 'all', label: tr('Semua', 'All'), count: templates.length },
      { value: 'gift', label: TEMPLATE_CATEGORY_LABELS.gift[language], count: counts.gift },
      { value: 'wedding', label: tr('Pernikahan', 'Wedding'), count: counts.wedding },
      { value: 'greeting', label: tr('Kartu Ucapan', 'Greeting Card'), count: counts.greeting },
    ];
    return tabs.filter((tab) => tab.value === 'all' || tab.count > 0);
  }, [language]);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Centered Header: Title -> Subtitle -> Long Search Bar -> Category Pills */}
        <header className={styles.heroHeader}>
          <h1 className={styles.title}>Template Catalog</h1>
          <p className={styles.subtitle}>
            {tr(
              'Pilih template hadiah digital atau undangan interaktif, lalu kustomisasi dalam hitungan menit.',
              'Choose an interactive digital gift or wedding invitation and customize it in minutes.'
            )}
          </p>

          <div className={styles.searchWrap}>
            <Search size={18} strokeWidth={1.75} className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              placeholder={tr(
                'Cari nama template, tema, atau momen...',
                'Search template name, theme, or occasion...'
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
                <X size={15} strokeWidth={1.85} />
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
                <span>{tab.label}</span>
                <span className={styles.filterCount}>{tab.count}</span>
              </button>
            ))}
          </div>
        </header>

        {/* Centered Responsive Gallery Grid (3-col studio desktop, 2-col tablet, 1-col phone) */}
        <div className={styles.grid}>
          {filteredTemplates.length > 0 ? (
            filteredTemplates.map((template) => {
              const isComingSoon = Boolean(template.comingSoon);
              const isNew = !isComingSoon && NEW_TEMPLATE_IDS.has(template.id);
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
                    {!isComingSoon && (
                      <span className={styles.previewHoverCue} aria-hidden="true">
                        <Eye size={14} strokeWidth={1.75} />
                        <span>{tr('Pratinjau', 'Preview')}</span>
                      </span>
                    )}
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
                      <div className={styles.badgeGroup}>
                        {isNew && (
                          <span className={styles.newBadge}>
                            {tr('Baru', 'New')}
                          </span>
                        )}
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
                    </div>

                    <p className={styles.cardDesc}>
                      {isComingSoon
                        ? tr(
                            'Sedang dalam tahap penyempurnaan akhir sebelum dirilis.',
                            'Currently in final visual polish before release.'
                          )
                        : template.description[language]}
                    </p>

                    <p className={styles.editableMeta}>
                      {isComingSoon
                        ? tr('Segera tersedia', 'Available soon')
                        : getEditableSummary(template, language)}
                    </p>

                    <div className={styles.cardFooter}>
                      <div className={styles.priceLine}>
                        <span className={styles.currentPrice}>
                          {isComingSoon
                            ? tr('Segera Hadir', 'Coming Soon')
                            : formatPrice(template.price)}
                        </span>
                        {!isComingSoon && (
                          <span className={styles.priceNote}>
                            {tr('Sekali bayar', 'One-time')}
                          </span>
                        )}
                      </div>

                      <div className={styles.actionRow}>
                        {!isComingSoon && (
                          <button
                            type="button"
                            className={styles.previewBtn}
                            onClick={() => setPreviewTemplate(template)}
                          >
                            <Eye size={15} strokeWidth={1.75} />
                            <span>{tr('Pratinjau', 'Preview')}</span>
                          </button>
                        )}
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
                            : tr('Pilih & Edit', 'Customize')}
                        </button>
                      </div>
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
                  'No templates match your filter'
                )}
              </p>
              <p className={styles.emptyText}>
                {tr(
                  'Coba kata kunci lain atau tampilkan semua kategori untuk menjelajahi seluruh koleksi template interaktif kami.',
                  'Try a different keyword or show all categories to explore our full interactive template collection.'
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
        />
      )}
    </div>
  );
}
