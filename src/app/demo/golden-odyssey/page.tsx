'use client';

import React from 'react';
import GoldenOdyssey from '@/app/s/[slug]/templates/GoldenOdyssey';
import type { Site } from '@/types';

const DEMO_SITE: Site = {
  id: 'demo-golden-odyssey',
  userId: 'demo',
  templateId: 'golden-odyssey',
  slug: 'mega-abay-odyssey',
  customization: {
    hero_kicker: 'Dengan penuh rasa syukur mengundang Anda pada perayaan pernikahan kami',
    bride_nickname: 'Mega',
    groom_nickname: 'Abay',
    guest_greeting_label: 'Kepada Yth.',
    default_guest_name: 'Tamu Kehormatan',
    gate_cta_label: 'Sentuh Segel',
    wedding_date: '2027-05-22',
    dresscode_color_1: '#AB6259',
    dresscode_color_2: '#DDB9A9',
    dresscode_color_3: '#FDC763',
  },
  colorScheme: {
    primary: '#C6933A',
    secondary: '#EAC17E',
    accent: '#8E6320',
    background: '#F4EEE8',
    text: '#0F0702',
  },
  font: 'Cormorant Garamond',
  qrConfig: {
    shape: 'classy-rounded',
    foreground: '#1F1A14',
    background: '#FAF5EA',
    cornerColor: '#C6933A',
  },
  status: 'published',
  views: 0,
  createdAt: '2026-12-30T00:00:00.000Z',
};

export default function GoldenOdysseyDemoPage() {
  return <GoldenOdyssey site={DEMO_SITE} />;
}
