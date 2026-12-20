'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import styles from '../forgot-password/forgot.module.css';

export default function ResetPasswordPage() {
  const { language, updatePassword } = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError(tr('Kata sandi baru minimal 6 karakter.', 'New password must be at least 6 characters.'));
      return;
    }
    if (password !== confirm) {
      setError(tr('Konfirmasi kata sandi tidak cocok.', 'Passwords do not match.'));
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);

    if (res.ok) {
      setDone(true);
      setTimeout(() => router.push('/dashboard'), 1800);
    } else {
      setError(res.error || tr('Gagal memperbarui kata sandi.', 'Failed to update password.'));
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Link href="/" className={styles.brand} aria-label="Invigift">
            <BrandLogo height={36} />
          </Link>
          <h1 className={styles.title}>{tr('Buat kata sandi baru', 'Choose a new password')}</h1>
          <p className={styles.subtitle}>
            {tr(
              'Masukkan kata sandi baru Anda untuk mengamankan kembali akun Invigift.',
              'Enter your new password below to regain access to your Invigift account.'
            )}
          </p>
        </div>

        {done ? (
          <div className={styles.successBox} role="status">
            {tr('Kata sandi berhasil diperbarui. Mengalihkan ke Dasbor...', 'Password updated successfully. Redirecting to Dashboard...')}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div className={styles.errorBox} role="alert">{error}</div>}

            <div className={styles.inputGroup}>
              <label htmlFor="new-pass">{tr('Kata Sandi Baru', 'New Password')}</label>
              <div className={styles.inputWrapper}>
                <Lock size={16} strokeWidth={1.75} className={styles.icon} />
                <input
                  id="new-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Min. 6 karakter"
                />
              </div>
            </div>

            <div className={styles.inputGroup}>
              <label htmlFor="confirm-new-pass">{tr('Konfirmasi Kata Sandi', 'Confirm New Password')}</label>
              <div className={styles.inputWrapper}>
                <Lock size={16} strokeWidth={1.75} className={styles.icon} />
                <input
                  id="confirm-new-pass"
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Ulangi kata sandi baru"
                />
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {submitting ? tr('Menyimpan...', 'Saving...') : tr('Simpan Kata Sandi Baru', 'Save New Password')}
            </button>
          </form>
        )}

        <div className={styles.footer}>
          <Link href="/auth/login" className={styles.backLink}>
            <ChevronLeft size={16} strokeWidth={1.75} />
            <span>{tr('Kembali ke halaman masuk', 'Back to sign in')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
