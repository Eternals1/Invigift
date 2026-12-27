'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { formatDisplayInvoiceId } from '@/lib/mayar';
import type { Language, Payment } from '@/types';
import styles from './profile.module.css';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(n);

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, language, updateProfile, updatePassword } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [name, setName] = useState('');
  const [prefLang, setPrefLang] = useState<Language>('id');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [payments, setPayments] = useState<Payment[]>([]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth/login?next=/profile');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPrefLang(user.language || language);
    setPayments(storage.getUserPayments(user.id));

    if (storage.isCloud()) {
      storage.syncUserPaymentsFromCloud(user.id).then((list) => {
        if (list) setPayments(list);
      });
    }
  }, [user, language]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    const res = await updateProfile(name, prefLang);
    setProfileSaving(false);
    if (res.ok) {
      setProfileMsg({ type: 'ok', text: tr('Profil berhasil diperbarui.', 'Profile updated successfully.') });
    } else {
      setProfileMsg({ type: 'err', text: res.error || tr('Gagal memperbarui profil.', 'Failed to update profile.') });
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (newPassword.length < 6) {
      setPassMsg({ type: 'err', text: tr('Kata sandi minimal 6 karakter.', 'Password must be at least 6 characters.') });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ type: 'err', text: tr('Konfirmasi kata sandi tidak cocok.', 'Passwords do not match.') });
      return;
    }

    setPassSaving(true);
    const res = await updatePassword(newPassword);
    setPassSaving(false);
    if (res.ok) {
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg({ type: 'ok', text: tr('Kata sandi berhasil diperbarui.', 'Password updated successfully.') });
    } else {
      setPassMsg({ type: 'err', text: res.error || tr('Gagal memperbarui kata sandi.', 'Failed to update password.') });
    }
  };

  if (loading || !user) {
    return (
      <div style={{ minHeight: 'calc(100vh - 72px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <h1 className={styles.title}>{tr('Akun & Riwayat Tagihan', 'Account & Billing History')}</h1>
          <p className={styles.subtitle}>
            {tr(
              'Kelola informasi profil, keamanan kata sandi, serta daftar invoice transaksi Anda.',
              'Manage your profile details, password security, and completed payment invoices.'
            )}
          </p>
        </header>

        <div className={styles.grid}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{tr('Informasi Profil', 'Profile Information')}</h2>
            <form onSubmit={handleProfileSubmit} className={styles.form}>
              {profileMsg && (
                <div className={profileMsg.type === 'ok' ? styles.noticeSuccess : styles.noticeError}>
                  {profileMsg.text}
                </div>
              )}

              <div className={styles.field}>
                <label htmlFor="profile-email">{tr('Alamat Email', 'Email Address')}</label>
                <input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  readOnly
                  className={styles.readOnlyInput}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="profile-name">{tr('Nama Lengkap', 'Full Name')}</label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="profile-lang">{tr('Bahasa Antarmuka', 'Interface Language')}</label>
                <select
                  id="profile-lang"
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as Language)}
                >
                  <option value="id">Bahasa Indonesia</option>
                  <option value="en">English</option>
                </select>
              </div>

              <button type="submit" className={styles.btnPrimary} disabled={profileSaving}>
                {profileSaving ? tr('Menyimpan...', 'Saving...') : tr('Simpan Perubahan', 'Save Changes')}
              </button>
            </form>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{tr('Ubah Kata Sandi', 'Change Password')}</h2>
            <form onSubmit={handlePasswordSubmit} className={styles.form}>
              {passMsg && (
                <div className={passMsg.type === 'ok' ? styles.noticeSuccess : styles.noticeError}>
                  {passMsg.text}
                </div>
              )}

              <div className={styles.field}>
                <label htmlFor="profile-new-pass">{tr('Kata Sandi Baru', 'New Password')}</label>
                <input
                  id="profile-new-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Min. 6 karakter"
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="profile-confirm-pass">{tr('Konfirmasi Kata Sandi Baru', 'Confirm New Password')}</label>
                <input
                  id="profile-confirm-pass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Ulangi kata sandi baru"
                />
              </div>

              <button type="submit" className={styles.btnPrimary} disabled={passSaving}>
                {passSaving ? tr('Memperbarui...', 'Updating...') : tr('Perbarui Kata Sandi', 'Update Password')}
              </button>
            </form>
          </section>
        </div>

        <section className={styles.tableCard}>
          <div className={styles.tableHeader}>
            <h2 className={styles.tableTitle}>{tr('Riwayat Transaksi & Invoice', 'Transaction & Invoice History')}</h2>
            <span style={{ fontSize: 'var(--text-caption)', color: 'var(--text-muted)' }}>
              {payments.length} {tr('transaksi', 'transactions')}
            </span>
          </div>

          {payments.length === 0 ? (
            <div className={styles.emptyRow}>
              {tr(
                'Belum ada riwayat transaksi. Transaksi pembayaran Anda akan otomatis tercatat di sini.',
                'No payment records yet. Completed orders will appear here automatically.'
              )}
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{tr('Nomor Invoice', 'Invoice ID')}</th>
                    <th>{tr('Tanggal', 'Date')}</th>
                    <th>{tr('Metode', 'Method')}</th>
                    <th>{tr('Nominal', 'Amount')}</th>
                    <th>{tr('Status', 'Status')}</th>
                    <th>{tr('Aksi', 'Action')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }} title={p.id}>
                        {formatDisplayInvoiceId(p.id)}
                      </td>
                      <td>{new Date(p.paidAt || p.createdAt).toLocaleDateString('id-ID')}</td>
                      <td style={{ textTransform: 'uppercase' }}>{p.method}</td>
                      <td style={{ fontWeight: 700 }}>{formatRp(p.amount)}</td>
                      <td>
                        <span className={p.status === 'paid' ? styles.badgePaid : styles.badgePending}>
                          {p.status === 'paid' ? tr('Lunas', 'Paid') : tr('Menunggu', 'Pending')}
                        </span>
                      </td>
                      <td>
                        <Link
                          href={p.status === 'paid' ? `/success/${p.siteId}` : `/payment/${p.siteId}`}
                          className={styles.invoiceLink}
                        >
                          {p.status === 'paid' ? tr('Lihat QR & Link', 'View QR & Link') : tr('Lanjut Bayar', 'Pay Now')}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
