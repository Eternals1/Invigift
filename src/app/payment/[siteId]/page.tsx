'use client';

import React, { useState, useEffect, use, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Clock, Copy, ExternalLink, Lock, QrCode, ShieldCheck, Wallet } from 'lucide-react';
import styles from './payment.module.css';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { getTemplateById } from '@/data/templates';
import { getDisplaySitePath } from '@/lib/siteUrl';
import { formatDisplayInvoiceId } from '@/lib/mayar';
import { MERCHANT_INFO } from '@/lib/merchantInfo';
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
  provider?: 'mayar' | 'midtrans' | 'sandbox';
  mode:
    | 'mayar_production'
    | 'mayar_sandbox'
    | 'sandbox'
    | 'midtrans_sandbox'
    | 'production';
  isProduction?: boolean;
  qrisPayload?: string;
  virtualAccount?: string;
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
  const { user, loading: authLoading, language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [method, setMethod] = useState<PaymentMethod>('qris');
  const [loading, setLoading] = useState(false);
  const [creatingSession, setCreatingSession] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [site, setSite] = useState<Site | null>(null);
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [copiedVa, setCopiedVa] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState('GoPay');
  const [qrisReady, setQrisReady] = useState(false);
  const qrisRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let mounted = true;
    const cacheKey = `invigift_checkout_v2_${siteId}`;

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
        method: 'qris',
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
      if (!found && storage.isCloud()) {
        found = await storage.syncSiteByIdFromCloud(siteId);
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

      // Reuse active checkout invoice within expiry window so reloads don't spam Mayar invoices
      try {
        const cachedRaw = window.sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as CheckoutSession;
          const expMs = cached.expiresAt ? Date.parse(cached.expiresAt) : 0;
          if (
            cached.orderId &&
            expMs - Date.now() > 5 * 60 * 1000 &&
            (cached.mode !== 'sandbox' || !cached.redirectUrl)
          ) {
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
            method: 'qris',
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
            if (typedSession.mode !== 'sandbox') {
              window.sessionStorage.setItem(cacheKey, JSON.stringify(typedSession));
            }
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
  const price = session?.amount ?? template?.price ?? 0;
  const originalPrice = template?.originalPrice ?? price;
  const discount =
    template?.discount ?? (originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0);

  const isMayarMode =
    session?.mode === 'mayar_production' || session?.mode === 'mayar_sandbox';
  const isMidtransMode =
    session?.mode === 'midtrans_sandbox' || session?.mode === 'production';
  const isHostedGateway = isMayarMode || isMidtransMode;

  // Render real SVG QRIS when method is qris (Local Sandbox preview mode only)
  useEffect(() => {
    if (method !== 'qris' || !site || isHostedGateway) return;
    let cancelled = false;
    const payload =
      session?.qrisPayload ??
      `https://qris.id/pay?merchant=INVIGIFT_INDONESIA&amount=${price}&inv=${site.id}`;

    import('qr-code-styling').then(({ default: QRCodeStyling }) => {
      if (cancelled || !qrisRef.current) return;
      const qr = new QRCodeStyling({
        width: 184,
        height: 184,
        type: 'svg',
        data: payload,
        dotsOptions: { color: '#141416', type: 'rounded' },
        backgroundOptions: { color: '#FFFFFF' },
        cornersSquareOptions: { type: 'extra-rounded', color: '#B91C47' },
        cornersDotOptions: { color: '#141416' },
      });
      qrisRef.current.innerHTML = '';
      qr.append(qrisRef.current);
      setQrisReady(true);
    });

    return () => {
      cancelled = true;
      if (qrisRef.current) qrisRef.current.innerHTML = '';
    };
  }, [method, site, price, session?.qrisPayload, isHostedGateway]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePay = async () => {
    if (!site) return;
    setErrorMsg(null);
    const orderId = session?.orderId ?? `INV-IGT-${Date.now()}`;

    // 1. Mayar.id Hosted Checkout (QRIS, Virtual Account, E-Wallet, Minimarket, Credit Card)
    if (isMayarMode && session?.redirectUrl) {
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

    // 2. Midtrans Snap fallback checkout
    if (isMidtransMode && session) {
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

    // 3. Built-in Local Sandbox checkout flow
    setLoading(true);
    const paidAt = new Date().toISOString();

    setTimeout(() => {
      storage.savePayment({
        id: orderId,
        siteId: site.id,
        userId: site.userId,
        amount: price,
        method,
        status: 'paid',
        createdAt: paidAt,
        paidAt,
      });
      storage.updatePaymentStatus(orderId, 'paid', paidAt);
      storage.updateSite({ ...site, status: 'published', publishedAt: paidAt });
      router.push(`/success/${siteId}`);
    }, 1200);
  };

  const copyVa = (num: string) => {
    navigator.clipboard.writeText(num).then(() => {
      setCopiedVa(true);
      setTimeout(() => setCopiedVa(false), 2000);
    });
  };

  if (!site) {
    return (
      <div style={{ minHeight: 'calc(100vh - 72px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <div style={{ width: 38, height: 38, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  const vaNumber = session?.virtualAccount ?? '8831081234567890';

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

        {session?.mode === 'sandbox' && (
          <div className={styles.sandboxBanner}>
            {tr(
              'Mode Sandbox Lokal Aktif: Untuk menerima pembayaran uang sungguhan secara otomatis 24 jam via Mayar.id, isi MAYAR_API_KEY di .env.local / Cloudflare Secrets.',
              'Local Sandbox Mode Active: To accept live 24/7 automated payments via Mayar.id, set MAYAR_API_KEY in .env.local / Cloudflare Secrets.'
            )}
          </div>
        )}

        {session?.mode === 'mayar_sandbox' && (
          <div className={styles.sandboxBanner}>
            {tr(
              'Terhubung ke Mayar Sandbox (api.mayar.io): Klik tombol bayar di bawah untuk menguji simulasi pembayaran resmi Mayar tanpa memotong saldo riil.',
              'Connected to Mayar Sandbox (api.mayar.io): Click pay below to test Mayar hosted checkout simulation.'
            )}
          </div>
        )}

        {session?.mode === 'midtrans_sandbox' && (
          <div className={styles.sandboxBanner}>
            {tr(
              'Terhubung ke Midtrans Sandbox: Klik tombol bayar di bawah untuk membuka simulasi pembayaran Midtrans Snap.',
              'Connected to Midtrans Sandbox: Click pay below to open Midtrans Snap simulation.'
            )}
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
                {tr(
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
                className={`${styles.methodCard} ${method === 'qris' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('qris')}
              >
                <QrCode size={18} strokeWidth={1.75} />
                <span>QRIS (Semua E-Wallet &amp; Mobile Banking)</span>
                <span className={styles.methodBadge}>{tr('Instan', 'Instant')}</span>
              </button>

              <button
                type="button"
                className={`${styles.methodCard} ${method === 'bank_transfer' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('bank_transfer')}
              >
                <Building2 size={18} strokeWidth={1.75} />
                <span>{tr('Transfer Virtual Account (BCA / Mandiri / BNI / BRI / BSI)', 'Bank Virtual Account (BCA / Mandiri / BNI / BRI / BSI)')}</span>
              </button>

              <button
                type="button"
                className={`${styles.methodCard} ${method === 'ewallet' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('ewallet')}
              >
                <Wallet size={18} strokeWidth={1.75} />
                <span>{tr('Dompet Digital (GoPay / OVO / DANA / ShopeePay)', 'Digital Wallet (GoPay / OVO / DANA / ShopeePay)')}</span>
              </button>
            </div>

            {!isHostedGateway && method === 'qris' && (
              <div className={styles.qrisBox}>
                <div className={styles.qrisHeader}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#B91C47' }}>QRIS</div>
                    <div style={{ fontSize: '0.72rem', color: '#5A5A64' }}>Simulasi Sandbox</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>{MERCHANT_INFO.brandName.toUpperCase()}</div>
                    <div style={{ fontSize: '0.7rem', color: '#5A5A64' }}>{session?.orderId || site.id}</div>
                  </div>
                </div>

                <div className={styles.qrisCanvas}>
                  {!qrisReady && (
                    <div style={{ width: 28, height: 28, border: '3px solid #E4E4E7', borderTopColor: '#B91C47', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  )}
                  <div ref={qrisRef} style={{ display: qrisReady ? 'flex' : 'none' }} />
                </div>

                <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: '0.25rem' }}>{formatRp(price)}</div>
                <p style={{ fontSize: '0.78rem', color: '#5A5A64', margin: 0 }}>
                  {tr('Pindai kode QR di atas dari GoPay, OVO, DANA, ShopeePay, atau aplikasi m-banking.', 'Scan with GoPay, OVO, DANA, ShopeePay, or any QRIS banking app.')}
                </p>
              </div>
            )}

            {!isHostedGateway && method === 'bank_transfer' && (
              <div className={styles.vaBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  <span>Virtual Account (Sandbox)</span>
                  <span>a.n. {MERCHANT_INFO.brandName}</span>
                </div>
                <div className={styles.vaNumberRow}>
                  <span className={styles.vaNumber}>{vaNumber.replace(/(.{4})/g, '$1 ').trim()}</span>
                  <button
                    type="button"
                    onClick={() => copyVa(vaNumber)}
                    className={`${styles.copyBtn} ${copiedVa ? styles.copyBtnCopied : ''}`}
                  >
                    <Copy size={13} strokeWidth={1.75} />
                    <span>{copiedVa ? tr('Tersalin', 'Copied') : tr('Salin', 'Copy')}</span>
                  </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-caption)', fontWeight: 700 }}>
                  <span>{tr('Nominal pasti:', 'Exact amount:')}</span>
                  <span>{formatRp(price)}</span>
                </div>
              </div>
            )}

            {!isHostedGateway && method === 'ewallet' && (
              <div className={styles.vaBox}>
                <p style={{ fontSize: 'var(--text-caption)', color: 'var(--text-secondary)', margin: 0 }}>
                  {tr('Pilih penyedia dompet digital:', 'Choose your digital wallet provider:')}
                </p>
                <div className={styles.walletGrid}>
                  {['GoPay', 'OVO', 'DANA', 'ShopeePay', 'LinkAja'].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setSelectedWallet(w)}
                      className={`${styles.walletBtn} ${selectedWallet === w ? styles.walletBtnActive : ''}`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <p style={{ fontSize: 'var(--text-tag)', color: 'var(--text-muted)', margin: 0 }}>
                  {tr(`Pembayaran akan diarahkan ke aplikasi ${selectedWallet}.`, `Payment will proceed via ${selectedWallet}.`)}
                </p>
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
                    'Pembayaran diproses aman melalui Midtrans Snap (mendukung QRIS, GoPay, ShopeePay, dan Virtual Account bank utama). Situs otomatis aktif segera setelah pembayaran terkonfirmasi.',
                    'Payments are processed securely via Midtrans Snap (supporting QRIS, GoPay, ShopeePay, and major bank Virtual Accounts). Your site activates automatically once confirmed.'
                  )}
                </p>
              </div>
            )}

            <div className={styles.timerRow}>
              <Clock size={15} strokeWidth={1.75} />
              <span>
                {tr('Selesaikan pembayaran dalam', 'Complete payment within')} <strong>{formatTime(timeLeft)}</strong>
              </span>
            </div>

            <button
              type="button"
              className={styles.btnPay}
              onClick={handlePay}
              disabled={loading || creatingSession || timeLeft === 0 || (!session && Boolean(errorMsg))}
            >
              {loading || creatingSession ? (
                <>
                  <div className={styles.loader} />
                  <span>
                    {creatingSession
                      ? tr('Menyiapkan Tagihan...', 'Preparing Invoice...')
                      : tr('Mengarahkan ke Pembayaran...', 'Redirecting to Checkout...')}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {isMayarMode
                      ? tr(`Bayar Sekarang (${formatRp(price)})`, `Pay Now (${formatRp(price)})`)
                      : isMidtransMode
                      ? tr(`Bayar Sekarang via Midtrans (${formatRp(price)})`, `Pay Now via Midtrans (${formatRp(price)})`)
                      : tr(`Konfirmasi Pembayaran (${formatRp(price)})`, `Confirm Payment (${formatRp(price)})`)}
                  </span>
                  {isMayarMode && <ExternalLink size={15} strokeWidth={1.85} />}
                </>
              )}
            </button>

            <p className={styles.securityNote}>
              <Lock size={13} strokeWidth={1.75} />
              <span>
                {tr(
                  'Transaksi dalam Rupiah (IDR) & tercatat otomatis di Akun Anda.',
                  'Billed in IDR & recorded automatically in your Account.'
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
