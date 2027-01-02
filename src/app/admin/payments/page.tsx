'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ExternalLink, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { formatDisplayInvoiceId } from '@/lib/mayar';
import { getPublicSiteUrl } from '@/lib/siteUrl';
import styles from './admin.module.css';

interface AdminPaymentRow {
  id: string;
  siteId: string;
  userId: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | string;
  method: string;
  createdAt: string;
  paidAt: string | null;
  siteSlug: string | null;
  siteTitle: string | null;
  templateId: string | null;
  siteStatus: string | null;
  customerName: string | null;
  customerEmail: string | null;
}

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

export default function AdminPaymentsPage() {
  const { user, loading: authLoading } = useAuth();

  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [filter, setFilter] = useState<'pending' | 'paid' | 'failed' | 'all'>('pending');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  }, []);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Sesi login belum aktif. Silakan masuk terlebih dahulu menggunakan akun admin.');
        setPayments([]);
        return;
      }

      const res = await fetch('/api/admin/payments?status=all', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        payments?: AdminPaymentRow[];
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || `Gagal memuat data (HTTP ${res.status}).`);
        setPayments([]);
        return;
      }

      setPayments(data.payments || []);
    } catch (err) {
      console.error('[AdminPayments] Load error:', err);
      setErrorMsg('Tidak dapat terhubung ke server admin.');
    } finally {
      setLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    fetchPayments();
  }, [authLoading, user, fetchPayments]);

  const handleAction = async (row: AdminPaymentRow, action: 'approve' | 'reject') => {
    setNoticeMsg(null);
    setErrorMsg(null);
    setBusyId(row.id);

    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Sesi login habis. Silakan login ulang.');
        return;
      }

      const res = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          orderId: row.id,
          siteId: row.siteId,
          action,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memperbarui status pesanan.');
        return;
      }

      setNoticeMsg(
        action === 'approve'
          ? `Berhasil ACC ${formatDisplayInvoiceId(row.id)}! Situs pembeli langsung berstatus Terpublikasi.`
          : `Pesanan ${formatDisplayInvoiceId(row.id)} ditandai dibatalkan.`
      );
      await fetchPayments();
    } catch (err) {
      console.error('[AdminPayments] Action error:', err);
      setErrorMsg('Terjadi kesalahan jaringan saat memproses aksi.');
    } finally {
      setBusyId(null);
    }
  };

  const stats = useMemo(() => {
    const pendingCount = payments.filter((p) => p.status === 'pending').length;
    const paidRows = payments.filter((p) => p.status === 'paid');
    const revenue = paidRows.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    return { pendingCount, paidCount: paidRows.length, revenue };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (filter !== 'all' && p.status !== filter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        formatDisplayInvoiceId(p.id).toLowerCase().includes(q) ||
        (p.siteSlug || '').toLowerCase().includes(q) ||
        (p.customerName || '').toLowerCase().includes(q) ||
        (p.customerEmail || '').toLowerCase().includes(q)
      );
    });
  }, [payments, filter, search]);

  if (authLoading) {
    return (
      <div className={styles.page} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div style={{ width: 38, height: 38, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.authCard}>
          <ShieldCheck size={34} strokeWidth={1.75} style={{ color: 'var(--primary)', margin: '0 auto 0.75rem' }} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Panel ACC Pembayaran Admin
          </h1>
          <p style={{ fontSize: 'var(--text-body-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Silakan masuk menggunakan akun admin resmi (<strong>aska.siapa@gmail.com</strong>) untuk menyetujui pembayaran dan mengaktifkan halaman hadiah pembeli.
          </p>
          <Link href="/auth/login?next=/admin/payments" className={styles.authBtn}>
            Masuk sebagai Admin
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrapper}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>Admin ACC Pembayaran</h1>
            <p className={styles.subtitle}>
              Login aktif: <strong>{user.email}</strong> — ketuk ACC setelah transfer pembeli masuk.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <Link href="/admin/partners" className={styles.refreshBtn}>
              <span>Kelola Mitra B2B</span>
            </Link>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={fetchPayments}
              disabled={loading}
            >
              <RefreshCw size={15} strokeWidth={1.85} />
              <span>{loading ? 'Memuat...' : 'Segarkan'}</span>
            </button>
          </div>
        </header>

        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Menunggu ACC</div>
            <div className={styles.statValue}>{stats.pendingCount}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Sudah Lunas</div>
            <div className={styles.statValue}>{stats.paidCount}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Total Lunas</div>
            <div className={styles.statValue}>{formatRp(stats.revenue)}</div>
          </div>
        </div>

        {errorMsg && <div className={`${styles.alertBox} ${styles.alertError}`}>{errorMsg}</div>}
        {noticeMsg && <div className={`${styles.alertBox} ${styles.alertSuccess}`}>{noticeMsg}</div>}

        <div className={styles.controls}>
          <div className={styles.tabs}>
            {(
              [
                { key: 'pending', label: `Menunggu ACC (${stats.pendingCount})` },
                { key: 'paid', label: `Lunas (${stats.paidCount})` },
                { key: 'failed', label: 'Dibatalkan' },
                { key: 'all', label: 'Semua' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                className={`${styles.tabBtn} ${filter === t.key ? styles.tabBtnActive : ''}`}
                onClick={() => setFilter(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className={styles.searchInput}
            placeholder="Cari Invoice, slug, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className={styles.emptyCard}>Memuat daftar pesanan...</div>
        ) : filtered.length === 0 ? (
          <div className={styles.emptyCard}>
            {filter === 'pending'
              ? 'Belum ada pesanan baru yang menunggu ACC.'
              : 'Tidak ada data pesanan pada filter ini.'}
          </div>
        ) : (
          <div className={styles.list}>
            {filtered.map((row) => {
              const isBusy = busyId === row.id;
              const badgeClass =
                row.status === 'paid'
                  ? styles.badgePaid
                  : row.status === 'failed'
                  ? styles.badgeFailed
                  : styles.badgePending;
              const badgeLabel =
                row.status === 'paid'
                  ? 'Lunas & Aktif'
                  : row.status === 'failed'
                  ? 'Dibatalkan'
                  : 'Menunggu ACC';

              return (
                <article key={row.id} className={styles.orderCard}>
                  <div className={styles.orderTop}>
                    <div>
                      <div className={styles.invoiceId}>{formatDisplayInvoiceId(row.id)}</div>
                      <div className={styles.orderDate}>
                        {new Date(row.createdAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </div>
                    </div>
                    <span className={`${styles.badge} ${badgeClass}`}>{badgeLabel}</span>
                  </div>

                  <div className={styles.metaGrid}>
                    <div>
                      <span className={styles.metaLabel}>Nominal</span>
                      <span className={styles.metaValue}>{formatRp(row.amount)}</span>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Pembeli</span>
                      <span className={styles.metaValue}>
                        {row.customerName || '-'} {row.customerEmail ? `(${row.customerEmail})` : ''}
                      </span>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Template &amp; Slug</span>
                      <span className={styles.metaValue}>
                        {row.templateId || '-'} {row.siteSlug ? `• /s/${row.siteSlug}` : ''}
                      </span>
                    </div>
                    <div>
                      <span className={styles.metaLabel}>Status Situs</span>
                      <span className={styles.metaValue}>{row.siteStatus || '-'}</span>
                    </div>
                  </div>

                  <div className={styles.actions}>
                    {row.status !== 'paid' && (
                      <button
                        type="button"
                        className={styles.btnApprove}
                        disabled={isBusy}
                        onClick={() => handleAction(row, 'approve')}
                      >
                        <CheckCircle2 size={16} strokeWidth={2} />
                        <span>{isBusy ? 'Memproses...' : 'ACC & Aktifkan Situs'}</span>
                      </button>
                    )}

                    {row.status === 'pending' && (
                      <button
                        type="button"
                        className={styles.btnReject}
                        disabled={isBusy}
                        onClick={() => handleAction(row, 'reject')}
                      >
                        <XCircle size={15} strokeWidth={2} />
                        <span>Tolak</span>
                      </button>
                    )}

                    {row.siteSlug && row.status === 'paid' && (
                      <a
                        href={getPublicSiteUrl(row.siteSlug)}
                        target="_blank"
                        rel="noreferrer"
                        className={styles.btnLink}
                      >
                        <ExternalLink size={14} strokeWidth={1.85} />
                        <span>Buka Halaman Kado</span>
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
