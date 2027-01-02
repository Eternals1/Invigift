'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  Lock,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import styles from './payment.module.css';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import * as storage from '@/lib/storage';
import { getTemplateById } from '@/data/templates';
import { getDisplaySitePath } from '@/lib/siteUrl';
import { formatDisplayInvoiceId } from '@/lib/mayar';
import { getSupportWhatsAppUrl, MERCHANT_INFO } from '@/lib/merchantInfo';
import type { PaymentMethod, Site } from '@/types';

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

interface CheckoutSession {
  orderId: string;
  mayarInvoiceId?: string;
  amount: number;
  provider?: 'mayar' | 'midtrans' | 'manual_whatsapp';
  mode:
    | 'mayar_production'
    | 'mayar_sandbox'
    | 'manual_whatsapp'
    | 'midtrans_sandbox'
    | 'production';
  isProduction?: boolean;
  snapToken?: string;
  redirectUrl?: string;
  expiresAt?: string;
}

function loadMidtransSnap(clientKey: string, isProduction: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }
    if (window.snap) {
      resolve(true);
      return;
    }

    const scriptId = 'invigift-midtrans-snap';
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.snap)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = isProduction
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey);
    script.onload = () => resolve(Boolean(window.snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentPage({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = use(params);
  const router = useRouter();
  const { user, partner, refreshPartner, loading: authLoading, language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
  const [loading, setLoading] = useState(false);
  const [redeemingCredit, setRedeemingCredit] = useState(false);
  const [creatingSession, setCreatingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(60 * 60);
  const [site, setSite] = useState<Site | null>(null);
  const [session, setSession] = useState<CheckoutSession | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let mounted = true;
    const cacheKey = `invigift_checkout_v3_${siteId}`;

    const applySession = (found: Site, data: CheckoutSession) => {
      if (!mounted) return;
      setSession(data);
      if (data.expiresAt) {
        const remainingSec = Math.max(
          60,
          Math.floor((Date.parse(data.expiresAt) - Date.now()) / 1000)
        );
        if (Number.isFinite(remainingSec)) {
          setTimeLeft(remainingSec);
        }
      }
      storage.savePayment({
        id: data.orderId,
        siteId: found.id,
        userId: found.userId,
        amount: data.amount,
        method: data.mode === 'manual_whatsapp' ? 'bank_transfer' : 'qris',
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      if (found.status === 'draft') {
        const pendingSite: Site = { ...found, status: 'pending_payment' };
        storage.updateSite(pendingSite);
        setSite(pendingSite);
      }
    };

    const loadSite = async () => {
      setCreatingSession(true);
      let found = storage.getSiteById(siteId);
      if (storage.isCloud()) {
        const cloudSite = await storage.syncSiteByIdFromCloud(siteId);
        if (cloudSite) found = cloudSite;
      }
      if (!mounted || !found) {
        if (mounted) setCreatingSession(false);
        return;
      }

      if (found.status === 'published') {
        router.replace(`/success/${siteId}`);
        return;
      }
      setSite(found);

      // Reuse active invoice within expiry window so reloads don't duplicate pending rows
      try {
        const cachedRaw = window.sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as CheckoutSession;
          const expMs = cached.expiresAt ? Date.parse(cached.expiresAt) : 0;
          if (cached.orderId && expMs - Date.now() > 5 * 60 * 1000) {
            applySession(found, cached);
            setCreatingSession(false);
            return;
          }
        }
      } catch {
        // Ignore sessionStorage parse failure
      }

      try {
        const res = await fetch('/api/payments/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            siteId: found.id,
            userId: found.userId,
            templateId: found.templateId,
            slug: found.slug,
            method: 'bank_transfer',
            customerName: user?.name,
            customerEmail: user?.email,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          if (mounted) setErrorMsg(data.error || 'Gagal membuat tagihan pembayaran.');
          return;
        }
        if (mounted) {
          const typedSession = data as CheckoutSession;
          try {
            window.sessionStorage.setItem(cacheKey, JSON.stringify(typedSession));
          } catch {
            // Ignore sessionStorage quota issues
          }
          applySession(found, typedSession);
        }
      } catch (err) {
        console.error('[Payment] Failed to create checkout session:', err);
        if (mounted) {
          setErrorMsg(
            tr(
              'Tidak dapat terhubung ke layanan pembayaran. Muat ulang halaman untuk mencoba lagi.',
              'Unable to connect to the payment service. Please reload to retry.'
            )
          );
        }
      } finally {
        if (mounted) setCreatingSession(false);
      }
    };

    loadSite();
    return () => {
      mounted = false;
    };
  }, [siteId, authLoading, router, user?.name, user?.email]);

  const template = site ? getTemplateById(site.templateId) : null;
  const price = session?.amount ?? (partner ? partner.partnerPrice : template?.price ?? 0);
  const originalPrice =
    partner && template && template.price > price
      ? template.price
      : template?.originalPrice ?? price;
  const discount =
    originalPrice > price
      ? Math.round((1 - price / originalPrice) * 100)
      : template?.discount ?? 0;

  const handleRedeemFreeCredit = async () => {
    if (!site || !partner || partner.freeCredits <= 0) return;
    setRedeemingCredit(true);
    setErrorMsg(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        setErrorMsg(tr('Sesi login tidak ditemukan. Silakan login ulang.', 'Session expired. Please sign in again.'));
        return;
      }

      const res = await fetch('/api/partners/redeem-credit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ siteId: site.id }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        orderId?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || tr('Gagal menukarkan kuota gratis mitra.', 'Failed to redeem partner free credit.'));
        return;
      }

      try {
        window.sessionStorage.removeItem(`invigift_checkout_v3_${site.id}`);
      } catch {}

      const publishedSite: Site = {
        ...site,
        status: 'published',
        publishedAt: new Date().toISOString(),
      };
      storage.updateSite(publishedSite);
      await refreshPartner();
      router.push(
        data.orderId
          ? `/success/${site.id}?order_id=${encodeURIComponent(data.orderId)}`
          : `/success/${site.id}`
      );
    } catch (err) {
      console.error('[Payment] Redeem partner free credit error:', err);
      setErrorMsg(tr('Terjadi gangguan jaringan saat mengaktifkan kuota gratis.', 'Network error while redeeming free credit.'));
    } finally {
      setRedeemingCredit(false);
    }
  };

  const isMayarMode =
    session?.mode === 'mayar_production' || session?.mode === 'mayar_sandbox';
  const isMidtransMode =
    session?.mode === 'midtrans_sandbox' || session?.mode === 'production';
  const isManualWhatsApp = !isMayarMode && !isMidtransMode;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const buildWhatsAppMessage = (orderId: string) => {
    const templateLabel = template?.name.id ?? site?.templateId ?? 'Template Invigift';
    const sitePath = site ? getDisplaySitePath(site.slug) : siteId;
    const methodLabel =
      method === 'qris'
        ? 'QRIS'
        : method === 'ewallet'
        ? 'E-Wallet (DANA / ShopeePay)'
        : 'Transfer Bank Mandiri';

    return [
      'Halo Admin Invigift! Saya ingin menyelesaikan pembayaran untuk mengaktifkan hadiah digital saya:',
      '',
      `• No. Invoice: ${formatDisplayInvoiceId(orderId)}`,
      `• Template: ${templateLabel}`,
      `• Tautan Kado: ${sitePath}`,
      `• Metode Pilihan: ${methodLabel}`,
      `• Total Tagihan: ${formatRp(price)}`,
      user?.name ? `• Nama Akun: ${user.name}` : null,
      user?.email ? `• Email Akun: ${user.email}` : null,
      '',
      'Mohon informasi nomor rekening / pembayaran untuk menyelesaikan transaksi ini ya. Terima kasih!',
    ]
      .filter((line): line is string => line !== null)
      .join('\n');
  };

  const handlePay = async () => {
    if (!site || !session) return;
    setErrorMsg(null);
    const orderId = session.orderId;

    // 1. Mayar.id Hosted Checkout (active automatically once MAYAR_API_KEY is configured)
    if (isMayarMode && session.redirectUrl) {
      setLoading(true);
      storage.savePayment({
        id: orderId,
        siteId: site.id,
        userId: site.userId,
        amount: price,
        method,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      window.location.href = session.redirectUrl;
      return;
    }

    // 2. Optional Midtrans Snap fallback
    if (isMidtransMode) {
      setLoading(true);
      storage.savePayment({
        id: orderId,
        siteId: site.id,
        userId: site.userId,
        amount: price,
        method,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY?.trim();
      if (session.snapToken && clientKey) {
        const snapLoaded = await loadMidtransSnap(clientKey, Boolean(session.isProduction));
        if (snapLoaded && window.snap) {
          window.snap.pay(session.snapToken, {
            onSuccess: () => {
              router.push(`/success/${siteId}?order_id=${encodeURIComponent(orderId)}`);
            },
            onPending: () => {
              router.push(`/success/${siteId}?order_id=${encodeURIComponent(orderId)}`);
            },
            onError: () => {
              setLoading(false);
              setErrorMsg(
                tr(
                  'Pembayaran gagal diproses. Silakan coba lagi.',
                  'Could not process the payment. Please try again.'
                )
              );
            },
            onClose: () => {
              setLoading(false);
            },
          });
          return;
        }
      }

      if (session.redirectUrl) {
        window.location.href = session.redirectUrl;
        return;
      }

      setLoading(false);
      return;
    }

    // 3. Secure WhatsApp + Admin ACC Checkout (NEVER auto-publishes client-side!)
    setLoading(true);
    storage.savePayment({
      id: orderId,
      siteId: site.id,
      userId: site.userId,
      amount: price,
      method,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });

    const waUrl = getSupportWhatsAppUrl(buildWhatsAppMessage(orderId));
    if (waUrl) {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }

    router.push(`/success/${siteId}?order_id=${encodeURIComponent(orderId)}`);
  };

  if (!site) {
    return (
      <div style={{ minHeight: 'calc(100vh - 72px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <div style={{ width: 38, height: 38, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <header className={styles.topHeader}>
          <div>
            <h1 className={styles.pageTitle}>{tr('Pembayaran & Aktivasi Situs', 'Checkout & Site Activation')}</h1>
          </div>
          {session && (
            <span className={styles.invoiceMeta} title={session.orderId}>
              Invoice: <strong>{formatDisplayInvoiceId(session.orderId)}</strong>
            </span>
          )}
        </header>

        {errorMsg && (
          <div
            className={styles.sandboxBanner}
            style={{ background: 'var(--error-soft)', color: 'var(--error)', borderColor: 'var(--error)' }}
          >
            {errorMsg}
          </div>
        )}

        {session?.mode === 'mayar_sandbox' && (
          <div className={styles.sandboxBanner}>
            {tr(
              'Terhubung ke Mayar Sandbox (api.mayar.io): Klik tombol bayar di bawah untuk menguji simulasi pembayaran resmi Mayar.',
              'Connected to Mayar Sandbox (api.mayar.io): Click pay below to test Mayar hosted checkout simulation.'
            )}
          </div>
        )}

        {partner && partner.freeCredits > 0 && (
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1.5px solid var(--primary)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem 1.4rem',
              marginBottom: '1.35rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ flex: '1 1 280px' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: 'var(--primary)',
                  marginBottom: '0.3rem',
                }}
              >
                <Gift size={15} strokeWidth={2} />
                <span>
                  {tr(
                    `KUOTA TRIAL MITRA · ${partner.shopName.toUpperCase()}`,
                    `PARTNER FREE QUOTA · ${partner.shopName.toUpperCase()}`
                  )}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {tr(
                  `Anda memiliki ${partner.freeCredits} kuota aktivasi gratis yang dapat dipakai sekarang (Rp 0).`,
                  `You have ${partner.freeCredits} free activation credit(s) available right now (Rp 0).`
                )}
              </p>
              <p style={{ margin: '0.22rem 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {tr(
                  'Halaman langsung aktif seketika dan QR Code siap diunduh untuk dicetak.',
                  'Your site activates immediately and the printable QR code unlocks right away.'
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={handleRedeemFreeCredit}
              disabled={redeemingCredit}
              className="btn-primary"
              style={{
                padding: '0.78rem 1.35rem',
                fontSize: '0.86rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              {redeemingCredit
                ? tr('Mengaktifkan...', 'Activating...')
                : tr('Gunakan 1 Kuota Gratis (Rp 0)', 'Redeem 1 Free Credit (Rp 0)')}
            </button>
          </div>
        )}

        <div className={styles.grid}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{tr('Ringkasan Pesanan', 'Order Summary')}</h2>

            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>{tr('Merchant', 'Merchant')}</span>
              <span className={styles.summaryValue}>{MERCHANT_INFO.brandName}</span>
            </div>

            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>{tr('Template', 'Template')}</span>
              <span className={styles.summaryValue}>{template?.name[language] ?? site.templateId}</span>
            </div>

            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>{tr('Tautan Publik', 'Public URL')}</span>
              <span className={styles.summaryValue}>{getDisplaySitePath(site.slug)}</span>
            </div>

            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>{tr('Masa Aktif', 'Validity')}</span>
              <span className={styles.summaryValue}>{tr('Sekali bayar, tanpa langganan', 'One-time, no subscription')}</span>
            </div>

            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>{tr('Harga (IDR)', 'Price (IDR)')}</span>
              <span className={styles.summaryValue}>
                {originalPrice > price && (
                  <span className={styles.priceOriginal}>{formatRp(originalPrice)}</span>
                )}
                {formatRp(price)}
              </span>
            </div>

            {discount > 0 && (
              <div className={styles.savingsNotice}>
                {partner
                  ? tr(
                      `Harga Khusus Mitra ${partner.shopName}: hemat ${formatRp(originalPrice - price)} (${discount}%) dari harga publik.`,
                      `Partner Rate for ${partner.shopName}: save ${formatRp(originalPrice - price)} (${discount}%) off retail price.`
                    )
                  : tr(
                      `Anda hemat ${formatRp(originalPrice - price)} (${discount}% diskon peluncuran).`,
                      `You save ${formatRp(originalPrice - price)} (${discount}% launch discount).`
                    )}
              </div>
            )}

            <div className={styles.totalRow}>
              <span>{tr('Total Tagihan', 'Total Due')}</span>
              <span>{formatRp(price)}</span>
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{tr('Metode Pembayaran', 'Payment Method')}</h2>

            <div className={styles.methodsGrid}>
              <button
                type="button"
                className={`${styles.methodCard} ${method === 'bank_transfer' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('bank_transfer')}
              >
                <Building2 size={18} strokeWidth={1.75} />
                <span>
                  {isManualWhatsApp
                    ? tr('Transfer Bank Mandiri (Konfirmasi Admin)', 'Bank Mandiri Transfer (Admin Verified)')
                    : tr('Transfer Virtual Account (BCA / Mandiri / BNI / BRI / BSI)', 'Bank Virtual Account (BCA / Mandiri / BNI / BRI / BSI)')}
                </span>
                {isManualWhatsApp && <span className={styles.methodBadge}>{tr('Cepat', 'Fast')}</span>}
              </button>

              <button
                type="button"
                className={`${styles.methodCard} ${method === 'ewallet' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('ewallet')}
              >
                <Wallet size={18} strokeWidth={1.75} />
                <span>
                  {isManualWhatsApp
                    ? tr('Dompet Digital (DANA / ShopeePay)', 'Digital Wallet (DANA / ShopeePay)')
                    : tr('Dompet Digital (GoPay / OVO / DANA / ShopeePay)', 'Digital Wallet (GoPay / OVO / DANA / ShopeePay)')}
                </span>
              </button>

              <button
                type="button"
                className={`${styles.methodCard} ${method === 'qris' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('qris')}
              >
                <QrCode size={18} strokeWidth={1.75} />
                <span>QRIS (Semua E-Wallet &amp; Mobile Banking)</span>
                {!isManualWhatsApp && <span className={styles.methodBadge}>{tr('Instan', 'Instant')}</span>}
              </button>
            </div>

            {isManualWhatsApp && (
              <div className={styles.vaBox}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: 'var(--text-caption)', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                  <ShieldCheck size={16} strokeWidth={1.9} />
                  <span>{tr('Konfirmasi Pembayaran Resmi via WhatsApp Admin', 'Official Payment Confirmation via Admin WhatsApp')}</span>
                </div>
                <ol style={{ margin: '0 0 0.65rem 1.15rem', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  <li>
                    {tr(
                      'Klik tombol WhatsApp di bawah — nomor Invoice & detail pesanan Anda terisi otomatis.',
                      'Click the WhatsApp button below — your Invoice ID & order details are pre-filled.'
                    )}
                  </li>
                  <li>
                    {tr(
                      'Lakukan transfer sesuai instruksi resmi dari admin kami dan kirimkan bukti pembayaran.',
                      'Complete your transfer following our admin instructions and share your payment receipt.'
                    )}
                  </li>
                  <li>
                    {tr(
                      'Begitu admin menekan ACC, halaman hadiah & kartu QR Anda langsung aktif otomatis.',
                      'As soon as our admin approves, your gift page and QR card activate automatically.'
                    )}
                  </li>
                </ol>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: 'var(--text-tag)', color: 'var(--secondary)', fontWeight: 600 }}>
                  <CheckCircle2 size={14} strokeWidth={2} />
                  <span>
                    {tr(
                      `Layanan Admin Resmi: ${MERCHANT_INFO.operationalHoursId}`,
                      `Official Admin Hours: ${MERCHANT_INFO.operationalHoursEn}`
                    )}
                  </span>
                </div>
              </div>
            )}

            {isMayarMode && (
              <div className={styles.vaBox}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: 'var(--text-caption)', color: 'var(--text-primary)', marginBottom: '0.4rem' }}>
                  <ShieldCheck size={16} strokeWidth={1.9} />
                  <span>{tr('Pembayaran Otomatis 24 Jam via Mayar.id', '24/7 Automated Checkout via Mayar.id')}</span>
                </div>
                <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                  {tr(
                    'Klik tombol di bawah untuk membuka halaman pembayaran terenkripsi Mayar (mendukung QRIS semua bank/e-wallet, Virtual Account BCA/Mandiri/BNI/BRI/BSI, GoPay, OVO, DANA, ShopeePay, dan Minimarket). Halaman kado Anda otomatis aktif begitu pembayaran selesai.',
                    'Click below to open encrypted Mayar checkout (supporting QRIS, major bank Virtual Accounts, GoPay, OVO, DANA, ShopeePay, and retail outlets). Your digital gift activates automatically upon payment.'
                  )}
                </p>
              </div>
            )}

            {isMidtransMode && (
              <div className={styles.vaBox}>
                <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                  {tr(
                    'Pembayaran diproses aman melalui Midtrans Snap. Situs otomatis aktif segera setelah pembayaran terkonfirmasi.',
                    'Payments are processed securely via Midtrans Snap. Your site activates automatically once confirmed.'
                  )}
                </p>
              </div>
            )}

            <div className={styles.timerRow}>
              <Clock size={15} strokeWidth={1.75} />
              <span>
                {tr('Batas waktu pesanan', 'Order valid for')} <strong>{formatTime(timeLeft)}</strong>
              </span>
            </div>

            <button
              type="button"
              className={styles.btnPay}
              onClick={handlePay}
              disabled={loading || creatingSession || timeLeft === 0 || !session}
            >
              {loading || creatingSession ? (
                <>
                  <div className={styles.loader} />
                  <span>
                    {creatingSession
                      ? tr('Menyiapkan Tagihan...', 'Preparing Invoice...')
                      : tr('Mengarahkan...', 'Redirecting...')}
                  </span>
                </>
              ) : isManualWhatsApp ? (
                <>
                  <MessageCircle size={17} strokeWidth={2} />
                  <span>{tr(`Bayar & Chat Admin WhatsApp (${formatRp(price)})`, `Pay & Chat Admin on WhatsApp (${formatRp(price)})`)}</span>
                </>
              ) : (
                <>
                  <span>
                    {isMayarMode
                      ? tr(`Bayar Sekarang (${formatRp(price)})`, `Pay Now (${formatRp(price)})`)
                      : tr(`Bayar Sekarang via Midtrans (${formatRp(price)})`, `Pay Now via Midtrans (${formatRp(price)})`)}
                  </span>
                  {isMayarMode && <ExternalLink size={15} strokeWidth={1.85} />}
                </>
              )}
            </button>

            {isManualWhatsApp && session && (
              <div style={{ marginTop: '0.75rem', textAlign: 'center' }}>
                <Link
                  href={`/success/${site.id}?order_id=${encodeURIComponent(session.orderId)}`}
                  style={{ fontSize: 'var(--text-caption)', color: 'var(--primary)', fontWeight: 600 }}
                >
                  {tr('Sudah kirim bukti bayar? Pantau status aktivasi →', 'Already sent proof of payment? Track activation status →')}
                </Link>
              </div>
            )}

            <p className={styles.securityNote}>
              <Lock size={13} strokeWidth={1.75} />
              <span>
                {tr(
                  'Transaksi dalam Rupiah (IDR) & diverifikasi resmi sebelum situs dipublikasikan.',
                  'Billed in IDR & officially verified prior to site publication.'
                )}
              </span>
            </p>

            <p
              style={{
                marginTop: '0.6rem',
                textAlign: 'center',
                fontSize: 'var(--text-tag)',
                color: 'var(--text-muted)',
                lineHeight: 1.5,
              }}
            >
              {tr('Dengan melanjutkan pembayaran, Anda menyetujui ', 'By proceeding, you agree to our ')}
              <Link href="/legal/terms" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                {tr('Syarat & Ketentuan', 'Terms of Service')}
              </Link>
              {tr(' serta dilindungi ', ' and our ')}
              <Link href="/legal/refund" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                {tr('Kebijakan Refund 100%', '100% Refund Policy')}
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
