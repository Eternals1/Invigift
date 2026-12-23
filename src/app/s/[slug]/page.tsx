import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import { getTemplateById } from '@/data/templates';
import PublicSiteClient from './PublicSiteClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const fallback: Metadata = {
    title: 'Hadiah Digital Interaktif',
    description: 'Buka hadiah digital personal yang dibuat khusus untuk Anda di Invigift.',
    openGraph: {
      title: 'Hadiah Digital Spesial | Invigift',
      description: 'Buka hadiah digital personal yang dibuat khusus untuk Anda di Invigift.',
      type: 'website',
    },
  };

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || supabaseUrl.includes('demo-project')) {
    return fallback;
  }

  try {
    const client = createClient(supabaseUrl, supabaseKey);
    const { data } = await client
      .from('sites')
      .select('slug, title, template_id, status, customization')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();

    if (!data) return fallback;

    const custom = (data.customization || {}) as Record<string, any>;
    const template = getTemplateById(data.template_id);
    const isWedding = template?.category === 'wedding';
    const bride = String(custom.bride_nickname || '').trim();
    const groom = String(custom.groom_nickname || '').trim();

    const recipient = custom.recipient_name || data.title || 'Anda';
    const sender = custom.from_name || custom.sender_name || '';

    const ogTitle =
      isWedding && bride && groom
        ? `Undangan Pernikahan ${bride} & ${groom}`
        : `Hadiah Spesial untuk ${recipient}`;
    const ogDesc = isWedding
      ? `Tanpa mengurangi rasa hormat, kami mengundang Anda untuk menghadiri acara pernikahan ${
          bride && groom ? `${bride} & ${groom}` : 'kami'
        }.`
      : sender
      ? `Dari ${sender} — buka halaman kado interaktif ${template?.name.id || 'Invigift'} ini.`
      : `Buka halaman kado digital interaktif ${template?.name.id || 'Invigift'} yang dibuat khusus untuk ${recipient}.`;

    const ogImage =
      (typeof custom.couple_hero_photo === 'string' && custom.couple_hero_photo.startsWith('http')
        ? custom.couple_hero_photo
        : typeof custom.memory_photo_1 === 'string' && custom.memory_photo_1.startsWith('http')
        ? custom.memory_photo_1
        : typeof custom.photo_1 === 'string' && custom.photo_1.startsWith('http')
        ? custom.photo_1
        : template?.previewImage) || '/images/home/hero_template_1.png';

    return {
      title: ogTitle,
      description: ogDesc,
      openGraph: {
        title: ogTitle,
        description: ogDesc,
        type: 'website',
        images: [{ url: ogImage, alt: ogTitle }],
      },
      twitter: {
        card: 'summary_large_image',
        title: ogTitle,
        description: ogDesc,
        images: [ogImage],
      },
    };
  } catch {
    return fallback;
  }
}

export default async function PublicSitePage({ params }: PageProps) {
  const { slug } = await params;
  return <PublicSiteClient slug={slug} />;
}
