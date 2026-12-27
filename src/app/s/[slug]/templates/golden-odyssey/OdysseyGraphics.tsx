'use client';

import React, { useId } from 'react';

/* ==========================================================================
   1. GREEK MEANDER LABYRINTH DIVIDER & FRIEZE
   ========================================================================== */
export function GreekMeanderDivider({
  tone = 'gold',
  className,
}: {
  tone?: 'gold' | 'light-gold';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `meander-gold-${uid}`;
  const patId = `meander-pat-${uid}`;

  return (
    <svg
      viewBox="0 0 640 36"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ width: '100%', maxWidth: 520, height: 'auto', display: 'block', margin: '0 auto' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={tone === 'light-gold' ? '#C5963E' : '#8F6420'} stopOpacity="0.15" />
          <stop offset="18%" stopColor="#C8963E" />
          <stop offset="50%" stopColor="#F6DC97" />
          <stop offset="82%" stopColor="#C8963E" />
          <stop offset="100%" stopColor={tone === 'light-gold' ? '#C5963E' : '#8F6420'} stopOpacity="0.15" />
        </linearGradient>
        <pattern id={patId} x="0" y="6" width="24" height="24" patternUnits="userSpaceOnUse">
          <path
            d="M0 4 H24 M0 20 H24 M4 4 V16 H16 V8 H10 V12 H12"
            stroke={`url(#${gradId})`}
            strokeWidth="1.5"
            strokeLinecap="square"
            fill="none"
          />
        </pattern>
      </defs>

      {/* Left & Right Meander Wings */}
      <rect x="24" y="6" width="244" height="24" fill={`url(#${patId})`} opacity="0.88" />
      <rect x="372" y="6" width="244" height="24" fill={`url(#${patId})`} opacity="0.88" />

      {/* Center Olympian Compass Diamond Rosette */}
      <g transform="translate(320, 18)">
        <polygon
          points="0,-15 15,0 0,15 -15,0"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.75"
        />
        <polygon points="0,-9 9,0 0,9 -9,0" fill={`url(#${gradId})`} opacity="0.9" />
        <circle cx="0" cy="0" r="2.6" fill="#FFF7DF" />
        <path d="M-36,0 L-19,0 M19,0 L36,0" stroke={`url(#${gradId})`} strokeWidth="1.5" />
        <circle cx="-25" cy="0" r="2.2" fill="#E6C16E" />
        <circle cx="25" cy="0" r="2.2" fill="#E6C16E" />
      </g>
    </svg>
  );
}

/* ==========================================================================
   2. GOLDEN LAUREL WREATH CREST (24-LEAF SCULPTED METALLIC OLIVE CROWN)
   ========================================================================== */
export function GoldenLaurelCrest({
  monogram,
  size = 128,
  className,
}: {
  monogram?: string;
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gLeaf = `laurel-leaf-${uid}`;
  const gRim = `laurel-rim-${uid}`;

  const leafAngles = [-74, -56, -38, -20, -3, 14, 31, 48, 64];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gLeaf} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0BC" />
          <stop offset="38%" stopColor="#E1B55B" />
          <stop offset="75%" stopColor="#AD7B27" />
          <stop offset="100%" stopColor="#7C5314" />
        </linearGradient>
        <linearGradient id={gRim} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#F9E3A1" />
          <stop offset="50%" stopColor="#C8953A" />
          <stop offset="100%" stopColor="#835917" />
        </linearGradient>
      </defs>

      {/* Left & Right Curved Laurel Stems */}
      <path
        d="M100 170 C 44 164, 18 112, 42 52 C 52 30, 70 18, 86 14"
        stroke={`url(#${gRim})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M100 170 C 156 164, 182 112, 158 52 C 148 30, 130 18, 114 14"
        stroke={`url(#${gRim})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Sculpted Leaves along Left & Right Arcs */}
      {leafAngles.map((deg, idx) => {
        const rad = ((deg + 90) * Math.PI) / 180;
        const r = 74;
        const lx = 100 - Math.cos(rad) * r;
        const ly = 96 + Math.sin(rad) * r;
        const rx = 100 + Math.cos(rad) * r;
        const ry = ly;
        const rotL = -deg - 30;
        const rotR = deg + 30;
        const scale = 1 - idx * 0.045;

        return (
          <g key={deg}>
            <g transform={`translate(${lx.toFixed(1)}, ${ly.toFixed(1)}) rotate(${rotL}) scale(${scale.toFixed(2)})`}>
              <path
                d="M0 0 C -8 -10, -7 -24, 0 -32 C 7 -24, 8 -10, 0 0 Z"
                fill={`url(#${gLeaf})`}
              />
              <path d="M0 -2 L0 -28" stroke="#FFF7DC" strokeWidth="0.9" strokeOpacity="0.65" />
              {idx % 2 === 0 && <circle cx="9" cy="-12" r="2.5" fill="#F8DE94" />}
            </g>
            <g transform={`translate(${rx.toFixed(1)}, ${ry.toFixed(1)}) rotate(${rotR}) scale(${scale.toFixed(2)})`}>
              <path
                d="M0 0 C -8 -10, -7 -24, 0 -32 C 7 -24, 8 -10, 0 0 Z"
                fill={`url(#${gLeaf})`}
              />
              <path d="M0 -2 L0 -28" stroke="#FFF7DC" strokeWidth="0.9" strokeOpacity="0.65" />
              {idx % 2 === 0 && <circle cx="-9" cy="-12" r="2.5" fill="#F8DE94" />}
            </g>
          </g>
        );
      })}

      {/* Crown Star at Top */}
      <polygon
        points="100,6 103,14 111,17 103,20 100,28 97,20 89,17 97,14"
        fill={`url(#${gLeaf})`}
      />

      {/* Satin Ribbon Knot at Bottom */}
      <path
        d="M84 172 C 92 165, 108 165, 116 172 M100 168 L86 188 M100 168 L114 188"
        stroke={`url(#${gRim})`}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="100" cy="169" r="4" fill="#F7DF9B" stroke="#8C5E18" strokeWidth="1.2" />

      {/* Optional Inner Medallion & Monogram */}
      {monogram ? (
        <g>
          <circle
            cx="100"
            cy="98"
            r="46"
            fill="rgba(255, 249, 235, 0.12)"
            stroke={`url(#${gRim})`}
            strokeWidth="1.6"
          />
          <circle
            cx="100"
            cy="98"
            r="40"
            fill="none"
            stroke={`url(#${gRim})`}
            strokeWidth="0.9"
            strokeDasharray="3 3"
          />
          <text
            x="100"
            y="106"
            textAnchor="middle"
            fill={`url(#${gLeaf})`}
            style={{
              fontFamily: '"Cinzel", "Cormorant Garamond", Georgia, serif',
              fontSize: monogram.length > 3 ? '21px' : '26px',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            {monogram}
          </text>
        </g>
      ) : null}
    </svg>
  );
}

/* ==========================================================================
   3. 3D BRONZE & 24K GOLD TEMPLE MEDALLION SEAL (PROLOGUE GATE LOCK)
   ========================================================================== */
export function BronzeMedallionSeal({
  monogram = 'A & D',
  className,
}: {
  monogram?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gBronze = `seal-bronze-${uid}`;
  const gGold = `seal-gold-${uid}`;
  const gCore = `seal-core-${uid}`;

  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={gBronze} cx="36%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FBE6A4" />
          <stop offset="34%" stopColor="#D4A146" />
          <stop offset="72%" stopColor="#8A5C1B" />
          <stop offset="100%" stopColor="#4A2E09" />
        </radialGradient>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF4C8" />
          <stop offset="45%" stopColor="#E0B254" />
          <stop offset="100%" stopColor="#845716" />
        </linearGradient>
        <radialGradient id={gCore} cx="42%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#273F5B" />
          <stop offset="65%" stopColor="#102338" />
          <stop offset="100%" stopColor="#081320" />
        </radialGradient>
      </defs>

      {/* Outer Halo Rays */}
      {Array.from({ length: 24 }).map((_, i) => {
        const ang = (i * 15 * Math.PI) / 180;
        const r1 = 104;
        const r2 = i % 2 === 0 ? 117 : 111;
        return (
          <line
            key={i}
            x1={120 + Math.cos(ang) * r1}
            y1={120 + Math.sin(ang) * r1}
            x2={120 + Math.cos(ang) * r2}
            y2={120 + Math.sin(ang) * r2}
            stroke={`url(#${gGold})`}
            strokeWidth={i % 2 === 0 ? '2.2' : '1.3'}
            strokeLinecap="round"
            opacity="0.85"
          />
        );
      })}

      {/* Heavy Cast-Bronze Outer Shield Bevel */}
      <circle cx="120" cy="120" r="102" fill={`url(#${gBronze})`} />
      <circle cx="120" cy="120" r="95" fill="none" stroke="#FFF3C4" strokeWidth="1.4" strokeOpacity="0.65" />
      <circle cx="120" cy="120" r="87" fill="none" stroke="#472B07" strokeWidth="2.5" />

      {/* Concentric Studded Rivets */}
      {Array.from({ length: 16 }).map((_, i) => {
        const ang = (i * 22.5 * Math.PI) / 180;
        return (
          <circle
            key={i}
            cx={120 + Math.cos(ang) * 91}
            cy={120 + Math.sin(ang) * 91}
            r="2.3"
            fill="#FFF2C2"
          />
        );
      })}

      {/* Deep Aegean Sapphire Enamel Medallion Core */}
      <circle cx="120" cy="120" r="83" fill={`url(#${gCore})`} stroke={`url(#${gGold})`} strokeWidth="2.5" />
      <circle
        cx="120"
        cy="120"
        r="74"
        fill="none"
        stroke={`url(#${gGold})`}
        strokeWidth="1.2"
        strokeDasharray="5 3"
        opacity="0.8"
      />

      {/* Inner Laurel Branches */}
      <path
        d="M120 176 C 78 170, 58 132, 74 88 C 82 70, 96 58, 110 54"
        stroke={`url(#${gGold})`}
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M120 176 C 162 170, 182 132, 166 88 C 158 70, 144 58, 130 54"
        stroke={`url(#${gGold})`}
        strokeWidth="2"
        fill="none"
      />
      {[-55, -32, -8, 16, 40].map((deg) => {
        const rad = ((deg + 90) * Math.PI) / 180;
        const lx = 120 - Math.cos(rad) * 56;
        const ly = 116 + Math.sin(rad) * 56;
        const rx = 120 + Math.cos(rad) * 56;
        return (
          <g key={deg}>
            <ellipse
              cx={lx}
              cy={ly}
              rx="4.2"
              ry="10.5"
              transform={`rotate(${-deg - 28} ${lx} ${ly})`}
              fill={`url(#${gGold})`}
            />
            <ellipse
              cx={rx}
              cy={ly}
              rx="4.2"
              ry="10.5"
              transform={`rotate(${deg + 28} ${rx} ${ly})`}
              fill={`url(#${gGold})`}
            />
          </g>
        );
      })}

      {/* Crown Emblem */}
      <polygon points="120,44 123,52 131,55 123,58 120,66 117,58 109,55 117,52" fill="#FFEAA7" />

      {/* Couple Monogram Inscription */}
      <text
        x="120"
        y="129"
        textAnchor="middle"
        fill={`url(#${gGold})`}
        style={{
          fontFamily: '"Cinzel", "Cormorant Garamond", Georgia, serif',
          fontSize: monogram.length > 4 ? '24px' : '30px',
          fontWeight: 700,
          letterSpacing: '0.08em',
        }}
      >
        {monogram}
      </text>
    </svg>
  );
}

/* ==========================================================================
   4. INTERACTIVE AEGEAN VOYAGE NAUTICAL MAP + ANIMATED SAILING TRIREME SHIP
   ========================================================================== */
const PORT_COORDS: Array<{ x: number; y: number; roman: string }> = [
  { x: 148, y: 286, roman: 'I' },
  { x: 416, y: 158, roman: 'II' },
  { x: 678, y: 246, roman: 'III' },
];

export function InteractiveAegeanVoyageMap({
  activePort,
  portLabels,
  onSelectPort,
  className,
}: {
  activePort: number;
  portLabels: [string, string, string];
  onSelectPort: (idx: number) => void;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gGold = `map-gold-${uid}`;
  const gIsle = `map-isle-${uid}`;
  const gSail = `map-sail-${uid}`;

  const safeIdx = Math.max(0, Math.min(2, activePort));
  const shipPos = PORT_COORDS[safeIdx];
  const shipTilt = safeIdx === 0 ? -7 : safeIdx === 1 ? 4 : -2;

  return (
    <svg
      viewBox="0 0 820 400"
      fill="none"
      className={className}
      role="img"
      aria-label="Interactive Ancient Aegean Voyage Map"
    >
      <defs>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="50%" stopColor="#DEB053" />
          <stop offset="100%" stopColor="#94651D" />
        </linearGradient>
        <linearGradient id={gIsle} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#324F70" />
          <stop offset="65%" stopColor="#1B344F" />
          <stop offset="100%" stopColor="#0E2034" />
        </linearGradient>
        <linearGradient id={gSail} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF9E6" />
          <stop offset="55%" stopColor="#F1D08A" />
          <stop offset="100%" stopColor="#C5933B" />
        </linearGradient>
      </defs>

      {/* Nautical Rhumb Compass Lines & Latitude Grid */}
      <g stroke="rgba(232, 194, 118, 0.14)" strokeWidth="1">
        <line x1="40" y1="90" x2="780" y2="90" />
        <line x1="40" y1="200" x2="780" y2="200" />
        <line x1="40" y1="310" x2="780" y2="310" />
        <line x1="210" y1="28" x2="210" y2="372" />
        <line x1="410" y1="28" x2="410" y2="372" />
        <line x1="610" y1="28" x2="610" y2="372" />
        {/* Rhumb rays from Compass Rose */}
        <line x1="94" y1="84" x2="740" y2="330" strokeDasharray="4 6" />
        <line x1="94" y1="84" x2="660" y2="60" strokeDasharray="4 6" />
      </g>

      {/* Outer Nautical Frame Border */}
      <rect
        x="14"
        y="14"
        width="792"
        height="372"
        rx="16"
        stroke="rgba(232, 194, 118, 0.42)"
        strokeWidth="1.5"
      />
      <rect
        x="22"
        y="22"
        width="776"
        height="356"
        rx="12"
        stroke="rgba(232, 194, 118, 0.2)"
        strokeWidth="1"
        strokeDasharray="6 4"
      />

      {/* Compass Rose (Upper-Left Nautical Cartouche) */}
      <g transform="translate(94, 84)">
        <circle cx="0" cy="0" r="34" stroke="rgba(238, 200, 122, 0.35)" strokeWidth="1" />
        <circle cx="0" cy="0" r="26" stroke="rgba(238, 200, 122, 0.25)" strokeWidth="1" strokeDasharray="2 3" />
        <polygon points="0,-38 6,-8 38,0 6,8 0,38 -6,8 -38,0 -6,-8" fill={`url(#${gGold})`} opacity="0.86" />
        <polygon
          points="0,-24 4,-4 24,0 4,4 0,24 -4,4 -24,0 -4,-4"
          transform="rotate(45)"
          fill="rgba(255, 241, 198, 0.52)"
        />
        <circle cx="0" cy="0" r="4" fill="#FFF7DF" />
        <text
          x="0"
          y="-43"
          textAnchor="middle"
          fill="#F5D993"
          style={{ fontSize: '9px', fontFamily: 'Cinzel, serif', letterSpacing: '0.15em' }}
        >
          N
        </text>
      </g>

      {/* Subtle Decorative Wave Crest Lines */}
      {[
        'M250 336 Q 266 329, 282 336 T 314 336',
        'M495 304 Q 511 297, 527 304 T 559 304',
        'M260 118 Q 274 111, 288 118 T 316 118',
        'M552 104 Q 568 97, 584 104 T 616 104',
      ].map((d, idx) => (
        <path
          key={idx}
          d={d}
          stroke="rgba(238, 206, 136, 0.28)"
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      ))}

      {/* ISLAND I — West Port (Isle of Dawn) */}
      <g>
        <path
          d="M68 308 C 72 276, 108 254, 146 258 C 180 262, 212 280, 206 306 C 200 326, 162 334, 122 330 C 90 328, 65 322, 68 308 Z"
          fill={`url(#${gIsle})`}
          stroke="rgba(236, 198, 118, 0.55)"
          strokeWidth="1.5"
        />
        {/* Bathymetric shallow coastline halo */}
        <path
          d="M58 311 C 63 270, 104 246, 148 250 C 188 254, 223 276, 216 309 C 208 334, 164 343, 118 338 C 82 335, 54 328, 58 311 Z"
          stroke="rgba(236, 198, 118, 0.2)"
          strokeWidth="1"
          fill="none"
        />
        {/* Miniature Classical Rotunda Tholos on Island I */}
        <g transform="translate(116, 266)" stroke="#F3D68E" strokeWidth="1.3">
          <line x1="-12" y1="12" x2="12" y2="12" />
          <line x1="-8" y1="2" x2="-8" y2="12" />
          <line x1="0" y1="2" x2="0" y2="12" />
          <line x1="8" y1="2" x2="8" y2="12" />
          <path d="M-11 2 Q 0 -8, 11 2 Z" fill="rgba(243, 214, 142, 0.3)" />
        </g>
      </g>

      {/* ISLAND II — North-Central Archipelago (Sea of Stars) */}
      <g>
        <path
          d="M342 174 C 348 142, 384 124, 424 128 C 458 132, 486 152, 478 176 C 470 196, 430 202, 392 196 C 362 192, 338 188, 342 174 Z"
          fill={`url(#${gIsle})`}
          stroke="rgba(236, 198, 118, 0.55)"
          strokeWidth="1.5"
        />
        <path
          d="M332 177 C 339 136, 380 116, 426 120 C 466 124, 496 148, 488 179 C 478 204, 432 211, 388 204 C 355 199, 327 194, 332 177 Z"
          stroke="rgba(236, 198, 118, 0.2)"
          strokeWidth="1"
          fill="none"
        />
        {/* Miniature Pharos Lighthouse Beacon */}
        <g transform="translate(442, 134)">
          <polygon points="-5,18 -3,0 3,0 5,18" fill="rgba(243, 214, 142, 0.35)" stroke="#F3D68E" strokeWidth="1.2" />
          <circle cx="0" cy="-4" r="3" fill="#FFF3C2" />
          <circle cx="0" cy="-4" r="8" fill="rgba(255, 236, 170, 0.25)" />
        </g>
      </g>

      {/* ISLAND III — East Sacred Harbor of Ithaca */}
      <g>
        <path
          d="M598 264 C 606 226, 646 204, 694 210 C 736 216, 764 242, 754 270 C 744 294, 700 302, 654 296 C 620 291, 592 282, 598 264 Z"
          fill={`url(#${gIsle})`}
          stroke="rgba(236, 198, 118, 0.65)"
          strokeWidth="1.7"
        />
        <path
          d="M586 267 C 596 220, 642 195, 696 202 C 746 208, 776 238, 765 273 C 753 303, 702 312, 650 305 C 612 299, 580 288, 586 267 Z"
          stroke="rgba(236, 198, 118, 0.24)"
          strokeWidth="1.1"
          fill="none"
        />
        {/* Miniature Parthenon Acropolis on Ithaca */}
        <g transform="translate(706, 222)" stroke="#FFE4A0" strokeWidth="1.3">
          <line x1="-16" y1="14" x2="16" y2="14" />
          <line x1="-12" y1="3" x2="-12" y2="14" />
          <line x1="-4" y1="3" x2="-4" y2="14" />
          <line x1="4" y1="3" x2="4" y2="14" />
          <line x1="12" y1="3" x2="12" y2="14" />
          <polygon points="-15,3 0,-7 15,3" fill="rgba(255, 228, 160, 0.35)" />
        </g>
      </g>

      {/* Golden Dotted Odyssey Sea Route */}
      <path
        d="M148 286 C 238 292, 312 162, 416 158 C 520 154, 584 248, 678 246"
        stroke="rgba(244, 206, 124, 0.32)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M148 286 C 238 292, 312 162, 416 158 C 520 154, 584 248, 678 246"
        stroke="#FFE39B"
        strokeWidth="2.2"
        strokeDasharray="6 7"
        strokeLinecap="round"
        fill="none"
      />

      {/* Interactive Island Port Waypoints */}
      {PORT_COORDS.map((pt, idx) => {
        const isActive = safeIdx === idx;
        return (
          <g
            key={pt.roman}
            onClick={() => onSelectPort(idx)}
            style={{ cursor: 'pointer' }}
            role="button"
            tabIndex={0}
            aria-label={portLabels[idx]}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectPort(idx);
              }
            }}
          >
            {/* Active Beacon Pulse Rings */}
            {isActive && (
              <>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="30"
                  fill="rgba(247, 209, 123, 0.14)"
                  stroke="rgba(255, 232, 170, 0.55)"
                  strokeWidth="1.2"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="21"
                  fill="none"
                  stroke="#FFE6A4"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
              </>
            )}

            <circle
              cx={pt.x}
              cy={pt.y}
              r={isActive ? 14 : 11}
              fill={isActive ? '#E5B85C' : '#132A42'}
              stroke="#FFE5A0"
              strokeWidth="2"
            />
            <text
              x={pt.x}
              y={pt.y + 4}
              textAnchor="middle"
              fill={isActive ? '#0C1A2B' : '#FFE6A4'}
              style={{
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: '11px',
                fontWeight: 700,
              }}
            >
              {pt.roman}
            </text>

            {/* Port Name Plaque beneath Island */}
            <text
              x={pt.x}
              y={pt.y + 62}
              textAnchor="middle"
              fill={isActive ? '#FFF3CC' : 'rgba(244, 224, 178, 0.72)'}
              style={{
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: '10.5px',
                fontWeight: isActive ? 700 : 600,
                letterSpacing: '0.13em',
              }}
            >
              {portLabels[idx].slice(0, 28)}
            </text>
          </g>
        );
      })}

      {/* ANIMATED SAILING GOLDEN TRIREME SHIP (Glides smoothly along route to active port!) */}
      <g
        style={{
          transform: `translate(${shipPos.x}px, ${shipPos.y - 34}px) rotate(${shipTilt}deg)`,
          transition: 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Shimmering Water Wake beneath Hull */}
        <ellipse cx="0" cy="17" rx="34" ry="5.5" fill="rgba(255, 232, 168, 0.24)" />
        <path
          d="M-36 17 Q -18 21, 0 17 Q 18 21, 36 17"
          stroke="#FFE8A6"
          strokeWidth="1.3"
          fill="none"
          opacity="0.8"
        />

        {/* Curved Ancient Greek Trireme Hull + Bronze Ram */}
        <path
          d="M-28 6 C -26 15, -12 17, 6 17 C 20 17, 27 13, 34 11 L 26 7 L -20 7 C -24 5, -26 -2, -23 -8 C -27 -4, -29 1, -28 6 Z"
          fill={`url(#${gGold})`}
          stroke="#FFF4C8"
          strokeWidth="1"
        />
        {/* Rhythmic Golden Oars */}
        {[-12, -5, 2, 9, 16].map((ox) => (
          <line
            key={ox}
            x1={ox}
            y1="12"
            x2={ox - 5}
            y2="21"
            stroke="#FFE9AA"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
        ))}
        {/* Mast & Pennant */}
        <line x1="2" y1="-26" x2="2" y2="8" stroke="#FFF1C0" strokeWidth="1.8" />
        <path d="M2 -26 L-12 -22 L2 -19 Z" fill="#FFE294" />
        {/* Billowing Curved Square Sail */}
        <path
          d="M-15 -18 Q 4 -22, 18 -17 C 23 -9, 22 0, 16 4 Q 2 1, -13 4 C -10 -4, -10 -11, -15 -18 Z"
          fill={`url(#${gSail})`}
          stroke="#FFF6D6"
          strokeWidth="1.1"
        />
        {/* Solar Crest on Sail */}
        <circle cx="3" cy="-7" r="3.5" fill="#B57E27" opacity="0.75" />
      </g>
    </svg>
  );
}

/* ==========================================================================
   5. MULTI-RING ROTATING CELESTIAL ASTROLABE DIAL (ACT V COUNTDOWN)
   ========================================================================== */
export function CelestialAstrolabeDial({
  secondsProgress = 0,
  className,
}: {
  secondsProgress?: number; // 0..59
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gGold = `astro-gold-${uid}`;
  const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const needleDeg = (secondsProgress / 60) * 360;

  return (
    <svg viewBox="0 0 380 380" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2BF" />
          <stop offset="48%" stopColor="#DDA94B" />
          <stop offset="100%" stopColor="#8C5D18" />
        </linearGradient>
      </defs>

      {/* Top Suspension Throne & Ring (authentic Astrolabe crown) */}
      <circle cx="190" cy="18" r="11" stroke={`url(#${gGold})`} strokeWidth="2.2" />
      <path d="M174 34 L190 24 L206 34 Z" fill={`url(#${gGold})`} />

      {/* Outer Mater Degree Ring */}
      <circle cx="190" cy="200" r="164" stroke={`url(#${gGold})`} strokeWidth="2.4" />
      <circle cx="190" cy="200" r="154" stroke="rgba(238, 200, 120, 0.45)" strokeWidth="1.1" />
      <circle cx="190" cy="200" r="134" stroke="rgba(238, 200, 120, 0.38)" strokeWidth="1.2" />

      {/* 72 Degree Tick Marks */}
      {Array.from({ length: 72 }).map((_, i) => {
        const ang = (i * 5 * Math.PI) / 180;
        const rIn = i % 6 === 0 ? 150 : 156;
        return (
          <line
            key={i}
            x1={190 + Math.cos(ang) * rIn}
            y1={200 + Math.sin(ang) * rIn}
            x2={190 + Math.cos(ang) * 163}
            y2={200 + Math.sin(ang) * 163}
            stroke="rgba(246, 214, 140, 0.65)"
            strokeWidth={i % 6 === 0 ? '1.6' : '0.85'}
          />
        );
      })}

      {/* 12 Roman Numeral Hours */}
      {romans.map((num, idx) => {
        const ang = ((idx * 30 - 90) * Math.PI) / 180;
        const rx = 190 + Math.cos(ang) * 143;
        const ry = 200 + Math.sin(ang) * 143 + 3.5;
        return (
          <text
            key={num}
            x={rx}
            y={ry}
            textAnchor="middle"
            fill="#F6D88E"
            style={{
              fontFamily: '"Cinzel", Georgia, serif',
              fontSize: '10px',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            {num}
          </text>
        );
      })}

      {/* Off-Center Ecliptic Rete Ring (Slowly Drifting) */}
      <g
        style={{
          transformOrigin: '190px 200px',
          animation: 'goSpinSlow 46s linear infinite',
        }}
      >
        <circle
          cx="190"
          cy="182"
          r="96"
          stroke={`url(#${gGold})`}
          strokeWidth="1.8"
          strokeDasharray="10 4"
        />
        <circle cx="190" cy="200" r="108" stroke="rgba(238, 200, 120, 0.26)" strokeWidth="1" />
        <line x1="82" y1="200" x2="298" y2="200" stroke="rgba(238, 200, 120, 0.24)" strokeWidth="1" />
        <line x1="190" y1="92" x2="190" y2="308" stroke="rgba(238, 200, 120, 0.24)" strokeWidth="1" />
      </g>

      {/* Live Alidade Pointer Needle synced to Countdown Seconds */}
      <g
        style={{
          transformOrigin: '190px 200px',
          transform: `rotate(${needleDeg}deg)`,
          transition: needleDeg === 0 ? 'none' : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <line
          x1="190"
          y1="66"
          x2="190"
          y2="334"
          stroke={`url(#${gGold})`}
          strokeWidth="1.8"
          opacity="0.85"
        />
        <polygon points="190,54 185,72 195,72" fill="#FFF3C4" />
        <circle cx="190" cy="328" r="4.5" stroke="#FFE59E" strokeWidth="1.5" fill="#0D2136" />
      </g>

      {/* Center Pivot Pin */}
      <circle cx="190" cy="200" r="10" fill={`url(#${gGold})`} />
      <circle cx="190" cy="200" r="4" fill="#FFF8E2" />
    </svg>
  );
}

/* ==========================================================================
   6. SYMPOSIUM 3-ACT EVENT MEDALLIONS (FLAME / CHALICE / LYRE)
   ========================================================================== */
export function SymposiumEventMedallion({
  kind,
  className,
}: {
  kind: 'vows' | 'symposium' | 'banquet';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gGold = `ev-gold-${uid}`;

  return (
    <svg viewBox="0 0 88 88" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="50%" stopColor="#DDA94B" />
          <stop offset="100%" stopColor="#8E5F1A" />
        </linearGradient>
      </defs>

      <circle cx="44" cy="44" r="40" fill="rgba(16, 35, 58, 0.85)" stroke={`url(#${gGold})`} strokeWidth="2" />
      <circle cx="44" cy="44" r="34" stroke="rgba(245, 212, 136, 0.35)" strokeWidth="1" strokeDasharray="3 3" />

      {kind === 'vows' && (
        /* Sacred Hestia Brazier Flame & Twin Wedding Rings */
        <g stroke={`url(#${gGold})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="38" cy="52" r="9.5" />
          <circle cx="50" cy="52" r="9.5" />
          <path
            d="M44 19 C 50 27, 52 34, 44 40 C 36 34, 38 27, 44 19 Z"
            fill="rgba(248, 214, 134, 0.32)"
          />
          <path d="M44 26 C 47 30, 47 34, 44 37 C 41 34, 41 30, 44 26 Z" fill="#FFF2C2" stroke="none" />
        </g>
      )}

      {kind === 'symposium' && (
        /* Classical Greek Kantharos Golden Wine Chalice */
        <g stroke={`url(#${gGold})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M29 26 H59 C 58 43, 51 50, 44 50 C 37 50, 30 43, 29 26 Z" fill="rgba(248, 214, 134, 0.22)" />
          <path d="M29 30 C 19 28, 19 44, 32 45" />
          <path d="M59 30 C 69 28, 69 44, 56 45" />
          <line x1="44" y1="50" x2="44" y2="62" />
          <path d="M33 63 H55" />
          <polygon points="44,16 46,20 50,22 46,24 44,28 42,24 38,22 42,20" fill="#FFF2C2" stroke="none" />
        </g>
      )}

      {kind === 'banquet' && (
        /* Apollo's 7-String Golden Lyre */
        <g stroke={`url(#${gGold})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M31 24 C 24 26, 25 40, 31 48 L 57 48 C 63 40, 64 26, 57 24" />
          <line x1="27" y1="26" x2="61" y2="26" />
          <path d="M30 48 C 30 60, 58 60, 58 48 Z" fill="rgba(248, 214, 134, 0.26)" />
          <line x1="39" y1="26" x2="39" y2="48" strokeWidth="1.2" />
          <line x1="44" y1="26" x2="44" y2="48" strokeWidth="1.2" />
          <line x1="49" y1="26" x2="49" y2="48" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}

/* ==========================================================================
   7. INTERACTIVE NOBLE ATTIRE SILHOUETTES (LORD CHLAMYS SUIT & LADY PEPLOS GOWN)
   ========================================================================== */
export function NobleAttireSilhouettes({
  swatchHex,
  swatchName,
  className,
}: {
  swatchHex: string;
  swatchName: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gGold = `attire-gold-${uid}`;
  const gFabric = `attire-fab-${uid}`;

  return (
    <svg
      viewBox="0 0 380 280"
      fill="none"
      role="img"
      aria-label={`Noble Attire preview in ${swatchName}`}
      className={className}
    >
      <defs>
        <linearGradient id={gGold} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2C2" />
          <stop offset="50%" stopColor="#DDA94B" />
          <stop offset="100%" stopColor="#8E5F1A" />
        </linearGradient>
        <linearGradient id={gFabric} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={swatchHex} stopOpacity="1" />
          <stop offset="65%" stopColor={swatchHex} stopOpacity="0.88" />
          <stop offset="100%" stopColor="#0A1422" stopOpacity="0.92" />
        </linearGradient>
      </defs>

      {/* Classical Marble Pedestal Floor Line */}
      <line x1="36" y1="256" x2="344" y2="256" stroke="rgba(238, 200, 120, 0.42)" strokeWidth="1.5" />

      {/* LEFT: Gentlemen's Tailored Suit + Hellenic Golden Shoulder Sash/Pin */}
      <g transform="translate(115, 24)">
        {/* Golden Hanger Hook & Crossbar */}
        <path
          d="M0 10 C 0 2, 10 2, 10 8 C 10 13, 0 14, 0 20 M-36 32 L0 20 L36 32"
          stroke={`url(#${gGold})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Crisp Ivory Inner Shirt V-Collar */}
        <polygon points="-14,32 0,68 14,32" fill="#F9F4E8" />
        {/* Suit Jacket Silhouette tinted live by Swatch */}
        <path
          d="M-38 33 L-14 29 L0 68 L14 29 L38 33 L48 124 L34 126 L30 68 L28 142 L-28 142 L-30 68 L-34 126 L-48 124 Z"
          fill={swatchHex}
          stroke="rgba(255, 236, 188, 0.55)"
          strokeWidth="1.4"
          style={{ transition: 'fill 0.45s ease' }}
        />
        {/* Tailored Trousers */}
        <path
          d="M-24 142 H24 L20 222 H4 L0 166 L-4 222 H-20 Z"
          fill={swatchHex}
          stroke="rgba(255, 236, 188, 0.45)"
          strokeWidth="1.2"
          style={{ transition: 'fill 0.45s ease' }}
        />
        {/* Shading & Lapel Lines + Golden Fibula Lapel Brooch */}
        <path d="M-14 29 L-22 54 L0 68 L22 54 L14 29" stroke="rgba(255,255,255,0.32)" strokeWidth="1.1" />
        <circle cx="17" cy="48" r="4.2" fill={`url(#${gGold})`} />
        <path d="M17 52 C 8 76, -12 94, -28 106" stroke={`url(#${gGold})`} strokeWidth="1.5" strokeDasharray="3 2" />
      </g>

      {/* RIGHT: Ladies' Flowing Hellenic Goddess Draped Evening Gown */}
      <g transform="translate(266, 24)">
        {/* Golden Hanger */}
        <path
          d="M0 10 C 0 2, 10 2, 10 8 C 10 13, 0 14, 0 20 M-30 32 L0 20 L30 32"
          stroke={`url(#${gGold})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Grecian One-Shoulder / Asymmetric Pleated Peplos Gown */}
        <path
          d="M-26 32 L-12 30 L0 48 L14 30 L26 32 L20 82 L46 222 C 18 228, -18 228, -46 222 L-20 82 Z"
          fill={swatchHex}
          stroke="rgba(255, 236, 188, 0.58)"
          strokeWidth="1.4"
          style={{ transition: 'fill 0.45s ease' }}
        />
        {/* Flowing Chiton Drape Folds */}
        <path
          d="M-10 84 L-26 222 M0 84 L0 224 M10 84 L26 222 M-18 32 C -6 56, 8 64, 20 80"
          stroke="rgba(255, 250, 235, 0.34)"
          strokeWidth="1.15"
        />
        {/* 24K Gold Laurel Waist Girdle & Shoulder Clasp */}
        <rect x="-20" y="78" width="40" height="6" rx="3" fill={`url(#${gGold})`} />
        <circle cx="-18" cy="33" r="4.2" fill={`url(#${gGold})`} />
        <circle cx="18" cy="33" r="4.2" fill={`url(#${gGold})`} />
      </g>
    </svg>
  );
}

/* ==========================================================================
   8. GOLDEN OLIVE WAX SEAL STAMP (RSVP STELE CONFIRMATION BADGE)
   ========================================================================== */
export function GoldenOliveWaxSeal({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gWax = `wax-gold-${uid}`;

  return (
    <svg viewBox="0 0 110 110" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={gWax} cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="42%" stopColor="#D7A243" />
          <stop offset="82%" stopColor="#8F5D16" />
          <stop offset="100%" stopColor="#583609" />
        </radialGradient>
      </defs>

      {/* Organic Melted Wax Rim */}
      <path
        d="M55 5 C 69 4, 82 11, 92 20 C 101 29, 106 42, 105 56 C 104 71, 99 84, 89 93 C 79 102, 67 106, 54 105 C 40 104, 27 100, 18 90 C 9 80, 4 68, 5 54 C 6 39, 11 26, 21 17 C 31 8, 42 6, 55 5 Z"
        fill={`url(#${gWax})`}
      />
      <circle cx="55" cy="55" r="39" stroke="#FFF4CA" strokeWidth="1.4" strokeOpacity="0.65" />
      <circle cx="55" cy="55" r="34" stroke="#5A3708" strokeWidth="1.6" />

      {/* Embossed Olive Branch */}
      <path
        d="M36 72 C 44 58, 56 45, 73 35"
        stroke="#FFF4CA"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {[
        { cx: 45, cy: 55, r: -35 },
        { cx: 55, cy: 46, r: -32 },
        { cx: 65, cy: 38, r: -28 },
        { cx: 52, cy: 61, r: 38 },
        { cx: 62, cy: 52, r: 34 },
      ].map((lf, i) => (
        <ellipse
          key={i}
          cx={lf.cx}
          cy={lf.cy}
          rx="3.4"
          ry="7.8"
          transform={`rotate(${lf.r} ${lf.cx} ${lf.cy})`}
          fill="#FFF1BF"
        />
      ))}
    </svg>
  );
}
