'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import styles from './forgot.module.css';

export default function ForgotPasswordPage() {
  const { language, resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  const t = {
    id: {
      title: 'Atur ulang kata sandi',
      subtitle: 'Masukkan alamat email akun Anda. Kami akan mengirimkan tautan resmi untuk membuat kata sandi baru.',
      email: 'Alamat Email',
      sendBtn: 'Kirim Tautan Reset',
      loading: 'Mengirim...',
      success: 'Tautan reset kata sandi telah dikirim ke email Anda. Periksa kotak masuk atau folder spam.',
      back: 'Kembali ke halaman masuk',
    },
    en: {
      title: 'Reset your password',
      subtitle: 'Enter your account email and we will send a secure link to choose a new password.',
      email: 'Email Address',
      sendBtn: 'Send Reset Link',
      loading: 'Sending...',
      success: 'A password reset link has been sent to your email. Please check your inbox or spam folder.',
      back: 'Back to sign in',
    },
  };

  const texts = t[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    const res = await resetPassword(email.trim());
    setIsSubmitting(false);

    if (res.ok) {
      setIsSuccess(true);
    } else {
      setError(res.error || (language === 'id' ? 'Gagal mengirim tautan reset.' : 'Failed to send reset link.'));
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <Link href="/" className={styles.brand} aria-label="Invigift">
            <BrandLogo height={36} />
          </Link>
          <h1 className={styles.title}>{texts.title}</h1>
          {!isSuccess && <p className={styles.subtitle}>{texts.subtitle}</p>}
        </div>

        {isSuccess ? (
          <div className={styles.successBox} role="status">{texts.success}</div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div className={styles.errorBox} role="alert">{error}</div>}

            <div className={styles.inputGroup}>
              <label htmlFor="forgot-email">{texts.email}</label>
              <div className={styles.inputWrapper}>
                <Mail size={16} strokeWidth={1.75} className={styles.icon} />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="nama@email.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
              {isSubmitting ? texts.loading : texts.sendBtn}
            </button>
          </form>
        )}

        <div className={styles.footer}>
          <Link href="/auth/login" className={styles.backLink}>
            <ChevronLeft size={16} strokeWidth={1.75} />
            <span>{texts.back}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
