'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound } from 'lucide-react';

export default function PartnerPortalIndexPage() {
  const router = useRouter();
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code
      .trim()
      .replace(/^https?:\/\/[^/]+\/p\//i, '')
      .replace(/[^a-zA-Z0-9_-]/g, '');
    if (!trimmed) return;
    router.push(`/p/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-dark)',
        color: 'var(--text-primary)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg, 16px)',
          padding: '2rem 1.75rem',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.06)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'var(--primary-soft)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.15rem',
          }}
        >
          <KeyRound size={22} strokeWidth={1.8} />
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.65rem',
            fontWeight: 500,
            marginBottom: '0.55rem',
            color: 'var(--text-primary)',
          }}
        >
          Portal Kartu Digital
        </h1>

        <p
          style={{
            fontSize: 'var(--text-body-sm)',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
            marginBottom: '1.4rem',
          }}
        >
          Silakan buka tautan khusus yang diberikan oleh toko buket atau hadiah Anda, atau
          masukkan kode pesanan di bawah ini.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Masukkan kode pesanan..."
            aria-label="Kode pesanan"
            style={{
              width: '100%',
              padding: '0.78rem 0.95rem',
              borderRadius: 'var(--radius-sm, 10px)',
              border: '1px solid var(--border-strong)',
              background: 'var(--bg-dark)',
              color: 'var(--text-primary)',
              fontSize: 'var(--text-body-sm)',
              textAlign: 'center',
            }}
          />
          <button
            type="submit"
            disabled={!code.trim()}
            className="btn-primary"
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              padding: '0.78rem 1rem',
              opacity: code.trim() ? 1 : 0.55,
            }}
          >
            <span>Buka Halaman Pengisian</span>
            <ArrowRight size={16} strokeWidth={1.85} />
          </button>
        </form>
      </div>
    </div>
  );
}
