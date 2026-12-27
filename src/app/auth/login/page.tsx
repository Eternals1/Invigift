'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import GoogleAuthModal from '@/components/GoogleAuthModal';
import BrandLogo from '@/components/BrandLogo';
import styles from './login.module.css';

function LoginInner() {
  const { user, loading, login, loginWithGoogle, isCloud, language } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/dashboard';

  useEffect(() => {
    if (!loading && user) {
      router.push(nextUrl);
    }
  }, [user, loading, router, nextUrl]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
              ? 'Gagal masuk dengan Google. Silakan coba lagi.'
              : 'Failed to sign in with Google. Please try again.')
        );
      }
      // On success, browser redirects directly to Google OAuth consent screen
    } else {
      setShowGoogleModal(true);
    }
  };

  const t = {
    id: {
      title: 'Masuk ke akun Anda',
      subtitle: 'Lanjutkan mengedit hadiah digital dan kelola QR Code Anda.',
      email: 'Alamat Email',
      password: 'Kata Sandi',
      loginBtn: 'Masuk',
      loading: 'Memproses...',
      forgot: 'Lupa kata sandi?',
      noAccount: 'Belum punya akun?',
      register: 'Daftar akun',
      googleBtn: 'Lanjutkan dengan Google',
      or: 'atau',
    },
    en: {
      title: 'Sign in to your account',
      subtitle: 'Continue customizing digital gifts and managing your QR codes.',
      email: 'Email Address',
      password: 'Password',
      loginBtn: 'Sign In',
      loading: 'Signing in...',
      forgot: 'Forgot password?',
      noAccount: "Don't have an account?",
      register: 'Create account',
      googleBtn: 'Continue with Google',
      or: 'or',
    },
  };

  const texts = t[language];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const result = await login(email.trim(), password);
      if (result.ok) {
        router.push(nextUrl);
      } else {
        setError(result.error || (language === 'id' ? 'Email atau kata sandi tidak valid.' : 'Invalid email or password.'));
      }
    } catch {
      setError(language === 'id' ? 'Gagal masuk. Silakan coba lagi.' : 'Sign in failed. Please try again.');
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
            <label htmlFor="login-email">{texts.email}</label>
            <div className={styles.inputWrapper}>
              <Mail size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="login-email"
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
            <div className={styles.labelRow}>
              <label htmlFor="login-password">{texts.password}</label>
              <Link href="/auth/forgot-password" className={styles.forgotLink}>
                {texts.forgot}
              </Link>
            </div>
            <div className={styles.inputWrapper}>
              <Lock size={16} strokeWidth={1.75} className={styles.icon} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                autoComplete="current-password"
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
          </div>

          <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
            {isSubmitting ? texts.loading : texts.loginBtn}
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
            {texts.noAccount}
            <Link href={`/auth/register${nextUrl !== '/dashboard' ? `?next=${encodeURIComponent(nextUrl)}` : ''}`} className={styles.registerLink}>
              {texts.register}
            </Link>
          </p>
        </div>

        <GoogleAuthModal isOpen={showGoogleModal} onClose={() => setShowGoogleModal(false)} mode="login" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: 'calc(100vh - 72px)', background: 'var(--bg-dark)' }} />}>
      <LoginInner />
    </Suspense>
  );
}
