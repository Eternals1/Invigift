'use client';

import React, { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, CreditCard, Gift, Monitor, Smartphone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { getDisplaySitePath } from '@/lib/siteUrl';
import type { Site } from '@/types';
import styles from './preview.module.css';

export default function PreviewPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = use(params);
  const router = useRouter();
  const { partner } = useAuth();
  const [device, setDevice] = useState<'desktop' | 'mobile'>('mobile');
  const [site, setSite] = useState<Site | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadSite = async () => {
      const found = storage.getSiteById(siteId);
      if (found) {
        setSite(found);
        setLoading(false);
      }
      if (storage.isCloud()) {
        const cloudSite = await storage.syncSiteByIdFromCloud(siteId);
        if (mounted && cloudSite) {
          setSite(cloudSite);
        }
      }
      if (mounted) setLoading(false);
    };
    loadSite();
    return () => {
      mounted = false;
    };
  }, [siteId]);

  if (loading) {
    return (
      <div className={styles.notFound}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (!site) {
    return (
      <div className={styles.notFound}>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem' }}>Situs tidak ditemukan</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-body-sm)' }}>
          Draf situs ini mungkin sudah dihapus atau belum tersimpan.
        </p>
        <button type="button" onClick={() => router.push('/dashboard')} className={styles.payBtn}>
          Kembali ke Dasbor
        </button>
      </div>
    );
  }

  const isMobile = device === 'mobile';

  return (
    <div className={styles.shell}>
      <header className={styles.topBar}>
        <div className={styles.leftGroup}>
          <button
            type="button"
            onClick={() => router.push(`/customize/${site.templateId}?siteId=${site.id}`)}
            className={styles.backBtn}
          >
            <ChevronLeft size={15} strokeWidth={1.75} />
            <span>Edit Konten</span>
          </button>
          <span className={styles.slugLabel}>
            <span className={styles.slugStrong}>
              {getDisplaySitePath(site.slug, { isPartner: Boolean(partner) })}
            </span>
          </span>
          <span className={styles.draftBadge}>
            {site.status === 'published' ? 'Aktif' : 'Pratinjau Draf'}
          </span>
        </div>

        <div className={styles.deviceGroup}>
          <button
            type="button"
            onClick={() => setDevice('mobile')}
            className={`${styles.deviceBtn} ${isMobile ? styles.deviceBtnActive : ''}`}
          >
            <Smartphone size={14} strokeWidth={1.75} />
            <span>Mobile</span>
          </button>
          <button
            type="button"
            onClick={() => setDevice('desktop')}
            className={`${styles.deviceBtn} ${!isMobile ? styles.deviceBtnActive : ''}`}
          >
            <Monitor size={14} strokeWidth={1.75} />
            <span>Desktop</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            router.push(site.status === 'published' ? `/success/${site.id}` : `/payment/${site.id}`)
          }
          className={styles.payBtn}
        >
          {site.status !== 'published' && partner && partner.freeCredits > 0 ? (
            <Gift size={15} strokeWidth={1.85} />
          ) : (
            <CreditCard size={15} strokeWidth={1.75} />
          )}
          <span>
            {site.status === 'published'
              ? 'Lihat QR & Link'
              : partner && partner.freeCredits > 0
              ? `Aktifkan Gratis (${partner.freeCredits} Kuota)`
              : 'Bayar & Aktifkan'}
          </span>
        </button>
      </header>

      <div className={styles.stage}>
        <div className={isMobile ? styles.mobileCanvas : styles.desktopCanvas}>
          <iframe
            key={`${siteId}-${device}`}
            src={`/s/${site.slug}?preview=1`}
            className={styles.iframe}
            title={isMobile ? 'Pratinjau Mobile' : 'Pratinjau Desktop'}
          />
        </div>
      </div>

      <footer className={styles.bottomBar}>
        <p className={styles.bottomCopy}>
          {site.status === 'published'
            ? 'Situs ini sudah aktif dan dapat dibuka oleh penerima.'
            : partner && partner.freeCredits > 0
            ? `Situs siap diaktifkan menggunakan Kuota Gratis Mitra ${partner.shopName} (Rp 0).`
            : 'Puas dengan hasilnya? Selesaikan pembayaran satu kali untuk mengaktifkan tautan publik dan QR Code.'}
        </p>
        <button
          type="button"
          onClick={() =>
            router.push(site.status === 'published' ? `/success/${site.id}` : `/payment/${site.id}`)
          }
          className={styles.payBtn}
        >
          {site.status === 'published'
            ? 'Buka Halaman Sukses'
            : partner && partner.freeCredits > 0
            ? 'Lanjut Aktivasi Gratis'
            : 'Lanjut ke Pembayaran'}
        </button>
      </footer>
    </div>
  );
}
