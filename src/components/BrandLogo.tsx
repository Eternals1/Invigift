'use client';

import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';

interface BrandLogoProps {
  height?: number;
  variant?: 'auto' | 'red' | 'white';
  className?: string;
}

export default function BrandLogo({
  height = 30,
  variant = 'auto',
  className,
}: BrandLogoProps) {
  const { theme } = useTheme();
  const useWhite = variant === 'white' || (variant === 'auto' && theme === 'dark');
  const src = useWhite ? '/images/brand/logo-white.png' : '/images/brand/logo-red.png';

  return (
    <img
      src={src}
      alt="Invigift"
      height={height}
      className={className}
      style={{
        height: `${height}px`,
        width: 'auto',
        aspectRatio: '541 / 160',
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );
}
