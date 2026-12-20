'use client';

import React, { useState, useEffect, use, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Clock, Copy, Lock, QrCode, Wallet } from 'lucide-react';
import styles from './payment.module.css';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { getTemplateById } from '@/data/templates';
import { getDisplaySitePath } from '@/lib/siteUrl';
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
  amount: number;
  mode: 'sandbox' | 'midtrans_sandbox' | 'production';
  isProduction?: boolean;
  qrisPayload?: string;
  virtualAccount?: string;
  snapToken?: string;
  redirectUrl?: string;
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
  const { user, language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [method, setMethod] = useState<PaymentMethod>('qris');
  const [loading, setLoading] = useState(false);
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
    let mounted = true;
    const loadSite = async () => {
      let found = storage.getSiteById(siteId);
      if (!found && storage.isCloud()) {
        found = await storage.syncSiteByIdFromCloud(siteId);
      }
      if (!mounted || !found) return;

      if (found.status === 'published') {
        router.replace(`/success/${siteId}`);
        return;
      }
      setSite(found);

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
          setSession(data as CheckoutSession);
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
      }
    };
    loadSite();
    return () => {
      mounted = false;
    };
  }, [siteId, router, user?.name, user?.email, language]);

  const template = site ? getTemplateById(site.templateId) : null;
  const price = session?.amount ?? template?.price ?? 0;
  const originalPrice = template?.originalPrice ?? price;
  const discount =
    template?.discount ?? (originalPrice > price ? Math.round((1 - price / originalPrice) * 100) : 0);
  const isMidtransMode =
    session?.mode === 'midtrans_sandbox' || session?.mode === 'production';

  // Render real SVG QRIS when method is qris (Sandbox preview mode)
  useEffect(() => {
    if (method !== 'qris' || !site || isMidtransMode) return;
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
  }, [method, site, price, session?.qrisPayload, isMidtransMode]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePay = async () => {
    if (!site) return;
    setErrorMsg(null);
    const orderId = session?.orderId ?? `INV-IGT-${Date.now()}`;

    // Real Midtrans Snap checkout when server key is active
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
                  'Pembayaran gagal diproses oleh Midtrans. Silakan coba lagi.',
                  'Midtrans could not process the payment. Please try again.'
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

    // Built-in Sandbox checkout flow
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
    }, 1400);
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
            <span className={styles.invoiceMeta}>
              Invoice: <strong>{session.orderId}</strong>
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
              'Mode Sandbox Aktif: Tagihan dibuat oleh API server (/api/payments/create) dan dicatat ke tabel payments Supabase. Untuk transaksi uang sungguhan, isi MIDTRANS_SERVER_KEY di .env.local.',
              'Sandbox Mode Active: Invoice is generated server-side (/api/payments/create) and persisted to Supabase payments. Add MIDTRANS_SERVER_KEY in .env.local for live Midtrans settlement.'
            )}
          </div>
        )}

        {session?.mode === 'midtrans_sandbox' && (
          <div className={styles.sandboxBanner}>
            {tr(
              'Terhubung ke Midtrans Sandbox: Klik tombol bayar di bawah untuk membuka halaman pembayaran resmi Midtrans (QRIS, Virtual Account, GoPay/ShopeePay simulasi).',
              'Connected to Midtrans Sandbox: Click the pay button below to open Midtrans Snap checkout (simulated QRIS, Virtual Account, and E-Wallet).'
            )}
          </div>
        )}

        <div className={styles.grid}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{tr('Ringkasan Pesanan', 'Order Summary')}</h2>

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
              <span className={styles.summaryLabel}>{tr('Harga', 'Price')}</span>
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
                <span>{tr('Transfer Virtual Account (BCA / BNI / BRI / Mandiri)', 'Bank Virtual Account (BCA / BNI / BRI / Mandiri)')}</span>
              </button>

              <button
                type="button"
                className={`${styles.methodCard} ${method === 'ewallet' ? styles.methodCardActive : ''}`}
                onClick={() => setMethod('ewallet')}
              >
                <Wallet size={18} strokeWidth={1.75} />
                <span>{tr('Dompet Digital', 'Digital Wallet')}</span>
              </button>
            </div>

            {!isMidtransMode && method === 'qris' && (
              <div className={styles.qrisBox}>
                <div className={styles.qrisHeader}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#B91C47' }}>QRIS</div>
                    <div style={{ fontSize: '0.72rem', color: '#5A5A64' }}>NMID: ID2026INVIGIFT88</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.8rem' }}>INVIGIFT INDONESIA</div>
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
                  {tr('Pindai kode QR di atas dari GoPay, OVO, DANA, ShopeePay, atau BCA Mobile.', 'Scan with GoPay, OVO, DANA, ShopeePay, or any QRIS banking app.')}
                </p>
              </div>
            )}

            {!isMidtransMode && method === 'bank_transfer' && (
              <div className={styles.vaBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-caption)', color: 'var(--text-secondary)' }}>
                  <span>BCA Virtual Account</span>
                  <span>a.n. PT Invigift Digital Indonesia</span>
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

            {!isMidtransMode && method === 'ewallet' && (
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
              disabled={loading || timeLeft === 0 || (!session && Boolean(errorMsg))}
            >
              {loading ? (
                <>
                  <div className={styles.loader} />
                  <span>{tr('Memproses Pembayaran...', 'Processing Payment...')}</span>
                </>
              ) : (
                <span>
                  {isMidtransMode
                    ? tr(`Bayar Sekarang via Midtrans (${formatRp(price)})`, `Pay Now via Midtrans (${formatRp(price)})`)
                    : tr(`Konfirmasi Pembayaran (${formatRp(price)})`, `Confirm Payment (${formatRp(price)})`)}
                </span>
              )}
            </button>

            <p className={styles.securityNote}>
              <Lock size={13} strokeWidth={1.75} />
              <span>{tr('Transaksi tercatat otomatis di halaman Akun & Tagihan Anda.', 'Invoices are saved automatically to your Account & Billing history.')}</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
