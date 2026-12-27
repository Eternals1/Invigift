'use client';

import React from 'react';
import GoldenOdyssey from '@/app/s/[slug]/templates/GoldenOdyssey';
import type { Site } from '@/types';

const DEMO_SITE: Site = {
  id: 'demo-golden-odyssey',
  userId: 'demo',
  templateId: 'golden-odyssey',
  slug: 'aurelia-damian-odyssey',
  customization: {
    hero_kicker: 'THE GOLDEN ODYSSEY OF',
    bride_nickname: 'Aurelia',
    groom_nickname: 'Damian',
    couple_monogram: 'A & D',
    guest_greeting_label: 'Kepada Yang Terhormat',
    default_guest_name: 'Tamu Kehormatan & Rekan',
    gate_cta_label: 'Buka Gerbang Olympus',
    wedding_date: '2027-05-16',
  },
  colorScheme: {
    primary: '#C6933A',
    secondary: '#E6C67C',
    accent: '#0E2439',
    background: '#F6F0E4',
    text: '#1F1A14',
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
  createdAt: '2026-12-26T00:00:00.000Z',
};

export default function GoldenOdysseyDemoPage() {
  return <GoldenOdyssey site={DEMO_SITE} />;
}
