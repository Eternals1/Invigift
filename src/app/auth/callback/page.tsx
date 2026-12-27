'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import styles from '../login/login.module.css';

function resolveSafeNext(raw: string | null): string {
  if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return '/dashboard';
}

function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { language } = useAuth();
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const completeOAuth = async () => {
      const oauthError =
        searchParams.get('error_description') || searchParams.get('error');
      if (oauthError) {
        if (active) {
          setErrorMsg(decodeURIComponent(oauthError.replace(/\+/g, ' ')));
        }
        return;
      }

      let storedNext: string | null = null;
      try {
        storedNext = window.sessionStorage.getItem('invigift_oauth_next');
        window.sessionStorage.removeItem('invigift_oauth_next');
      } catch {
        storedNext = null;
      }
      const destination = resolveSafeNext(searchParams.get('next') || storedNext);

      // 1. Check if Supabase auto-detection already established the session
      const { data: initialData } = await supabase.auth.getSession();
      if (initialData.session?.user) {
        if (active) router.replace(destination);
        return;
      }

      // 2. Otherwise exchange PKCE code explicitly
      const code = searchParams.get('code');
      if (code) {
        const { data: exchangeData, error: exchangeErr } =
          await supabase.auth.exchangeCodeForSession(code);
        if (!exchangeErr && exchangeData.session?.user) {
          if (active) router.replace(destination);
          return;
        }
        // Re-check getSession in case detectSessionInUrl exchanged the code concurrently
        const { data: retryData } = await supabase.auth.getSession();
        if (retryData.session?.user) {
          if (active) router.replace(destination);
          return;
        }
        if (active) {
          setErrorMsg(
            exchangeErr?.message ||
              tr(
                'Gagal memverifikasi sesi Google. Silakan coba masuk kembali.',
                'Failed to verify Google session. Please try signing in again.'
              )
          );
        }
        return;
      }

      // 3. Fallback wait briefly for implicit hash session event (e.g., #access_token=...)
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user && active) {
          subscription.unsubscribe();
          router.replace(destination);
        }
      });

      const timer = window.setTimeout(async () => {
        subscription.unsubscribe();
        const { data: finalData } = await supabase.auth.getSession();
        if (!active) return;
        if (finalData.session?.user) {
          router.replace(destination);
        } else {
          setErrorMsg(
            tr(
              'Sesi login Google tidak ditemukan. Silakan ulangi proses masuk.',
              'Google sign-in session was not found. Please try signing in again.'
            )
          );
        }
      }, 3500);

      return () => {
        window.clearTimeout(timer);
        subscription.unsubscribe();
      };
    };

    void completeOAuth();

    return () => {
      active = false;
    };
  }, [router, searchParams, language]);

  return (
    <div className={styles.container}>
      <div className={styles.card} style={{ textAlign: 'center' }}>
        {errorMsg ? (
          <>
            <h1 className={styles.title} style={{ marginBottom: '0.75rem' }}>
              {tr('Login Google Gagal', 'Google Sign-In Failed')}
            </h1>
            <div className={styles.errorBox} role="alert" style={{ marginBottom: '1.25rem' }}>
              {errorMsg}
            </div>
            <Link href="/auth/login" className={styles.submitBtn} style={{ display: 'inline-flex', justifyContent: 'center', width: '100%' }}>
              {tr('Kembali ke Halaman Masuk', 'Back to Sign In')}
            </Link>
          </>
        ) : (
          <div style={{ padding: '1.5rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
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
            <h1 className={styles.title} style={{ fontSize: '1.35rem' }}>
              {tr('Menyelesaikan Masuk dengan Google...', 'Completing Google Sign-In...')}
            </h1>
            <p className={styles.subtitle}>
              {tr('Mohon tunggu sebentar, Anda akan diarahkan otomatis.', 'Please wait a moment while we redirect you.')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className={styles.container}>
          <div style={{ width: 38, height: 38, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      }
    >
      <AuthCallbackInner />
    </Suspense>
  );
}
