'use client';

import React from 'react';
import MidnightLantern from '@/app/s/[slug]/templates/MidnightLantern';
import type { Site } from '@/types';

const DEMO_SITE: Site = {
  id: 'demo-midnight-lantern-2627',
  userId: 'demo',
  templateId: 'midnight-lantern-2627',
  slug: 'midnight-lantern-demo',
  customization: {},
  colorScheme: {
    primary: '#2680E0',
    secondary: '#F9D976',
    accent: '#082C56',
    background: '#051F77',
    text: '#F4F2EC',
  },
  font: 'Adelora',
  qrConfig: {
    shape: 'rounded',
    foreground: '#141416',
    background: '#FFFFFF',
    cornerColor: '#141416',
  },
  status: 'published',
  views: 0,
  createdAt: '2026-12-24T00:00:00.000Z',
};

export default function MidnightLanternDemoPage() {
  return <MidnightLantern site={DEMO_SITE} />;
}
