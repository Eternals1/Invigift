'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import SakuraGift from '@/app/s/[slug]/templates/SakuraGift';
import VelvetLetter from '@/app/s/[slug]/templates/VelvetLetter';
import SageLily from '@/app/s/[slug]/templates/SageLily';
import MidnightLantern from '@/app/s/[slug]/templates/MidnightLantern';
import GoldenOdyssey from '@/app/s/[slug]/templates/GoldenOdyssey';
import LaPetiteFleuriste from '@/app/s/[slug]/templates/LaPetiteFleuriste';
import { getTemplateById } from '@/data/templates';
import type { Site } from '@/types';

function buildDemoSite(templateId: string): Site | null {
  const tmpl = getTemplateById(templateId);
  if (!tmpl) return null;

  const scheme = tmpl.colorSchemes[0] || {
    primary: '#E8547A',
    secondary: '#F4A0B5',
    accent: '#FFD6E7',
    background: '#1A0A0F',
    text: '#FFE8F0',
  };

  const defaultFont =
    templateId === 'golden-odyssey' || templateId === 'la-petite-fleuriste'
      ? 'Cormorant Garamond'
      : templateId === 'sage-lily' || templateId === 'midnight-lantern-2627'
        ? 'Adelora'
        : 'Gilroy';

  const customization: Record<string, any> =
    templateId === 'sakura-gift'
      ? {
          recipient_name: 'Nadia',
          from_name: 'Raka',
          opening_message: 'Selamat ulang tahun! Semoga hari-harimu selalu dipenuhi kebahagiaan.',
        }
      : templateId === 'velvet-letter'
        ? {
            recipient_name: 'Alya',
            sender_name: 'Dimas',
            seal_initials: 'AD',
            special_date: '2024-02-14',
          }
        : templateId === 'sage-lily'
          ? {
              bride_nickname: 'Alya',
              groom_nickname: 'Reza',
              wedding_date: '2027-08-08',
              default_guest_name: 'Tamu Kehormatan',
            }
          : {};

  return {
    id: `demo-${templateId}`,
    userId: 'demo',
    templateId,
    slug: `${templateId}-demo`,
    customization,
    colorScheme: scheme,
    font: defaultFont,
    qrConfig: {
      shape: 'rounded',
      foreground: '#141416',
      background: '#FFFFFF',
      cornerColor: '#141416',
    },
    status: 'published',
    views: 0,
    createdAt: '2027-01-01T00:00:00.000Z',
  };
}

export default function DynamicTemplateDemoPage() {
  const params = useParams<{ templateId: string }>();
  const templateId = typeof params?.templateId === 'string' ? params.templateId : '';
  const demoSite = buildDemoSite(templateId);

  if (!demoSite) {
    notFound();
  }

  if (templateId === 'sakura-gift') return <SakuraGift site={demoSite} />;
  if (templateId === 'velvet-letter') return <VelvetLetter site={demoSite} />;
  if (templateId === 'sage-lily') return <SageLily site={demoSite} />;
  if (templateId === 'midnight-lantern-2627') return <MidnightLantern site={demoSite} />;
  if (templateId === 'golden-odyssey') return <GoldenOdyssey site={demoSite} />;
  if (templateId === 'la-petite-fleuriste') return <LaPetiteFleuriste site={demoSite} />;

  notFound();
}
