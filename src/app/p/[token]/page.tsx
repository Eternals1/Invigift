'use client';

import React, { Suspense, use, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  LayoutGrid,
  MessageCircle,
  Monitor,
  Moon,
  Pencil,
  Search,
  Smartphone,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { templates, getTemplateById } from '@/data/templates';
import type { Template, TemplateCategory } from '@/data/templates';
import {
  fetchCustomerOrderByToken,
  formatWhatsAppNumber,
} from '@/lib/partners';
import {
  getPartnerDisplayHost,
  getPartnerPublicSiteUrl,
} from '@/lib/siteUrl';
import TemplateQuickPreview from '@/components/TemplateQuickPreview';
import TemplatePreviewModal, {
  TEMPLATE_CATEGORY_LABELS,
} from '@/components/TemplatePreviewModal';
import ShapedQrCode from '@/components/ShapedQrCode';
import type { PartnerCustomerOrderPayload } from '@/types';
import catalogStyles from '@/app/catalog/catalog.module.css';
import styles from './portal.module.css';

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

function PartnerCustomerOrderInner({ token }: { token: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justSaved = searchParams.get('saved') === '1';

  const { language, setLanguage } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [payload, setPayload] = useState<PartnerCustomerOrderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<'all' | TemplateCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);
  const [showLiveDraftPreview, setShowLiveDraftPreview] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [copiedConfirmMsg, setCopiedConfirmMsg] = useState(false);

  const catalogSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const data = await fetchCustomerOrderByToken(token);
      if (active) {
        setPayload(data);
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [token, justSaved]);

  const handleSelectTemplate = (templateId: string) => {
    router.push(
      `/customize/${encodeURIComponent(templateId)}?partnerToken=${encodeURIComponent(token)}`
    );
  };

  if (loading) {
    return (
      <div
        className={styles.page}
        style={{ alignItems: 'center', justifyContent: 'center' }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            border: '3px solid var(--border)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    );
  }

  if (!payload) {
    return (
      <div
        className={styles.page}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem 1.25rem',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            maxWidth: 430,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '2rem 1.65rem',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-serif)',
              fontSize: '1.6rem',
              fontWeight: 500,
              marginBottom: '0.55rem',
            }}
          >
            {tr('Tautan Pesanan Tidak Ditemukan', 'Order Link Not Found')}
          </h1>
          <p
            style={{
              fontSize: 'var(--text-body-sm)',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {tr(
              'Pastikan Anda membuka tautan lengkap yang dikirimkan oleh admin toko buket atau hadiah Anda.',
              'Please make sure you opened the complete link provided by your florist or gift store.'
            )}
          </p>
        </div>
      </div>
    );
  }

  const { order, partner, site } = payload;
  const isActivated = site.status === 'published' || order.status === 'activated';
  const isSubmitted = !isActivated && (order.status === 'submitted' || justSaved);
  const chosenTemplate = getTemplateById(site.templateId);
  const partnerHost = getPartnerDisplayHost();
  const liveSiteUrl = getPartnerPublicSiteUrl(site.slug);

  const confirmText = tr(
    `Halo Kak ${partner.shopName}, saya sudah selesai memilih desain (${chosenTemplate?.name.id || site.templateId}) serta mengisi konten kartu digital untuk pesanan "${order.customerLabel}" (tautan: ${partnerHost}/s/${site.slug}). Mohon dicek dan diaktifkan ya Kak, terima kasih!`,
    `Hi ${partner.shopName}, I have finished filling in the digital card (${chosenTemplate?.name.en || site.templateId}) for order "${order.customerLabel}" (${partnerHost}/s/${site.slug}). Please review and activate it, thank you!`
  );

  const cleanWa = formatWhatsAppNumber(partner.whatsapp);
  const waConfirmHref = cleanWa
    ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(confirmText)}`
    : null;

  const handleConfirmToStore = () => {
    if (waConfirmHref) {
      window.open(waConfirmHref, '_blank', 'noopener,noreferrer');
      return;
    }
    navigator.clipboard.writeText(confirmText).then(() => {
      setCopiedConfirmMsg(true);
      setTimeout(() => setCopiedConfirmMsg(false), 2600);
    });
  };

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

  const categoryTabs: Array<{ value: 'all' | TemplateCategory; label: string }> = [
    { value: 'all', label: tr('Semua Kategori', 'All Categories') },
    { value: 'gift', label: TEMPLATE_CATEGORY_LABELS.gift[language] },
    { value: 'greeting', label: tr('Kartu Ucapan', 'Greeting Card') },
    { value: 'wedding', label: tr('Pernikahan', 'Wedding') },
  ];

  return (
    <div className={styles.page}>
      {/* White-Label Store Header (Zero Retail Branding / Zero Pricing) */}
      <header className={styles.topBar}>
        <div className={styles.topBarInner}>
          <div className={styles.brandGroup}>
            <div className={styles.storeIcon}>
              <Store size={19} strokeWidth={1.85} />
            </div>
            <div className={styles.storeMeta}>
              <div className={styles.storeName}>{partner.shopName}</div>
              <div className={styles.storeSub}>
                {tr('Kartu Digital Interaktif', 'Interactive Digital Card')}
                {order.customerLabel ? ` · ${order.customerLabel}` : ''}
              </div>
            </div>
          </div>

          <div className={styles.topActions}>
            <button
              type="button"
              onClick={toggleTheme}
              className={styles.iconBtn}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={14} strokeWidth={1.8} /> : <Moon size={14} strokeWidth={1.8} />}
            </button>
            <button
              type="button"
              onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
              className={styles.iconBtn}
              aria-label="Toggle language"
            >
              <Globe size={14} strokeWidth={1.8} />
              <span>{language === 'id' ? 'ID' : 'EN'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {/* 3-Step Visual Progress */}
        {!isActivated && (
          <div className={styles.stepsBar} aria-label="Order progress">
            <span className={`${styles.stepPill} ${!isSubmitted ? styles.stepPillActive : styles.stepPillDone}`}>
              <span className={styles.stepNum}>1</span>
              <span>{tr('Pilih Desain Template', 'Choose Template')}</span>
            </span>
            <span className={styles.stepPill}>
              <span className={styles.stepNum}>2</span>
              <span>{tr('Isi Foto, Musik & Ucapan', 'Fill Photos, Music & Wishes')}</span>
            </span>
            <span className={`${styles.stepPill} ${isSubmitted ? styles.stepPillActive : ''}`}>
              <span className={styles.stepNum}>3</span>
              <span>
                {tr(
                  `Konfirmasi ke ${partner.shopName}`,
                  `Confirm with ${partner.shopName}`
                )}
              </span>
            </span>
          </div>
        )}

        {/* STATE A: Activated / Locked */}
        {isActivated && (
          <section className={styles.statusCard}>
            <div className={styles.statusGrid}>
              <div>
                <div className={styles.statusBadge}>
                  <CheckCircle2 size={14} strokeWidth={2} />
                  <span>{tr('SUDAH AKTIF & SIAP DICETAK', 'ACTIVE & READY FOR PRINT')}</span>
                </div>
                <h1 className={styles.statusTitle}>
                  {tr(
                    'Halaman Digital Anda Sudah Aktif',
                    'Your Digital Page Is Now Live'
                  )}
                </h1>
                <p className={styles.statusDesc}>
                  {tr(
                    `Pesanan Anda telah diaktifkan oleh ${partner.shopName} dan dikunci agar tautan QR Code tetap aman saat dicetak.`,
                    `Your order has been activated by ${partner.shopName} and locked so your printed QR link stays permanent.`
                  )}
                </p>

                <div className={styles.metaList}>
                  <div>
                    <strong>{tr('Desain:', 'Template:')}</strong>{' '}
                    {chosenTemplate?.name[language] ?? site.templateId}
                  </div>
                  <div>
                    <strong>{tr('Tautan Aktif:', 'Live URL:')}</strong>{' '}
                    <span>{partnerHost}/s/{site.slug}</span>
                  </div>
                </div>

                <div className={styles.btnRow}>
                  <a
                    href={`/s/${site.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className={styles.btnPrimary}
                  >
                    <ExternalLink size={15} strokeWidth={1.85} />
                    <span>{tr('Buka Halaman Live', 'Open Live Page')}</span>
                  </a>
                  {waConfirmHref && (
                    <a
                      href={`https://wa.me/${cleanWa}`}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.btnSecondary}
                    >
                      <MessageCircle size={15} strokeWidth={1.85} />
                      <span>
                        {tr(`Hubungi ${partner.shopName}`, `Contact ${partner.shopName}`)}
                      </span>
                    </a>
                  )}
                </div>
              </div>

              <div className={styles.qrMiniCard}>
                <ShapedQrCode
                  data={liveSiteUrl}
                  shape={site.qrConfig?.shape || 'rounded'}
                  foreground={site.qrConfig?.foreground || '#141416'}
                  background={site.qrConfig?.background || '#FFFFFF'}
                  size={156}
                  alt="QR Code"
                />
              </div>
            </div>
          </section>
        )}

        {/* STATE B: Submitted by Customer (Still Editable Before Partner Activation!) */}
        {isSubmitted && (
          <section className={styles.statusCard}>
            <div className={styles.statusGrid}>
              <div>
                <div className={styles.statusBadge}>
                  <CheckCircle2 size={14} strokeWidth={2} />
                  <span>
                    {tr(
                      `TERSIMPAN UNTUK ${partner.shopName.toUpperCase()}`,
                      `SAVED FOR ${partner.shopName.toUpperCase()}`
                    )}
                  </span>
                </div>
                <h1 className={styles.statusTitle}>
                  {tr(
                    'Kartu Digital Berhasil Disimpan!',
                    'Your Digital Card Has Been Saved!'
                  )}
                </h1>
                <p className={styles.statusDesc}>
                  {tr(
                    `Data halaman Anda sudah otomatis masuk ke sistem ${partner.shopName}. Langkah terakhir: klik tombol Konfirmasi WhatsApp di bawah agar admin segera mengaktifkan dan mencetak QR Code Anda.`,
                    `Your content has been sent directly to ${partner.shopName}. Final step: tap Confirm via WhatsApp below so the store admin can activate and print your QR card.`
                  )}
                </p>

                <div className={styles.metaList}>
                  <div>
                    <strong>{tr('Pesanan:', 'Order:')}</strong> {order.customerLabel}
                  </div>
                  <div>
                    <strong>{tr('Desain Pilihan:', 'Selected Template:')}</strong>{' '}
                    {chosenTemplate?.name[language] ?? site.templateId}
                  </div>
                  <div>
                    <strong>{tr('Calon Tautan QR:', 'QR Link:')}</strong>{' '}
                    {partnerHost}/s/{site.slug}
                  </div>
                </div>

                <div className={styles.btnRow}>
                  <button
                    type="button"
                    onClick={handleConfirmToStore}
                    className={styles.btnWhatsApp}
                  >
                    <MessageCircle size={15} strokeWidth={1.9} />
                    <span>
                      {copiedConfirmMsg
                        ? tr(
                            `Pesan Tersalin! Kirimkan ke WA ${partner.shopName}`,
                            `Message Copied! Send to ${partner.shopName}`
                          )
                        : tr(
                            `Konfirmasi via WhatsApp ke ${partner.shopName}`,
                            `Confirm via WhatsApp to ${partner.shopName}`
                          )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowLiveDraftPreview(true)}
                    className={styles.btnSecondary}
                  >
                    <Eye size={15} strokeWidth={1.8} />
                    <span>{tr('Lihat Pratinjau', 'Preview Draft')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(site.templateId)}
                    className={styles.btnSecondary}
                  >
                    <Pencil size={15} strokeWidth={1.8} />
                    <span>{tr('Edit Isi / Foto / Lagu', 'Edit Content')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      catalogSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className={styles.btnSecondary}
                  >
                    <LayoutGrid size={15} strokeWidth={1.8} />
                    <span>{tr('Ganti Desain Template', 'Switch Template')}</span>
                  </button>
                </div>

                <p
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                    marginTop: '0.85rem',
                    marginBottom: 0,
                  }}
                >
                  {tr(
                    `Catatan: Anda masih dapat mengedit ulang lewat tautan ini kapan saja sebelum pesanan diaktifkan oleh ${partner.shopName}.`,
                    `Note: You can continue editing through this link anytime before ${partner.shopName} activates the order.`
                  )}
                </p>
              </div>

              <div className={styles.qrMiniCard}>
                <ShapedQrCode
                  data={liveSiteUrl}
                  shape={site.qrConfig?.shape || 'rounded'}
                  foreground={site.qrConfig?.foreground || '#141416'}
                  background={site.qrConfig?.background || '#FFFFFF'}
                  size={152}
                  alt="QR Preview"
                />
              </div>
            </div>
          </section>
        )}

        {/* Template Picker Grid (Shown whenever order is NOT yet activated) */}
        {!isActivated && (
          <div ref={catalogSectionRef}>
            <header className={catalogStyles.heroHeader} style={{ paddingTop: isSubmitted ? '0.5rem' : 0 }}>
              <h1 className={catalogStyles.title}>
                {isSubmitted
                  ? tr('Ingin Mengganti Desain Template?', 'Want to Switch Templates?')
                  : tr('Pilih Desain Halaman Digital', 'Choose Your Digital Template')}
              </h1>
              <p className={catalogStyles.subtitle}>
                {tr(
                  `Pilih desain favorit Anda untuk pesanan di ${partner.shopName}, lalu isi foto, musik, dan ucapan.`,
                  `Pick your favorite design for your ${partner.shopName} order, then add photos, music, and wishes.`
                )}
              </p>

              <div className={catalogStyles.searchWrap}>
                <Search size={18} strokeWidth={1.85} className={catalogStyles.searchIcon} />
                <input
                  type="text"
                  className={catalogStyles.searchInput}
                  placeholder={tr(
                    'Cari tema atau momen (bunga, surat, ulang tahun, pernikahan)...',
                    'Search template theme or occasion...'
                  )}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label={tr('Cari template', 'Search templates')}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={catalogStyles.searchClear}
                    onClick={() => setSearchQuery('')}
                    aria-label={tr('Bersihkan pencarian', 'Clear search')}
                  >
                    <X size={15} strokeWidth={2} />
                  </button>
                )}
              </div>

              <div
                className={catalogStyles.categoryRow}
                role="group"
                aria-label={tr('Filter kategori', 'Filter by category')}
              >
                {categoryTabs.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    className={`${catalogStyles.filterPill} ${
                      selectedCategory === tab.value ? catalogStyles.filterPillActive : ''
                    }`}
                    onClick={() => setSelectedCategory(tab.value)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </header>

            <div className={catalogStyles.grid}>
              {filteredTemplates.map((template) => {
                const isComingSoon = Boolean(template.comingSoon);
                const isCurrentChoice = isSubmitted && site.templateId === template.id;

                return (
                  <article
                    key={template.id}
                    className={`${catalogStyles.catalogPlate} ${
                      isComingSoon ? catalogStyles.catalogPlateComingSoon : ''
                    }`}
                    style={
                      isCurrentChoice
                        ? { borderColor: 'var(--primary)', boxShadow: '0 0 0 1.5px var(--primary)' }
                        : undefined
                    }
                  >
                    <div
                      role={isComingSoon ? undefined : 'button'}
                      tabIndex={isComingSoon ? undefined : 0}
                      className={`${catalogStyles.previewStage} ${
                        isComingSoon ? catalogStyles.previewStageLocked : ''
                      }`}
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
                    >
                      <div className={catalogStyles.previewInner}>
                        <TemplateQuickPreview
                          template={template}
                          language={language}
                          schemeIndex={0}
                          compact
                        />
                      </div>
                      {isComingSoon && (
                        <div className={catalogStyles.comingSoonOverlay}>
                          <span className={catalogStyles.comingSoonPill}>
                            {tr('Segera Hadir', 'Coming Soon')}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className={catalogStyles.content}>
                      <div className={catalogStyles.cardTop}>
                        <h2 className={catalogStyles.cardTitle}>{template.name[language]}</h2>
                        <span
                          className={`${catalogStyles.categoryBadge} ${
                            isComingSoon ? catalogStyles.comingSoonBadge : ''
                          }`}
                        >
                          {isCurrentChoice
                            ? tr('Sedang Dipilih', 'Selected')
                            : isComingSoon
                            ? tr('Segera Hadir', 'Coming Soon')
                            : TEMPLATE_CATEGORY_LABELS[template.category][language]}
                        </span>
                      </div>

                      <p className={catalogStyles.editableMeta}>
                        {isComingSoon
                          ? tr('Sedang dalam tahap penyempurnaan akhir', 'Currently in final polish')
                          : getEditableSummary(template, language)}
                      </p>

                      {/* Price-Free Footer: Full-Width Clean CTA */}
                      <div
                        className={catalogStyles.cardFooter}
                        style={{ justifyContent: 'flex-end' }}
                      >
                        <button
                          type="button"
                          className={`${catalogStyles.selectBtn} ${
                            isComingSoon ? catalogStyles.selectBtnDisabled : ''
                          }`}
                          style={{ width: '100%', justifyContent: 'center' }}
                          disabled={isComingSoon}
                          onClick={
                            isComingSoon
                              ? undefined
                              : () => handleSelectTemplate(template.id)
                          }
                        >
                          {isComingSoon
                            ? tr('Segera Hadir', 'Coming Soon')
                            : isCurrentChoice
                            ? tr('Lanjut Edit Desain Ini', 'Continue Editing This Design')
                            : tr('Pilih & Isi Desain Ini', 'Select & Fill This Design')}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Price-Free Template Preview Modal */}
      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          schemeIndex={0}
          language={language}
          onClose={() => setPreviewTemplate(null)}
          onSelectTemplate={handleSelectTemplate}
          hidePrice
          ctaLabel={tr('Pilih & Isi Desain Ini', 'Select & Fill This Design')}
        />
      )}

      {/* Embedded Price-Free Live Draft Preview Modal */}
      {showLiveDraftPreview && (
        <div className={styles.previewOverlay}>
          <div className={styles.previewTopBar}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <strong style={{ fontSize: '0.88rem' }}>
                {tr('Pratinjau Kartu Digital Anda', 'Your Digital Card Preview')}
              </strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={styles.iconBtn}
                style={
                  previewDevice === 'mobile'
                    ? { borderColor: 'var(--primary)', color: 'var(--primary)' }
                    : undefined
                }
              >
                <Smartphone size={14} strokeWidth={1.85} />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={styles.iconBtn}
                style={
                  previewDevice === 'desktop'
                    ? { borderColor: 'var(--primary)', color: 'var(--primary)' }
                    : undefined
                }
              >
                <Monitor size={14} strokeWidth={1.85} />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setShowLiveDraftPreview(false)}
                className={styles.iconBtn}
              >
                <X size={15} strokeWidth={1.9} />
                <span>{tr('Tutup', 'Close')}</span>
              </button>
            </div>
          </div>

          <div className={styles.previewStage}>
            <div
              className={
                previewDevice === 'mobile'
                  ? styles.previewFrameMobile
                  : styles.previewFrameDesktop
              }
            >
              <iframe
                key={`${site.slug}-${previewDevice}`}
                src={`/s/${site.slug}?preview=1&partnerToken=${encodeURIComponent(token)}`}
                style={{ width: '100%', height: '100%', border: 'none' }}
                title="Live Draft Preview"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PartnerCustomerOrderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  return (
    <Suspense
      fallback={
        <div
          className={styles.page}
          style={{ alignItems: 'center', justifyContent: 'center' }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              border: '3px solid var(--border)',
              borderTopColor: 'var(--primary)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }}
          />
        </div>
      }
    >
      <PartnerCustomerOrderInner token={token} />
    </Suspense>
  );
}
