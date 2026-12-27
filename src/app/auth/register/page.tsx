'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import GoogleAuthModal from '@/components/GoogleAuthModal';
import BrandLogo from '@/components/BrandLogo';
import styles from './register.module.css';

function RegisterInner() {
  const { user, loading, register, loginWithGoogle, isCloud, language } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/catalog';

  useEffect(() => {
    if (!loading && user) {
      router.push(nextUrl);
    }
  }, [user, loading, router, nextUrl]);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);

  const handleGoogleClick = async () => {
    setError('');
    if (isCloud) {
      setIsGoogleLoading(true);
      const res = await loginWithGoogle({ nextUrl });
      if (!res.ok) {
        setIsGoogleLoading(false);
        setError(
          res.error ||
            (language === 'id'
              ? 'Gagal mendaftar dengan Google. Silakan coba lagi.'
              : 'Failed to sign up with Google. Please try again.')
        );
      }
      // On success, browser redirects directly to Google OAuth consent screen
    } else {
      setShowGoogleModal(true);
    }
  };

  const t = {
    id: {
      title: 'Buat akun Invigift',
      subtitle: 'Simpan draf hadiah digital, kelola tautan, dan unduh QR Code kapan saja.',
      name: 'Nama Lengkap',
      email: 'Alamat Email',
      password: 'Kata Sandi',
      confirmPass: 'Konfirmasi Kata Sandi',
      registerBtn: 'Buat Akun',
      loading: 'Memproses...',
      hasAccount: 'Sudah punya akun?',
      login: 'Masuk',
      errorMatch: 'Konfirmasi kata sandi tidak cocok.',
      errorLength: 'Kata sandi minimal 6 karakter.',
      googleBtn: 'Daftar dengan Google',
      or: 'atau',
    },
    en: {
      title: 'Create an Invigift account',
      subtitle: 'Save gift drafts, manage links, and re-download QR codes anytime.',
      name: 'Full Name',
      email: 'Email Address',
      password: 'Password',
      confirmPass: 'Confirm Password',
      registerBtn: 'Create Account',
      loading: 'Creating account...',
      hasAccount: 'Already have an account?',
      login: 'Sign In',
      errorMatch: 'Passwords do not match.',
      errorLength: 'Password must be at least 6 characters.',
      googleBtn: 'Sign up with Google',
      or: 'or',
    },
  };

  const texts = t[language];

  const getPasswordStrength = () => {
    if (!password) return 0;
    let score = 0;
    if (password.length >= 6) score += 33;
    if (password.length >= 9) score += 33;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 34;
    return score;
  };

  const strength = getPasswordStrength();
  const strengthColor =
    strength > 66 ? 'var(--success)' : strength > 33 ? 'var(--warning)' : 'var(--error)';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError(texts.errorLength);
      return;
    }
    if (password !== confirmPassword) {
      setError(texts.errorMatch);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register(name.trim(), email.trim(), password);
      if (result.ok) {
        router.push(nextUrl);
      } else {
        setError(result.error || (language === 'id' ? 'Pendaftaran gagal.' : 'Registration failed.'));
      }
    } catch {
      setError(language === 'id' ? 'Terjadi kesalahan saat mendaftar.' : 'An error occurred during registration.');
    } finally {
      setIsSubmitting(false);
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
          <p className={styles.subtitle}>{texts.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <div className={styles.errorBox} role="alert">{error}</div>}

          <div className={styles.inputGroup}>
            <label htmlFor="reg-name">{texts.name}</label>
            <div className={styles.inputWrapper}>
              <UserIcon size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="reg-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Nama lengkap Anda"
                autoComplete="name"
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="reg-email">{texts.email}</label>
            <div className={styles.inputWrapper}>
              <Mail size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="nama@email.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="reg-pass">{texts.password}</label>
            <div className={styles.inputWrapper}>
              <Lock size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="reg-pass"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Min. 6 karakter"
                autoComplete="new-password"
              />
              <button
                type="button"
                className={styles.toggleBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
              </button>
            </div>
            {password && (
              <div className={styles.strengthBar}>
                <div className={styles.strengthFill} style={{ width: `${strength}%`, backgroundColor: strengthColor }} />
              </div>
            )}
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="reg-confirm">{texts.confirmPass}</label>
            <div className={styles.inputWrapper}>
              <Lock size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Ulangi kata sandi"
                autoComplete="new-password"
              />
            </div>
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
            {isSubmitting ? texts.loading : texts.registerBtn}
          </button>
        </form>

        <div className={styles.divider}>{texts.or}</div>

        <button
          type="button"
          className={styles.googleBtn}
          onClick={handleGoogleClick}
          disabled={isGoogleLoading || isSubmitting}
        >
          <svg className={styles.googleIcon} viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          <span>
            {isGoogleLoading
              ? language === 'id'
                ? 'Menghubungkan ke Google...'
                : 'Connecting to Google...'
              : texts.googleBtn}
          </span>
        </button>

        <div className={styles.footer}>
          <p>
            {texts.hasAccount}
            <Link href="/auth/login" className={styles.loginLink}>{texts.login}</Link>
          </p>
        </div>

        <GoogleAuthModal isOpen={showGoogleModal} onClose={() => setShowGoogleModal(false)} mode="register" />
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: 'calc(100vh - 72px)', background: 'var(--bg-dark)' }} />}>
      <RegisterInner />
    </Suspense>
  );
}
