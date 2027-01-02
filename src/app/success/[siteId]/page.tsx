'use client';

import React, { Suspense, useCallback, useEffect, useState, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Clock,
  Copy,
  Download,
  ExternalLink,
  LayoutDashboard,
  MessageCircle,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { getDisplaySitePath, getPublicSiteUrl } from '@/lib/siteUrl';
import { formatDisplayInvoiceId } from '@/lib/mayar';
import { getSupportWhatsAppUrl } from '@/lib/merchantInfo';
import { downloadPartnerGreetingCardPng, downloadShapedQrPng } from '@/lib/shapedQr';
import ShapedQrCode from '@/components/ShapedQrCode';
import type { Payment, Site } from '@/types';
import styles from './success.module.css';

function SuccessInner({ siteId }: { siteId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderIdParam = searchParams.get('order_id');
  const { user, partner, language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [site, setSite] = useState<Site | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  // Start in 'checking' — NEVER default to 'published' before server verification!
  const [paymentState, setPaymentState] = useState<'checking' | 'published' | 'pending' | 'failed'>('checking');
  const [copied, setCopied] = useState(false);

  const verifyPaymentStatus = useCallback(
    async (targetSite: Site, orderId?: string | null): Promise<'paid' | 'failed' | 'pending' | null> => {
      setCheckingStatus(true);
      try {
        const qs = new URLSearchParams({ siteId: targetSite.id });
        if (orderId) qs.set('orderId', orderId);

        const res = await fetch(`/api/payments/status?${qs.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          setPaymentState('pending');
          return 'pending';
        }
        const data = (await res.json()) as { status?: string; orderId?: string | null };
        const effectiveOrderId = data.orderId || orderId || '';

        if (data.status === 'paid') {
          try {
            window.sessionStorage.removeItem(`invigift_checkout_v3_${targetSite.id}`);
            window.sessionStorage.removeItem(`invigift_checkout_v2_${targetSite.id}`);
          } catch {
            // Ignore storage issues
          }

          // Re-sync authoritative published site from cloud (server already marked it published)
          let refreshedSite: Site = {
            ...targetSite,
            status: 'published',
            publishedAt: targetSite.publishedAt || new Date().toISOString(),
          };
          if (storage.isCloud()) {
            const cloudSite = await storage.syncSiteByIdFromCloud(targetSite.id);
            if (cloudSite) refreshedSite = cloudSite;
          } else {
            if (effectiveOrderId) {
              storage.updatePaymentStatus(effectiveOrderId, 'paid', new Date().toISOString());
            }
            storage.updateSite(refreshedSite);
          }

          setSite(refreshedSite);
          setPaymentState('published');
          const updatedPayment = storage.getPaymentBySiteId(targetSite.id);
          if (updatedPayment) setPayment({ ...updatedPayment, status: 'paid' });
          return 'paid';
        }

        if (data.status === 'failed') {
          setPaymentState('failed');
          return 'failed';
        }

        // Any other state ('pending' or unknown) MUST stay locked as pending
        setPaymentState('pending');
        return 'pending';
      } catch (err) {
        console.warn('[Success] Payment status check error:', err);
        setPaymentState('pending');
        return 'pending';
      } finally {
        setCheckingStatus(false);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      let targetSite = storage.getSiteById(siteId);
      if (storage.isCloud()) {
        const cloudSite = await storage.syncSiteByIdFromCloud(siteId);
        if (cloudSite) targetSite = cloudSite;
      }
      if (cancelled || !targetSite) return;

      setSite(targetSite);
      const foundPayment = storage.getPaymentBySiteId(targetSite.id);
      if (foundPayment) setPayment(foundPayment);

      const resolvedOrderId = orderIdParam || foundPayment?.id;

      // Only trust 'published' immediately if cloud confirmed it; otherwise verify via server API
      if (targetSite.status === 'published' && storage.isCloud()) {
        setPaymentState('published');
      } else {
        setPaymentState('pending');
        await verifyPaymentStatus(targetSite, resolvedOrderId);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [siteId, orderIdParam, verifyPaymentStatus]);

  // Auto-poll every 5s (up to 30 checks = 2.5 min) so Admin ACC or Mayar webhook unlocks live automatically
  useEffect(() => {
    if (paymentState !== 'pending' || !site) return;
    let attempts = 0;
    const activeId = orderIdParam || payment?.id;

    const interval = window.setInterval(async () => {
      attempts += 1;
      const result = await verifyPaymentStatus(site, activeId);
      if (result === 'paid' || result === 'failed' || attempts >= 30) {
        window.clearInterval(interval);
      }
    }, 5000);

    return () => window.clearInterval(interval);
  }, [paymentState, site, orderIdParam, payment?.id, verifyPaymentStatus]);

  const siteUrl = site ? getPublicSiteUrl(site.slug, { isPartner: Boolean(partner) }) : '';

  const handleCopy = () => {
    navigator.clipboard.writeText(siteUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownloadQr = () => {
    if (!site) return;
    void downloadShapedQrPng(
      {
        data: siteUrl,
        shape: site.qrConfig?.shape || 'rounded',
        foreground: site.qrConfig?.foreground || '#141416',
        background: site.qrConfig?.background || '#FFFFFF',
      },
      `qr-${site.slug || 'gift'}.png`,
      600
    );
  };

  const handleDownloadPrintCard = () => {
    if (!site) return;
    const recipient = String(
      site.customization?.recipient_name ||
        (site.customization?.bride_nickname && site.customization?.groom_nickname
          ? `${site.customization.bride_nickname} & ${site.customization.groom_nickname}`
          : '')
    ).trim();
    void downloadPartnerGreetingCardPng({
      qr: {
        data: siteUrl,
        shape: site.qrConfig?.shape || 'rounded',
        foreground: site.qrConfig?.foreground || '#141416',
        background: site.qrConfig?.background || '#FFFFFF',
      },
      shopName: partner?.shopName || '',
      recipientName: recipient,
      fileName: `kartu-qr-${site.slug || 'gift'}.png`,
    });
  };

  if (!site || paymentState === 'checking') {
    return (
      <div className={styles.container}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  const activeOrderId = orderIdParam || payment?.id;

  if (paymentState !== 'published') {
    const adminWaUrl = getSupportWhatsAppUrl(
      [
        'Halo Admin Invigift! Saya ingin konfirmasi pembayaran untuk pesanan saya:',
        activeOrderId ? `• No. Invoice: ${formatDisplayInvoiceId(activeOrderId)}` : null,
        `• Tautan Kado: ${getDisplaySitePath(site.slug)}`,
        user?.email ? `• Email Akun: ${user.email}` : null,
        'Mohon bantuannya untuk verifikasi & aktivasi situs ya. Terima kasih!',
      ]
        .filter((line): line is string => line !== null)
        .join('\n')
    );

    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <div className={styles.header}>
            <div
              className={styles.statusIcon}
              style={{
                background: paymentState === 'failed' ? 'var(--error-soft)' : 'var(--warning-soft)',
                color: paymentState === 'failed' ? 'var(--error)' : 'var(--warning)',
              }}
              aria-hidden="true"
            >
              <Clock size={24} strokeWidth={2} />
            </div>
            <h1 className={styles.title}>
              {paymentState === 'failed'
                ? tr('Pembayaran Belum Berhasil', 'Payment Was Not Completed')
                : tr('Menunggu Konfirmasi Pembayaran', 'Waiting for Payment Confirmation')}
            </h1>
            <p className={styles.subtitle}>
              {paymentState === 'failed'
                ? tr(
                    'Tagihan ini dibatalkan atau belum terverifikasi. Silakan kembali ke halaman pembayaran atau hubungi admin kami.',
                    'This invoice was cancelled or unverified. Please return to payment or contact our admin.'
                  )
                : tr(
                    'Silakan kirimkan bukti transfer ke WhatsApp Admin kami. Halaman ini otomatis memeriksa status setiap 5 detik dan langsung aktif begitu admin menyetujui pembayaran Anda.',
                    'Please send your payment receipt to our Admin WhatsApp. This page automatically checks every 5 seconds and activates immediately once approved.'
                  )}
            </p>
            {activeOrderId && (
              <span className={styles.invoicePill} title={activeOrderId}>
                Invoice {formatDisplayInvoiceId(activeOrderId)}
              </span>
            )}
          </div>

          <div className={styles.actionsRow}>
            {paymentState === 'pending' && adminWaUrl && (
              <a href={adminWaUrl} target="_blank" rel="noreferrer" className={styles.btnWhatsApp}>
                <MessageCircle size={15} strokeWidth={1.85} />
                <span>{tr('Chat Admin di WhatsApp', 'Chat Admin on WhatsApp')}</span>
              </a>
            )}
            {paymentState === 'pending' && (
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={checkingStatus}
                onClick={() => verifyPaymentStatus(site, activeOrderId)}
              >
                <RefreshCw size={15} strokeWidth={1.75} />
                <span>
                  {checkingStatus
                    ? tr('Memeriksa Status...', 'Checking Status...')
                    : tr('Periksa Status Pembayaran', 'Check Payment Status')}
                </span>
              </button>
            )}
            <button
              type="button"
              className={paymentState === 'failed' ? styles.btnPrimary : styles.btnOutline}
              onClick={() => router.push(`/payment/${site.id}`)}
            >
              <span>{tr('Kembali ke Pembayaran', 'Return to Payment')}</span>
            </button>
            <button
              type="button"
              className={styles.btnOutline}
              onClick={() => router.push('/dashboard')}
            >
              <LayoutDashboard size={15} strokeWidth={1.75} />
              <span>{tr('Ke Dasbor Saya', 'Go to Dashboard')}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const recipientName = String(site.customization?.recipient_name || '');
  const whatsappText = recipientName
    ? tr(
        `Halo ${recipientName}, ada hadiah digital spesial untukmu di sini: ${siteUrl}`,
        `Hi ${recipientName}, I made a special digital gift for you: ${siteUrl}`
      )
    : tr(
        `Ada hadiah digital spesial untukmu di sini: ${siteUrl}`,
        `I made a special digital gift for you: ${siteUrl}`
      );
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.statusIcon} aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h1 className={styles.title}>{tr('Hadiah Digital Anda Sudah Aktif', 'Your Digital Gift Is Now Live')}</h1>
          <p className={styles.subtitle}>
            {tr('Tautan publik dan kartu QR Code siap dibagikan atau dicetak.', 'Your public link and printable QR code are ready to share.')}
          </p>
          {activeOrderId && (
            <span className={styles.invoicePill} title={activeOrderId}>
              Invoice {formatDisplayInvoiceId(activeOrderId)}
            </span>
          )}
        </div>

        <div>
          <p className={styles.sectionLabel}>{tr('Tautan Publik Kado', 'Public Gift URL')}</p>
          <div className={styles.urlBox}>
            <a href={siteUrl} target="_blank" rel="noreferrer" className={styles.urlLink}>
              {siteUrl}
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className={`${styles.btnCopy} ${copied ? styles.btnCopyCopied : ''}`}
            >
              <Copy size={14} strokeWidth={1.75} />
              <span>{copied ? tr('Tersalin', 'Copied') : tr('Salin', 'Copy')}</span>
            </button>
          </div>
        </div>

        <div className={styles.qrSection}>
          <p className={styles.sectionLabel}>{tr('Kartu QR Code (PNG 600x600 Siap Cetak)', 'Printable QR Code (600x600 PNG)')}</p>
          <div className={styles.qrFrame}>
            <ShapedQrCode
              data={siteUrl}
              shape={site.qrConfig?.shape || 'rounded'}
              foreground={site.qrConfig?.foreground || '#141416'}
              background={site.qrConfig?.background || '#FFFFFF'}
              size={220}
              alt={`QR ${site.slug}`}
            />
          </div>

          <div className={styles.qrBtnRow}>
            <button type="button" onClick={handleDownloadPrintCard} className={styles.btnPrimary}>
              <Download size={15} strokeWidth={1.75} />
              <span>{tr('Unduh Kartu Siap Cetak', 'Download Print Card')}</span>
            </button>
            <button type="button" onClick={handleDownloadQr} className={styles.btnOutline}>
              <Download size={15} strokeWidth={1.75} />
              <span>{tr('QR Polos (PNG)', 'Plain QR (PNG)')}</span>
            </button>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className={styles.btnWhatsApp}>
              <Share2 size={15} strokeWidth={1.75} />
              <span>{tr('Bagikan ke WhatsApp', 'Share to WhatsApp')}</span>
            </a>
          </div>
        </div>

        <div className={styles.actionsRow}>
          <a href={siteUrl} target="_blank" rel="noreferrer" className={styles.btnPrimary}>
            <ExternalLink size={15} strokeWidth={1.75} />
            <span>{tr('Buka Halaman Kado', 'Open Gift Page')}</span>
          </a>
          <button type="button" onClick={() => router.push('/dashboard')} className={styles.btnOutline}>
            <LayoutDashboard size={15} strokeWidth={1.75} />
            <span>{tr('Ke Dasbor Saya', 'Go to Dashboard')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SuccessPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = use(params);
  return (
    <Suspense
      fallback={
        <div className={styles.container}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      }
    >
      <SuccessInner siteId={siteId} />
    </Suspense>
  );
}
