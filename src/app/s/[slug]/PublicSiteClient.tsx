'use client';

import React, { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import * as storage from '@/lib/storage';
import { fetchCustomerOrderByToken } from '@/lib/partners';
import { isPartnerPortalHost } from '@/lib/siteUrl';
import { PhotoFramesProvider, type PhotoFrame } from '@/components/CanvasEditable';
import type { Site } from '@/types';
import SakuraGift from './templates/SakuraGift';
import VelvetLetter from './templates/VelvetLetter';
import SageLily from './templates/SageLily';
import MidnightLantern from './templates/MidnightLantern';
import GoldenOdyssey from './templates/GoldenOdyssey';
import LaPetiteFleuriste from './templates/LaPetiteFleuriste';

function PublicSiteInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const isPreview = searchParams.get('preview') === '1';
  const partnerToken = (searchParams.get('partnerToken') || '').trim();
  const { user, loading: authLoading } = useAuth();

  const [site, setSite] = useState<Site | null>(null);
  const [tokenPreviewVerified, setTokenPreviewVerified] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [isWhiteLabelHost, setIsWhiteLabelHost] = useState(false);

  useEffect(() => {
    setIsWhiteLabelHost(isPartnerPortalHost() || Boolean(partnerToken));
  }, [partnerToken]);

  useEffect(() => {
    let mounted = true;
    const loadSite = async () => {
      if (isPreview && partnerToken) {
        const orderPayload = await fetchCustomerOrderByToken(partnerToken);
        if (mounted && orderPayload?.site && orderPayload.site.slug === slug) {
          setSite(orderPayload.site);
          setTokenPreviewVerified(true);
          setPageLoading(false);
          return;
        }
      }

      const found = storage.getSiteBySlug(slug);
      if (found) {
        if (!isPreview && found.status === 'published') {
          storage.incrementSiteViews(found);
        }
        setSite(found);
        setPageLoading(false);
      }
      if (storage.isCloud()) {
        const cloudSite = await storage.syncSiteBySlugFromCloud(slug);
        if (mounted && cloudSite) {
          if (!found && !isPreview && cloudSite.status === 'published') {
            storage.incrementSiteViews(cloudSite);
          }
          setSite(cloudSite);
        }
      }
      if (mounted) setPageLoading(false);
    };
    loadSite();
    return () => {
      mounted = false;
    };
  }, [slug, isPreview, partnerToken]);

  useEffect(() => {
    if (!site) return;
    const fontsInUse = new Set<string>();
    if (site.font) fontsInUse.add(site.font);
    if (site.templateId === 'velvet-letter' || site.templateId === 'sage-lily') {
      fontsInUse.add('Cormorant Garamond');
      fontsInUse.add('Great Vibes');
    }
    if (site.templateId === 'golden-odyssey') {
      fontsInUse.add('Cinzel');
      fontsInUse.add('Cormorant Garamond');
    }
    if (site.templateId === 'la-petite-fleuriste') {
      fontsInUse.add('Cormorant Garamond');
      fontsInUse.add('Lora');
    }
    const customFonts = (site.customization?.fieldFonts ?? {}) as Record<string, string>;
    Object.values(customFonts).forEach((f) => {
      if (typeof f === 'string' && f.trim()) fontsInUse.add(f.trim());
    });

    const familyParams = Array.from(fontsInUse)
      .filter(
        (f) =>
          !['serif', 'sans-serif', 'monospace', 'Gilroy', 'Outfit', 'Adelora', 'Orange Avenue', 'Activists'].includes(f)
      )
      .map(
        (f) =>
          `family=${encodeURIComponent(f).replace(/%20/g, '+')}:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400`
      )
      .join('&');

    if (!familyParams) return;

    const id = 'site-font-link';
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href = `https://fonts.googleapis.com/css2?${familyParams}&display=swap`;
  }, [site]);

  if (pageLoading || (isPreview && !partnerToken && authLoading)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }

  if (!site) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-dark)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
        <p style={{ fontSize: 'var(--text-caption)', fontWeight: 700, color: 'var(--primary)', marginBottom: '0.5rem' }}>404</p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 500, marginBottom: '0.65rem' }}>
          Halaman tidak ditemukan
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-body-sm)', maxWidth: 420, marginBottom: '1.75rem' }}>
          Tautan halaman digital ini belum diaktifkan atau telah dihapus.
        </p>
        {!isWhiteLabelHost && (
          <Link href="/" className="btn-primary">
            Kembali ke Beranda
          </Link>
        )}
      </div>
    );
  }

  // Strict paywall gate: unpublished sites can ONLY be previewed by the authenticated site owner or verified partnerToken holder
  const isOwnerPreview = Boolean(
    isPreview && ((user && user.id === site.userId) || tokenPreviewVerified)
  );
  if (site.status !== 'published' && !isOwnerPreview) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-dark)', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem' }}>
        <div style={{ width: 52, height: 52, borderRadius: 10, background: 'var(--primary-soft)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
          <Lock size={24} strokeWidth={1.75} />
        </div>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.9rem', fontWeight: 500, marginBottom: '0.6rem' }}>
          Halaman Belum Aktif
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-body-sm)', maxWidth: 420, marginBottom: '1.75rem' }}>
          Halaman digital ini masih menunggu aktivasi akhir oleh pembuat atau toko pengirimnya.
        </p>
        {!isWhiteLabelHost && (
          <Link href="/" className="btn-secondary">
            Kembali ke Beranda
          </Link>
        )}
      </div>
    );
  }

  const photoFrames = site.customization?.photoFrames as
    | Record<string, PhotoFrame>
    | undefined;

  return (
    <PhotoFramesProvider frames={photoFrames}>
      {renderTemplate(site)}
    </PhotoFramesProvider>
  );
}

function renderTemplate(site: Site) {
  if (site.templateId === 'sakura-gift') return <SakuraGift site={site} />;
  if (site.templateId === 'velvet-letter') return <VelvetLetter site={site} />;
  if (site.templateId === 'sage-lily') return <SageLily site={site} />;
  if (site.templateId === 'midnight-lantern-2627') return <MidnightLantern site={site} />;
  if (site.templateId === 'golden-odyssey') return <GoldenOdyssey site={site} />;
  if (site.templateId === 'la-petite-fleuriste') return <LaPetiteFleuriste site={site} />;

  const col = site.colorScheme;
  return (
    <div style={{ minHeight: '100vh', background: col.background, color: col.text, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div style={{ textAlign: 'center', padding: '2.5rem', border: `1px solid ${col.primary}44`, borderRadius: 14, maxWidth: 400 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: col.primary }}>{site.slug}</h1>
        <p style={{ opacity: 0.7, marginTop: '0.5rem', fontSize: '0.9rem' }}>Template renderer tidak ditemukan.</p>
      </div>
    </div>
  );
}

export default function PublicSiteClient({ slug }: { slug: string }) {
  return (
    <Suspense
      fallback={
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      }
    >
      <PublicSiteInner slug={slug} />
    </Suspense>
  );
}
