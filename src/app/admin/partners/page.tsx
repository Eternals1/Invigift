'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Gift,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import styles from '../payments/admin.module.css';

interface AdminPartnerRow {
  id: string;
  email: string;
  userId?: string | null;
  slug: string;
  shopName: string;
  whatsapp: string;
  partnerPrice: number;
  freeCredits: number;
  isActive: boolean;
  notes: string;
  createdAt: string;
  totalOrders?: number;
  publishedSites?: number;
}

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

export default function AdminPartnersPage() {
  const { user, loading: authLoading } = useAuth();

  const [partners, setPartners] = useState<AdminPartnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string>('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  const [slug, setSlug] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [partnerPrice, setPartnerPrice] = useState<number>(22000);
  const [freeCredits, setFreeCredits] = useState<number>(2);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [notes, setNotes] = useState('');

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || null;
  }, []);

  const fetchPartners = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Sesi login belum aktif. Masuk menggunakan akun admin terlebih dahulu.');
        setPartners([]);
        return;
      }

      const res = await fetch('/api/admin/partners', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        partners?: AdminPartnerRow[];
        error?: string;
      };

      if (!res.ok) {
        setErrorMsg(data.error || `Gagal memuat mitra (HTTP ${res.status}).`);
        setPartners([]);
        return;
      }

      setPartners(data.partners || []);
    } catch (err) {
      console.error('[AdminPartners] Fetch error:', err);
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
    fetchPartners();
  }, [authLoading, user, fetchPartners]);

  const resetForm = () => {
    setEditingId('');
    setEmail('');
    setShopName('');
    setSlug('');
    setWhatsapp('');
    setPartnerPrice(22000);
    setFreeCredits(2);
    setIsActive(true);
    setNotes('');
  };

  const applyAuliaPreset = () => {
    setEditingId('');
    setShopName('Aulia Flogift');
    setSlug('auliaflogift');
    setPartnerPrice(22000);
    setFreeCredits(2);
    setIsActive(true);
    setNotes('Founding Partner - Toko Buket Bunga Pertama');
    setNoticeMsg(
      'Preset Aulia Flogift terisi. Tinggal masukkan alamat email Google milik Kakak Aulia Flogift lalu klik Simpan Mitra.'
    );
  };

  const startEdit = (row: AdminPartnerRow) => {
    setEditingId(row.id);
    setEmail(row.email);
    setShopName(row.shopName);
    setSlug(row.slug);
    setWhatsapp(row.whatsapp || '');
    setPartnerPrice(row.partnerPrice);
    setFreeCredits(row.freeCredits);
    setIsActive(row.isActive);
    setNotes(row.notes || '');
    setNoticeMsg(null);
    setErrorMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setNoticeMsg(null);

    try {
      const token = await getAccessToken();
      if (!token) {
        setErrorMsg('Sesi login habis. Silakan login ulang.');
        return;
      }

      const autoSlug =
        slug.trim() ||
        shopName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');

      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: editingId,
          email: email.trim().toLowerCase(),
          shopName: shopName.trim(),
          slug: autoSlug,
          whatsapp: whatsapp.trim(),
          partnerPrice: Number(partnerPrice) || 22000,
          freeCredits: Number(freeCredits) || 0,
          isActive,
          notes: notes.trim(),
        }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan data mitra.');
        return;
      }

      setNoticeMsg(
        `Mitra "${shopName.trim()}" (${email.trim().toLowerCase()}) berhasil disimpan! Saat mitra login dengan email tersebut, panel mitra otomatis aktif.`
      );
      resetForm();
      await fetchPartners();
    } catch (err) {
      console.error('[AdminPartners] Save error:', err);
      setErrorMsg('Gagal menyimpan data mitra.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddCredit = async (row: AdminPartnerRow, delta: number) => {
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const nextCredits = Math.max(0, (row.freeCredits || 0) + delta);

      const res = await fetch('/api/admin/partners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: row.id,
          email: row.email,
          shopName: row.shopName,
          slug: row.slug,
          whatsapp: row.whatsapp,
          partnerPrice: row.partnerPrice,
          freeCredits: nextCredits,
          isActive: row.isActive,
          notes: row.notes,
        }),
      });

      if (res.ok) {
        setNoticeMsg(`Kuota gratis ${row.shopName} diperbarui menjadi ${nextCredits} slot.`);
        await fetchPartners();
      }
    } catch {
      setErrorMsg('Gagal memperbarui kuota gratis.');
    }
  };

  const handleDelete = async (row: AdminPartnerRow) => {
    if (!window.confirm(`Hapus status mitra untuk ${row.shopName} (${row.email})?`)) {
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch(`/api/admin/partners?id=${encodeURIComponent(row.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setNoticeMsg(`Mitra ${row.shopName} berhasil dihapus.`);
        await fetchPartners();
      }
    } catch {
      setErrorMsg('Gagal menghapus mitra.');
    }
  };

  if (authLoading) {
    return (
      <div className={styles.page} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <div
          style={{
            width: 38,
            height: 38,
            border: '3px solid var(--border)',
            borderTopColor: 'var(--primary)',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.page}>
        <div className={styles.authCard}>
          <ShieldCheck size={34} strokeWidth={1.75} style={{ color: 'var(--primary)', margin: '0 auto 0.75rem' }} />
          <h1 style={{ fontSize: '1.35rem', fontWeight: 700, marginBottom: '0.5rem' }}>
            Panel Mitra B2B Admin
          </h1>
          <p style={{ fontSize: 'var(--text-body-sm)', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            Masuk menggunakan akun admin resmi untuk mendaftarkan toko buket mitra, mengatur harga khusus, dan memberikan kuota gratis.
          </p>
          <Link href="/auth/login?next=/admin/partners" className={styles.authBtn}>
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
            <h1 className={styles.title}>Manajemen Mitra B2B (Florist & Gift Shop)</h1>
            <p className={styles.subtitle}>
              Daftarkan email Google mitra agar otomatis mendapat Harga Mitra, Kuota Trial Gratis, dan Fitur Link Customer White-Label.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <Link href="/admin/payments" className={styles.refreshBtn}>
              <span>Ke ACC Pembayaran</span>
            </Link>
            <button
              type="button"
              className={styles.refreshBtn}
              onClick={fetchPartners}
              disabled={loading}
            >
              <RefreshCw size={15} strokeWidth={1.85} />
              <span>{loading ? 'Memuat...' : 'Segarkan'}</span>
            </button>
          </div>
        </header>

        {errorMsg && <div className={`${styles.alertBox} ${styles.alertError}`}>{errorMsg}</div>}
        {noticeMsg && <div className={`${styles.alertBox} ${styles.alertSuccess}`}>{noticeMsg}</div>}

        {/* Form Tambah / Edit Mitra */}
        <section
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            padding: '1.35rem 1.4rem',
            marginBottom: '1.75rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              marginBottom: '1.1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
              <Store size={18} strokeWidth={1.85} style={{ color: 'var(--primary)' }} />
              <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                {editingId ? 'Edit Data Mitra' : 'Daftarkan Mitra Baru'}
              </h2>
            </div>

            {!editingId && (
              <button
                type="button"
                onClick={applyAuliaPreset}
                className={styles.refreshBtn}
                style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
              >
                <Plus size={14} strokeWidth={1.9} />
                <span>Isi Cepat: Aulia Flogift</span>
              </button>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '0.9rem',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Email Google Mitra *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contoh: auliaflogift@gmail.com"
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Nama Toko Mitra *
              </label>
              <input
                type="text"
                required
                value={shopName}
                onChange={(e) => {
                  setShopName(e.target.value);
                  if (!editingId) {
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-+|-+$/g, '')
                    );
                  }
                }}
                placeholder="Aulia Flogift"
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Kode/Slug Mitra *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="auliaflogift"
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                No. WhatsApp Toko (Opsional)
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="6281234567890"
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Harga Modal Mitra (Rp) *
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                required
                value={partnerPrice}
                onChange={(e) => setPartnerPrice(Number(e.target.value))}
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Kuota Gratis / Trial (Slot)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={freeCredits}
                onChange={(e) => setFreeCredits(Number(e.target.value))}
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 600, marginBottom: '0.32rem', color: 'var(--text-secondary)' }}>
                Catatan Internal (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Founding Partner - IG @auliaflogift"
                className={styles.searchInput}
                style={{ maxWidth: '100%', width: '100%' }}
              />
            </div>

            <div
              style={{
                gridColumn: '1 / -1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginTop: '0.25rem',
              }}
            >
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>Status Mitra Aktif</span>
              </label>

              <div style={{ display: 'flex', gap: '0.6rem' }}>
                {editingId && (
                  <button type="button" onClick={resetForm} className={styles.refreshBtn}>
                    Batal Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary"
                  style={{ padding: '0.62rem 1.25rem', fontSize: '0.84rem' }}
                >
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Mitra'}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Daftar Mitra */}
        <section>
          <h2 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.85rem' }}>
            Daftar Mitra Terdaftar ({partners.length})
          </h2>

          {loading ? (
            <div className={styles.emptyCard}>Memuat daftar mitra...</div>
          ) : partners.length === 0 ? (
            <div className={styles.emptyCard}>
              Belum ada mitra terdaftar. Klik tombol <strong>Isi Cepat: Aulia Flogift</strong> di atas untuk mendaftarkan toko pertama Anda.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {partners.map((row) => (
                <article
                  key={row.id}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1.1rem 1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem',
                  }}
                >
                  <div style={{ minWidth: 240, flex: '1 1 300px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.28rem' }}>
                      <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                        {row.shopName}
                      </strong>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          padding: '0.18rem 0.55rem',
                          borderRadius: 999,
                          background: row.isActive ? 'var(--secondary-soft)' : 'var(--error-soft)',
                          color: row.isActive ? 'var(--success, #16a34a)' : 'var(--error)',
                        }}
                      >
                        {row.isActive ? 'MITRA AKTIF' : 'NONAKTIF'}
                      </span>
                      {row.userId ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            fontSize: '0.72rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <CheckCircle2 size={13} strokeWidth={2} />
                          Akun Terhubung
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          Menunggu Login Pertama
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', margin: '0 0 0.35rem' }}>
                      Email: <strong>{row.email}</strong> · Kode: <code>{row.slug}</code>
                      {row.whatsapp ? ` · WA: ${row.whatsapp}` : ''}
                    </p>

                    <div style={{ display: 'flex', gap: '1.1rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      <span>
                        Harga Mitra: <strong style={{ color: 'var(--primary)' }}>{formatRp(row.partnerPrice)}</strong>
                      </span>
                      <span>
                        Sisa Kuota Gratis: <strong>{row.freeCredits} slot</strong>
                      </span>
                      <span>
                        Link Customer: <strong>{row.totalOrders ?? 0}</strong>
                      </span>
                      <span>
                        Situs Aktif: <strong>{row.publishedSites ?? 0}</strong>
                      </span>
                    </div>

                    {row.notes && (
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginBottom: 0 }}>
                        Catatan: {row.notes}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleQuickAddCredit(row, 1)}
                      className={styles.refreshBtn}
                      style={{ padding: '0.48rem 0.78rem', fontSize: '0.76rem' }}
                      title="Tambah 1 Kuota Gratis"
                    >
                      <Gift size={14} strokeWidth={1.85} />
                      <span>+1 Kuota</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(row)}
                      className={styles.refreshBtn}
                      style={{ padding: '0.48rem 0.78rem', fontSize: '0.76rem' }}
                    >
                      <Pencil size={14} strokeWidth={1.85} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(row)}
                      className={styles.refreshBtn}
                      style={{
                        padding: '0.48rem 0.78rem',
                        fontSize: '0.76rem',
                        color: 'var(--error)',
                        borderColor: 'var(--border)',
                      }}
                    >
                      <Trash2 size={14} strokeWidth={1.85} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
