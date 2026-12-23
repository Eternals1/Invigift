'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Site } from '@/types';
import {
  CanvasEditablePhoto,
  CanvasEditableText,
  resolveFieldFont,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import styles from './VelvetLetter.module.css';

export type VelvetPageId =
  | 'envelope'
  | 'counter'
  | 'letter'
  | 'film'
  | 'openwhen'
  | 'gift';

const PAGE_ORDER: Array<{ id: VelvetPageId; label: string }> = [
  { id: 'envelope', label: 'Amplop' },
  { id: 'counter', label: 'Waktu Kita' },
  { id: 'letter', label: 'Surat' },
  { id: 'film', label: 'Rol Film' },
  { id: 'openwhen', label: 'Open When' },
  { id: 'gift', label: 'Hadiah' },
];

const PETAL_ASSETS = [
  '/images/velvet-letter/petal-1.png',
  '/images/velvet-letter/petal-3.png',
  '/images/velvet-letter/petal-4.png',
];

// 18 continuous falling ambient petals distributed especially richly along left & right flanks (#6)
const AMBIENT_PETALS = [
  { id: 0, img: PETAL_ASSETS[0], left: 2, size: 30, dur: 11.4, delay: -1.2, sway: 22, op: 0.82 },
  { id: 1, img: PETAL_ASSETS[1], left: 7, size: 24, dur: 13.6, delay: -6.4, sway: -18, op: 0.74 },
  { id: 2, img: PETAL_ASSETS[2], left: 12, size: 32, dur: 10.8, delay: -3.8, sway: 28, op: 0.8 },
  { id: 3, img: PETAL_ASSETS[0], left: 18, size: 22, dur: 14.5, delay: -9.1, sway: -24, op: 0.68 },
  { id: 4, img: PETAL_ASSETS[1], left: 26, size: 25, dur: 12.9, delay: -4.7, sway: 20, op: 0.64 },
  { id: 5, img: PETAL_ASSETS[2], left: 35, size: 21, dur: 15.2, delay: -11.3, sway: -22, op: 0.56 },
  { id: 6, img: PETAL_ASSETS[0], left: 45, size: 24, dur: 13.2, delay: -2.6, sway: 25, op: 0.58 },
  { id: 7, img: PETAL_ASSETS[1], left: 55, size: 22, dur: 14.8, delay: -7.9, sway: -20, op: 0.56 },
  { id: 8, img: PETAL_ASSETS[2], left: 65, size: 26, dur: 12.5, delay: -5.2, sway: 24, op: 0.64 },
  { id: 9, img: PETAL_ASSETS[0], left: 74, size: 23, dur: 13.9, delay: -10.4, sway: -26, op: 0.68 },
  { id: 10, img: PETAL_ASSETS[1], left: 81, size: 29, dur: 11.7, delay: -1.9, sway: 22, op: 0.78 },
  { id: 11, img: PETAL_ASSETS[2], left: 86, size: 25, dur: 13.1, delay: -8.3, sway: -24, op: 0.76 },
  { id: 12, img: PETAL_ASSETS[0], left: 91, size: 33, dur: 10.9, delay: -3.1, sway: 20, op: 0.84 },
  { id: 13, img: PETAL_ASSETS[1], left: 96, size: 27, dur: 12.2, delay: -6.8, sway: -18, op: 0.8 },
  { id: 14, img: PETAL_ASSETS[2], left: 4, size: 26, dur: 12.7, delay: -8.9, sway: 16, op: 0.76 },
  { id: 15, img: PETAL_ASSETS[0], left: 15, size: 28, dur: 11.9, delay: -12.1, sway: -20, op: 0.72 },
  { id: 16, img: PETAL_ASSETS[1], left: 84, size: 31, dur: 11.3, delay: -5.6, sway: 19, op: 0.78 },
  { id: 17, img: PETAL_ASSETS[2], left: 93, size: 24, dur: 14.1, delay: -10.8, sway: -16, op: 0.74 },
];

// Resting scattered border petals framing left & right edges (#6)
const EDGE_RESTING_PETALS = [
  { id: 0, img: PETAL_ASSETS[0], style: { top: '16%', left: '1.2%', '--rp-w': '34px', '--rp-rot': 'rotate(28deg)' } as React.CSSProperties },
  { id: 1, img: PETAL_ASSETS[2], style: { top: '29%', left: '2.4%', '--rp-w': '28px', '--rp-rot': 'rotate(-42deg)' } as React.CSSProperties },
  { id: 2, img: PETAL_ASSETS[1], style: { top: '63%', left: '1.5%', '--rp-w': '36px', '--rp-rot': 'rotate(64deg)' } as React.CSSProperties },
  { id: 3, img: PETAL_ASSETS[0], style: { top: '79%', left: '2.8%', '--rp-w': '30px', '--rp-rot': 'rotate(-18deg)' } as React.CSSProperties },
  { id: 4, img: PETAL_ASSETS[2], style: { top: '19%', right: '1.6%', '--rp-w': '35px', '--rp-rot': 'rotate(-36deg)' } as React.CSSProperties },
  { id: 5, img: PETAL_ASSETS[1], style: { top: '34%', right: '2.5%', '--rp-w': '27px', '--rp-rot': 'rotate(52deg)' } as React.CSSProperties },
  { id: 6, img: PETAL_ASSETS[0], style: { top: '66%', right: '1.4%', '--rp-w': '34px', '--rp-rot': 'rotate(-68deg)' } as React.CSSProperties },
  { id: 7, img: PETAL_ASSETS[2], style: { top: '81%', right: '2.6%', '--rp-w': '31px', '--rp-rot': 'rotate(22deg)' } as React.CSSProperties },
];

// Additional petite edge flowers & petals activated on mobile for lush perimeter density without blocking content
const MOBILE_DENSE_BLOOMS = [
  { id: 0, img: '/images/velvet-letter/dried-rose.png', style: { top: '11%', left: '-18px', '--mf-w': '46px', '--mf-rot': 'rotate(14deg)' } as React.CSSProperties },
  { id: 1, img: '/images/velvet-letter/floral-corner-br.png', style: { top: '25%', left: '-22px', '--mf-w': '52px', '--mf-rot': 'rotate(48deg)' } as React.CSSProperties },
  { id: 2, img: '/images/velvet-letter/dried-rose.png', style: { top: '56%', left: '-16px', '--mf-w': '44px', '--mf-rot': 'rotate(-24deg)' } as React.CSSProperties },
  { id: 3, img: '/images/velvet-letter/floral-corner-tl.png', style: { top: '72%', left: '-24px', '--mf-w': '54px', '--mf-rot': 'rotate(78deg)' } as React.CSSProperties },
  { id: 4, img: '/images/velvet-letter/dried-rose.png', style: { bottom: '12%', left: '-14px', '--mf-w': '42px', '--mf-rot': 'rotate(36deg)' } as React.CSSProperties },
  { id: 5, img: '/images/velvet-letter/dried-rose.png', style: { top: '12%', right: '-18px', '--mf-w': '45px', '--mf-rot': 'rotate(-22deg)' } as React.CSSProperties },
  { id: 6, img: '/images/velvet-letter/floral-corner-tl.png', style: { top: '27%', right: '-24px', '--mf-w': '52px', '--mf-rot': 'rotate(-118deg)' } as React.CSSProperties },
  { id: 7, img: '/images/velvet-letter/dried-rose.png', style: { top: '60%', right: '-16px', '--mf-w': '44px', '--mf-rot': 'rotate(32deg)' } as React.CSSProperties },
  { id: 8, img: '/images/velvet-letter/floral-corner-br.png', style: { top: '74%', right: '-22px', '--mf-w': '50px', '--mf-rot': 'rotate(-56deg)' } as React.CSSProperties },
  { id: 9, img: '/images/velvet-letter/dried-rose.png', style: { bottom: '13%', right: '-14px', '--mf-w': '42px', '--mf-rot': 'rotate(-34deg)' } as React.CSSProperties },
  { id: 10, img: '/images/velvet-letter/dried-rose.png', style: { top: '-16px', left: '24%', '--mf-w': '44px', '--mf-rot': 'rotate(162deg)' } as React.CSSProperties },
  { id: 11, img: '/images/velvet-letter/dried-rose.png', style: { bottom: '-16px', left: '26%', '--mf-w': '44px', '--mf-rot': 'rotate(12deg)' } as React.CSSProperties },
  { id: 12, img: '/images/velvet-letter/dried-rose.png', style: { bottom: '-18px', right: '25%', '--mf-w': '44px', '--mf-rot': 'rotate(-18deg)' } as React.CSSProperties },
];

const MOBILE_DENSE_PETALS = [
  { id: 0, img: PETAL_ASSETS[1], style: { top: '6%', left: '9%', '--mp-w': '16px', '--mp-rot': 'rotate(35deg)' } as React.CSSProperties },
  { id: 1, img: PETAL_ASSETS[0], style: { top: '21%', left: '0.8%', '--mp-w': '17px', '--mp-rot': 'rotate(-52deg)' } as React.CSSProperties },
  { id: 2, img: PETAL_ASSETS[2], style: { top: '35%', left: '1.2%', '--mp-w': '15px', '--mp-rot': 'rotate(82deg)' } as React.CSSProperties },
  { id: 3, img: PETAL_ASSETS[0], style: { top: '49%', left: '0.6%', '--mp-w': '16px', '--mp-rot': 'rotate(-18deg)' } as React.CSSProperties },
  { id: 4, img: PETAL_ASSETS[1], style: { top: '87%', left: '3.2%', '--mp-w': '17px', '--mp-rot': 'rotate(44deg)' } as React.CSSProperties },
  { id: 5, img: PETAL_ASSETS[2], style: { top: '92%', left: '16%', '--mp-w': '15px', '--mp-rot': 'rotate(-66deg)' } as React.CSSProperties },
  { id: 6, img: PETAL_ASSETS[0], style: { top: '8%', right: '11%', '--mp-w': '16px', '--mp-rot': 'rotate(-28deg)' } as React.CSSProperties },
  { id: 7, img: PETAL_ASSETS[2], style: { top: '23%', right: '0.8%', '--mp-w': '17px', '--mp-rot': 'rotate(54deg)' } as React.CSSProperties },
  { id: 8, img: PETAL_ASSETS[1], style: { top: '38%', right: '1.2%', '--mp-w': '15px', '--mp-rot': 'rotate(-74deg)' } as React.CSSProperties },
  { id: 9, img: PETAL_ASSETS[0], style: { top: '52%', right: '0.6%', '--mp-w': '16px', '--mp-rot': 'rotate(24deg)' } as React.CSSProperties },
  { id: 10, img: PETAL_ASSETS[1], style: { top: '86%', right: '3.4%', '--mp-w': '17px', '--mp-rot': 'rotate(-42deg)' } as React.CSSProperties },
  { id: 11, img: PETAL_ASSETS[2], style: { top: '93%', right: '17%', '--mp-w': '15px', '--mp-rot': 'rotate(62deg)' } as React.CSSProperties },
];

const MOBILE_EXTRA_FALLING_PETALS = [
  { id: 'mf0', img: PETAL_ASSETS[0], left: 3, size: 15, dur: 9.8, delay: -2.1, sway: 10, op: 0.72 },
  { id: 'mf1', img: PETAL_ASSETS[1], left: 6, size: 14, dur: 11.2, delay: -5.4, sway: -8, op: 0.68 },
  { id: 'mf2', img: PETAL_ASSETS[2], left: 10, size: 16, dur: 10.4, delay: -8.2, sway: 11, op: 0.7 },
  { id: 'mf3', img: PETAL_ASSETS[0], left: 89, size: 15, dur: 10.1, delay: -1.6, sway: -10, op: 0.7 },
  { id: 'mf4', img: PETAL_ASSETS[1], left: 93, size: 14, dur: 11.5, delay: -4.9, sway: 9, op: 0.68 },
  { id: 'mf5', img: PETAL_ASSETS[2], left: 96, size: 16, dur: 9.6, delay: -7.7, sway: -11, op: 0.72 },
  { id: 'mf6', img: PETAL_ASSETS[0], left: 22, size: 13, dur: 12.6, delay: -3.3, sway: 9, op: 0.45 },
  { id: 'mf7', img: PETAL_ASSETS[2], left: 78, size: 13, dur: 12.9, delay: -6.5, sway: -9, op: 0.45 },
];

// Deterministic Sakura-style "pile up & wind blow" curtain using ONLY fresh red roses & red petals (no dried roses)
const CURTAIN_AVALANCHE_FLOWERS = Array.from({ length: 140 }, (_, i) => {
  const hash = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const isFlower = i % 3 === 0; // 33% lush fresh red roses, 67% fresh red rose petals
  const img = isFlower
    ? '/images/velvet-letter/floral-corner-br.png'
    : PETAL_ASSETS[i % PETAL_ASSETS.length];
  const size = isFlower
    ? Math.round(hash(i * 3 + 1) * 145 + 150)
    : Math.round(hash(i * 3 + 2) * 58 + 56);
  const left = Number((hash(i * 5 + 3) * 140 - 20).toFixed(2));
  const top = Number((hash(i * 7 + 4) * 140 - 20).toFixed(2));
  const rot = Math.round(hash(i * 11 + 5) * 360);
  const enterDelay = Number((hash(i * 13 + 6) * 0.7).toFixed(3));
  const windDelay = Number((1.3 + hash(i * 17 + 7) * 0.5).toFixed(3));
  const windX = Number((hash(i * 19 + 8) * 80 + 100).toFixed(1));
  const windY = Number(((hash(i * 23 + 9) * 100 - 50) - 40).toFixed(1));
  const windRot = Math.round(hash(i * 29 + 10) * 720);
  return {
    id: i,
    img,
    size,
    left,
    top,
    rot,
    enterDelay,
    windDelay,
    windX,
    windY,
    windRot,
  };
});

const BURST_PETALS = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  img: PETAL_ASSETS[i % PETAL_ASSETS.length],
  left: 4 + ((i * 37) % 92),
  size: 26 + (i % 4) * 7,
  dur: 3.1 + (i % 5) * 0.42,
  delay: (i % 6) * 0.1,
  sway: (i % 2 === 0 ? 1 : -1) * (24 + (i % 4) * 14),
}));

const DEFAULT_MEMORIES = [
  { date: 'Awal Cerita', note: 'Hari ketika obrolan sederhana berubah jadi rasa nyaman yang tidak ingin cepat selesai.' },
  { date: 'Sore Favorit', note: 'Berjalan pelan tanpa buru-buru, rasanya waktu selalu terasa singkat kalau bersamamu.' },
  { date: 'Tawa Kecil', note: 'Hal-hal sepele yang entah kenapa selalu jadi kenangan paling hangat di kepala.' },
  { date: 'Jarak & Rindu', note: 'Sejauh apa pun harinya, pulang paling tenang tetap saat mendengar kabarmu.' },
  { date: 'Melewati Banyak Hal', note: 'Terima kasih sudah tetap menggenggam tangan ini baik di hari cerah maupun lelah.' },
  { date: 'Hari Ini & Nanti', note: 'Masih banyak halaman baru yang ingin kutulis pelan-pelan bersamamu.' },
];

const DEFAULT_OPEN_WHEN = [
  {
    label: 'Buka saat kamu kangen',
    msg: 'Pejamkan mata sebentar dan tarik napas pelan. Jarak ini cuma sementara, dan rinduku selalu pulang ke nama yang sama: kamu. Tunggu waktu kita bertemu sebentar lagi ya.',
  },
  {
    label: 'Buka saat harimu berat',
    msg: 'Kamu tidak harus selalu kuat sendirian hari ini. Tidak apa-apa istirahat sejenak. Aku bangga sekali melihat sejauh mana kamu sudah bertahan.',
  },
  {
    label: 'Buka saat butuh senyum',
    msg: 'Ingat betapa beruntungnya aku bisa mengenalmu. Dari sekian banyak kemungkinan di dunia, bertemu denganmu tetap hal favorit yang pernah terjadi.',
  },
  {
    label: 'Buka sebelum kamu tidur',
    msg: 'Simpan semua lelah hari ini, besok kita mulai lagi pelan-pelan. Selamat istirahat, semoga mimpimu sehangat doa baikku untukmu malam ini.',
  },
];

const DEFAULT_VOUCHERS = [
  {
    title: 'Satu Kali Makan Malam Pilihanmu',
    desc: 'Bebas tentukan tempat dan menu favoritmu kapan pun kamu mau, sepenuhnya ditraktir.',
  },
  {
    title: 'Hari Tanpa Bantahan Seharian',
    desc: 'Berlaku untuk satu hari penuh mengikuti rencana jalan-jalan atau film pilihanmu.',
  },
  {
    title: 'Pelukan Panjang & Waktu Mendengar',
    desc: 'Bisa ditukar kapan saja saat kamu butuh tempat cerita paling aman tanpa dihakimi.',
  },
];

const isMedia = (val: unknown): val is string =>
  typeof val === 'string' &&
  val.length > 0 &&
  (val.startsWith('data:') ||
    val.startsWith('http://') ||
    val.startsWith('https://') ||
    val.startsWith('/'));

function EmptyPhotoIcon({ label }: { label: string }) {
  return (
    <div className={styles.photoEmptySlot}>
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
        <circle cx="12" cy="13" r="3" />
      </svg>
      <span className={styles.photoEmptyLabel}>{label}</span>
    </div>
  );
}

interface ScratchFoilOverlayProps {
  revealed: boolean;
  onRevealComplete: () => void;
}

function ScratchFoilOverlay({ revealed, onRevealComplete }: ScratchFoilOverlayProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const completedRef = useRef(false);
  const strokeCountRef = useRef(0);
  const [coinPos, setCoinPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    completedRef.current = revealed;
    if (revealed) return;

    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const w = Math.max(280, wrap.clientWidth || 360);
    const h = Math.max(170, wrap.clientHeight || 220);
    canvas.width = w;
    canvas.height = h;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const paintFoilText = () => {
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(212, 180, 124, 0.34)');
      grad.addColorStop(0.5, 'rgba(255, 246, 224, 0.25)');
      grad.addColorStop(1, 'rgba(176, 138, 86, 0.38)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(127, 29, 58, 0.26)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(10, 10, w - 20, h - 20);

      ctx.fillStyle = 'rgba(78, 46, 32, 0.85)';
      ctx.font = '700 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Gosok Perlahan Untuk Membuka Hadiah', w / 2, h / 2 - 8);
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillStyle = 'rgba(96, 58, 42, 0.76)';
      ctx.fillText('Gunakan jari atau kursor di permukaan foil ini', w / 2, h / 2 + 13);
      ctx.restore();
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(img, 0, 0, w, h);
      paintFoilText();
    };
    img.onerror = () => {
      ctx.fillStyle = '#D8C39E';
      ctx.fillRect(0, 0, w, h);
      paintFoilText();
    };
    img.src = '/images/velvet-letter/scratch-foil.jpg';
  }, [revealed]);

  const scratchAt = useCallback(
    (clientX: number, clientY: number) => {
      if (completedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;

      setCoinPos({
        x: clientX - rect.left,
        y: clientY - rect.top,
      });

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      strokeCountRef.current += 1;
      if (strokeCountRef.current % 9 === 0) {
        try {
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let cleared = 0;
          let total = 0;
          for (let i = 3; i < data.length; i += 32) {
            total += 1;
            if (data[i] < 90) cleared += 1;
          }
          if (total > 0 && cleared / total >= 0.44) {
            completedRef.current = true;
            setCoinPos(null);
            onRevealComplete();
          }
        } catch {}
      }
    },
    [onRevealComplete]
  );

  return (
    <>
      <div
        ref={wrapRef}
        className={`${styles.scratchCanvasWrap} ${
          revealed ? styles.scratchCanvasRevealed : ''
        }`}
        onPointerDown={(e) => {
          if (revealed) return;
          isDrawingRef.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!isDrawingRef.current || revealed) return;
          scratchAt(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          isDrawingRef.current = false;
          setCoinPos(null);
          try {
            e.currentTarget.releasePointerCapture(e.pointerId);
          } catch {}
        }}
        onPointerCancel={() => {
          isDrawingRef.current = false;
          setCoinPos(null);
        }}
      >
        <canvas ref={canvasRef} className={styles.scratchCanvas} />
        {!revealed && coinPos && (
          <img
            src="/images/velvet-letter/scratch-coin.png"
            alt=""
            className={styles.floatingCoin}
            style={{ left: `${coinPos.x}px`, top: `${coinPos.y}px` }}
          />
        )}
      </div>
      {!revealed && !coinPos && (
        <img
          src="/images/velvet-letter/scratch-coin.png"
          alt=""
          className={`${styles.floatingCoin} ${styles.floatingCoinIdle}`}
        />
      )}
    </>
  );
}

interface FlyingPaperState {
  key: number;
  targetIdx: number;
  left: number;
  top: number;
  width: number;
  height: number;
  startX: number;
  startY: number;
}

export default function VelvetLetter({
  site,
  editorBridge,
}: {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}) {
  const c = (site.customization || {}) as Record<string, any>;
  const fieldFonts = c.fieldFonts as Record<string, string> | undefined;

  const fnt = useCallback(
    (fieldId: string, fallback = "'Cormorant Garamond', Georgia, serif") =>
      resolveFieldFont(fieldId, fieldFonts, site.font, fallback),
    [fieldFonts, site.font]
  );

  const [currentPage, setCurrentPage] = useState<VelvetPageId>('envelope');
  const [unsealStage, setUnsealStage] = useState<0 | 1 | 2 | 3>(0);
  const [flowerCurtainPhase, setFlowerCurtainPhase] = useState<
    'idle' | 'covering' | 'clearing'
  >('idle');
  const [curtainRunKey, setCurtainRunKey] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [burstKey, setBurstKey] = useState<number>(0);

  const [activeFilmIdx, setActiveFilmIdx] = useState<number>(0);
  const [openedEnvelopes, setOpenedEnvelopes] = useState<Record<number, boolean>>({ 0: true });
  const [activeOpenIdx, setActiveOpenIdx] = useState<number>(0);
  const [flyingPaper, setFlyingPaper] = useState<FlyingPaperState | null>(null);

  const [claimedVouchers, setClaimedVouchers] = useState<Record<number, boolean>>({});
  const [foilRevealed, setFoilRevealed] = useState<boolean>(false);
  const [editorTestFoilMode, setEditorTestFoilMode] = useState<boolean>(false);

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const flyTimerRef = useRef<number | null>(null);

  // Reference probe to normalize position:fixed coordinates both inside transformed editor canvas and standalone page
  const fixedOriginProbeRef = useRef<HTMLDivElement | null>(null);
  const miniEnvRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const notePaperStageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (flyTimerRef.current !== null) window.clearTimeout(flyTimerRef.current);
    };
  }, []);

  // Sync activePageId & activeSlideIndex from Template Editor
  useEffect(() => {
    if (!editorBridge?.activePageId) return;
    const incoming = editorBridge.activePageId as VelvetPageId;
    if (PAGE_ORDER.some((p) => p.id === incoming)) {
      setCurrentPage(incoming);
    }
  }, [editorBridge?.activePageId]);

  useEffect(() => {
    if (
      typeof editorBridge?.activeSlideIndex === 'number' &&
      editorBridge.activeSlideIndex >= 0 &&
      editorBridge.activeSlideIndex < 6
    ) {
      setActiveFilmIdx(editorBridge.activeSlideIndex);
    }
  }, [editorBridge?.activeSlideIndex]);

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const filmMatch = sel.match(/^memory_([1-6])/);
    if (filmMatch) {
      setActiveFilmIdx(Number(filmMatch[1]) - 1);
    }
    const openMatch = sel.match(/^open_([1-4])/);
    if (openMatch) {
      const idx = Number(openMatch[1]) - 1;
      setActiveOpenIdx(idx);
      setOpenedEnvelopes((prev) => ({ ...prev, [idx]: true }));
    }
  }, [editorBridge?.selectedFieldId]);

  const navigateToPage = useCallback(
    (next: VelvetPageId) => {
      setCurrentPage(next);
      editorBridge?.onActivePageChange(next);
    },
    [editorBridge]
  );

  const triggerPetalBurst = useCallback(() => {
    setBurstKey((k) => k + 1);
  }, []);

  const songSrc = isMedia(c.song) ? c.song : '';

  const startMusicIfAvailable = useCallback(() => {
    const el = audioRef.current;
    if (!el || !songSrc) return;
    el.play()
      .then(() => setIsPlaying(true))
      .catch(() => {});
  }, [songSrc]);

  const toggleMusic = useCallback(() => {
    const el = audioRef.current;
    if (!el || !songSrc) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      el.pause();
      setIsPlaying(false);
    }
  }, [songSrc]);

  const recipientName = String(c.recipient_name || '').trim() || 'Nadia';
  const senderName = String(c.sender_name || '').trim() || 'Raka';
  const defaultInitials = `${senderName.charAt(0).toUpperCase()}&${recipientName
    .charAt(0)
    .toUpperCase()}`;
  const rawInitials = String(c.seal_initials || '').trim();

  // Envelope Unseal + Pure Dense Speed-Ramped Flower Curtain Transition (#3)
  const handleTriggerUnseal = (stayOnPageInEditor = false) => {
    if (unsealStage > 0 || flowerCurtainPhase !== 'idle') return;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    startMusicIfAvailable();
    setUnsealStage(1);

    const tFlap = window.setTimeout(() => setUnsealStage(2), 360);
    const tRiseAndAvalanche = window.setTimeout(() => {
      setUnsealStage(3);
      setCurtainRunKey((k) => k + 1);
      setFlowerCurtainPhase('covering');
    }, 780);

    // Swap to Page 2 cleanly right at full pile-up coverage (+1200ms) right before the wind sweeps them away (+1300ms)
    const tPeakSwitch = window.setTimeout(() => {
      setUnsealStage(0);
      if (!(editorBridge && stayOnPageInEditor)) {
        navigateToPage('counter');
      }
      setFlowerCurtainPhase('clearing');
    }, 1980);

    const tClearDone = window.setTimeout(() => {
      setFlowerCurtainPhase('idle');
    }, 3450);

    timersRef.current.push(tFlap, tRiseAndAvalanche, tPeakSwitch, tClearDone);
  };

  // Page 5 Mini Envelope Click -> Eject paper out of envelope & fly smoothly onto reading stage (#10)
  const handleSelectMiniEnvelope = useCallback(
    (idx: number) => {
      setOpenedEnvelopes((prev) => ({ ...prev, [idx]: true }));

      const envEl = miniEnvRefs.current[idx];
      const stageEl = notePaperStageRef.current;
      const originEl = fixedOriginProbeRef.current;

      if (envEl && stageEl) {
        const originRect = originEl?.getBoundingClientRect() ?? { left: 0, top: 0 };
        const envRect = envEl.getBoundingClientRect();
        const stageRect = stageEl.getBoundingClientRect();

        const stageLeft = stageRect.left - originRect.left;
        const stageTop = stageRect.top - originRect.top;
        const envCenterX = envRect.left - originRect.left + envRect.width / 2;
        const envCenterY = envRect.top - originRect.top + envRect.height * 0.44;
        const stageCenterX = stageLeft + stageRect.width / 2;
        const stageCenterY = stageTop + stageRect.height / 2;

        if (flyTimerRef.current !== null) {
          window.clearTimeout(flyTimerRef.current);
        }

        setFlyingPaper({
          key: Date.now(),
          targetIdx: idx,
          left: stageLeft,
          top: stageTop,
          width: stageRect.width,
          height: Math.max(240, stageRect.height),
          startX: envCenterX - stageCenterX,
          startY: envCenterY - stageCenterY,
        });

        flyTimerRef.current = window.setTimeout(() => {
          setActiveOpenIdx(idx);
          setFlyingPaper(null);
          flyTimerRef.current = null;
        }, 840);
      } else {
        setActiveOpenIdx(idx);
      }
    },
    []
  );

  // Togetherness elapsed / countdown timer calculation
  const counterStats = useMemo(() => {
    const rawDate = String(c.special_date || '').trim();
    let targetMs: number;
    let formattedDate: string;

    if (rawDate) {
      const parsed = new Date(`${rawDate}T00:00:00`);
      targetMs = Number.isNaN(parsed.getTime())
        ? nowMs - 365 * 86400 * 1000
        : parsed.getTime();
      formattedDate = Number.isNaN(parsed.getTime())
        ? '14 Februari 2024'
        : parsed.toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
    } else {
      const d = new Date(2024, 1, 14);
      targetMs = d.getTime();
      formattedDate = '14 Februari 2024';
    }

    const diffSec = Math.max(0, Math.floor(Math.abs(nowMs - targetMs) / 1000));
    const days = Math.floor(diffSec / 86400);
    const hours = Math.floor((diffSec % 86400) / 3600);
    const minutes = Math.floor((diffSec % 3600) / 60);
    const seconds = diffSec % 60;

    return {
      days: String(days),
      hours: String(hours).padStart(2, '0'),
      minutes: String(minutes).padStart(2, '0'),
      seconds: String(seconds).padStart(2, '0'),
      formattedDate,
    };
  }, [c.special_date, nowMs]);

  const showFoilLayer = editorBridge ? editorTestFoilMode && !foilRevealed : !foilRevealed;

  return (
    <div className={`${styles.root} ${editorBridge ? styles.rootInEditor : ''}`}>
      {/* Zero-size fixed coordinate reference probe */}
      <div
        ref={fixedOriginProbeRef}
        style={{ position: 'fixed', top: 0, left: 0, width: 0, height: 0, pointerEvents: 'none' }}
        aria-hidden="true"
      />

      {songSrc && <audio ref={audioRef} src={songSrc} loop preload="metadata" />}

      {/* Ambient Afternoon Linen Desk & Sunlight */}
      <div className={styles.linenVignette} aria-hidden="true" />
      <div className={styles.sunlightGobo} aria-hidden="true" />

      {/* Lush Botanical Flowers & Resting Petals Framing Every Page's Edges (#6) */}
      <div className={styles.botanicalPerimeter} aria-hidden="true">
        <img
          src="/images/velvet-letter/floral-corner-tl.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeTopLeft}`}
        />
        <img
          src="/images/velvet-letter/dried-rose.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeMidLeft}`}
        />
        <img
          src="/images/velvet-letter/floral-corner-br.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeBottomLeft}`}
        />
        <img
          src="/images/velvet-letter/floral-corner-br.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeTopRight}`}
        />
        <img
          src="/images/velvet-letter/dried-rose.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeMidRight}`}
        />
        <img
          src="/images/velvet-letter/floral-corner-tl.png"
          alt=""
          className={`${styles.edgeFlower} ${styles.edgeBottomRight}`}
        />

        {EDGE_RESTING_PETALS.map((rp) => (
          <img
            key={rp.id}
            src={rp.img}
            alt=""
            className={styles.edgeRestingPetal}
            style={rp.style}
          />
        ))}

        {MOBILE_DENSE_BLOOMS.map((mb) => (
          <img
            key={`mb-${mb.id}`}
            src={mb.img}
            alt=""
            className={styles.mobileExtraFlower}
            style={mb.style}
          />
        ))}

        {MOBILE_DENSE_PETALS.map((mp) => (
          <img
            key={`mp-${mp.id}`}
            src={mp.img}
            alt=""
            className={styles.mobileExtraPetal}
            style={mp.style}
          />
        ))}
      </div>

      {/* Continuous Falling Rose Petals & Celebration Burst */}
      <div className={styles.petalField} aria-hidden="true">
        {AMBIENT_PETALS.map((p) => (
          <div
            key={p.id}
            className={`${styles.fallingPetal} ${
              p.left >= 22 && p.left <= 78 ? styles.fallingPetalCenter : ''
            }`}
            style={
              {
                '--p-left': `${p.left}%`,
                '--p-size': `${p.size}px`,
                '--p-dur': `${p.dur}s`,
                '--p-delay': `${p.delay}s`,
                '--p-sway': `${p.sway}px`,
                '--p-op': p.op,
              } as React.CSSProperties
            }
          >
            <img src={p.img} alt="" className={styles.petalImg} />
          </div>
        ))}

        {MOBILE_EXTRA_FALLING_PETALS.map((p) => (
          <div
            key={p.id}
            className={`${styles.fallingPetal} ${styles.mobileOnlyFallingPetal}`}
            style={
              {
                '--p-left': `${p.left}%`,
                '--p-size': `${p.size}px`,
                '--p-dur': `${p.dur}s`,
                '--p-delay': `${p.delay}s`,
                '--p-sway': `${p.sway}px`,
                '--p-op': p.op,
              } as React.CSSProperties
            }
          >
            <img src={p.img} alt="" className={styles.petalImg} />
          </div>
        ))}

        {burstKey > 0 &&
          BURST_PETALS.map((bp) => (
            <div
              key={`burst-${burstKey}-${bp.id}`}
              className={`${styles.fallingPetal} ${styles.fallingPetalBurst}`}
              style={
                {
                  '--p-left': `${bp.left}%`,
                  '--p-size': `${bp.size}px`,
                  '--p-dur': `${bp.dur}s`,
                  '--p-delay': `${bp.delay}s`,
                  '--p-sway': `${bp.sway}px`,
                } as React.CSSProperties
              }
            >
              <img src={bp.img} alt="" className={styles.petalImg} />
            </div>
          ))}
      </div>

      {/* Sakura-Style Pile-Up & Wind-Blow Red Rose Curtain Transition */}
      {flowerCurtainPhase !== 'idle' && (
        <div
          key={`curtain-${curtainRunKey}`}
          className={styles.flowerCurtainOverlay}
          aria-hidden="true"
        >
          {CURTAIN_AVALANCHE_FLOWERS.map((cf) => (
            <div
              key={cf.id}
              className={styles.curtainPileAnchor}
              style={
                {
                  top: `${cf.top}%`,
                  left: `${cf.left}%`,
                  animationDelay: `${cf.enterDelay}s`,
                } as React.CSSProperties
              }
            >
              <div
                className={styles.curtainWindActor}
                style={
                  {
                    animationDelay: `${cf.windDelay}s`,
                    '--wx': `${cf.windX}vw`,
                    '--wy': `${cf.windY}vh`,
                    '--wrot': `${cf.windRot}deg`,
                  } as React.CSSProperties
                }
              >
                <img
                  src={cf.img}
                  alt=""
                  loading="eager"
                  className={styles.curtainFlowerItem}
                  style={{
                    width: `${cf.size}px`,
                    height: `${cf.size}px`,
                    transform: `rotate(${cf.rot}deg)`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Flying Note Paper Actor (Page 5 Mini Envelope -> Reading Area #10) */}
      {flyingPaper && (
        <div
          key={flyingPaper.key}
          className={styles.flyingPaperActor}
          style={
            {
              left: `${flyingPaper.left}px`,
              top: `${flyingPaper.top}px`,
              width: `${flyingPaper.width}px`,
              height: `${flyingPaper.height}px`,
              '--fp-start-x': `${flyingPaper.startX}px`,
              '--fp-start-y': `${flyingPaper.startY}px`,
            } as React.CSSProperties
          }
          aria-hidden="true"
        />
      )}

      {/* Persistent Mini Vinyl Turntable Dock */}
      {(songSrc || editorBridge || c.song_title) && (
        <div className={styles.turntableDock}>
          <button
            type="button"
            className={styles.turntableBtn}
            onClick={toggleMusic}
            aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
            title={songSrc ? (isPlaying ? 'Jeda lagu' : 'Putar lagu') : 'Unggah lagu di panel edit'}
          >
            <img
              src="/images/velvet-letter/music-disc.png"
              alt=""
              className={`${styles.vinylDisc} ${
                isPlaying ? styles.vinylDiscPlaying : ''
              }`}
            />
            <img
              src="/images/velvet-letter/music-arm.png"
              alt=""
              className={`${styles.vinylArm} ${
                isPlaying ? styles.vinylArmPlaying : ''
              }`}
            />
          </button>
          <div className={styles.songMetaCol}>
            <span className={styles.songTinyTag}>
              {isPlaying ? 'Memutar' : 'Lagu Kita'}
            </span>
            <CanvasEditableText
              tag="span"
              fieldId="song_title"
              value={String(c.song_title || '')}
              fallback="Melodi Untukmu"
              fontFamily={fnt('song_title')}
              maxLength={60}
              bridge={editorBridge}
              className={styles.songTitleText}
            />
          </div>
        </div>
      )}

      {/* Main 6-Page Interactive Stage */}
      <div
        className={`${styles.stageWrap} ${
          editorBridge ? styles.stageWrapInEditor : ''
        }`}
      >
        {/* PAGE 1: 3D Velvet Envelope, Silk Ribbon & Wax Seal */}
        {currentPage === 'envelope' && (
          <div className={styles.pageScene} key="scene-envelope">
            <p className={styles.kickerLabel}>Surat Istimewa Untuk</p>
            <CanvasEditableText
              tag="h1"
              fieldId="recipient_name"
              value={String(c.recipient_name || '')}
              fallback="Nadia"
              fontFamily={fnt('recipient_name')}
              maxLength={40}
              bridge={editorBridge}
              className={styles.recipientHeroName}
            />

            <div
              className={`${styles.envelopeStage} ${
                unsealStage > 0 ? styles.envelopeStageOpening : ''
              }`}
            >
              <div className={styles.envelopeShadow} />
              <img
                src="/images/velvet-letter/envelope-back.png"
                alt=""
                className={styles.envBackImg}
                draggable={false}
              />

              {/* Inner Note Paper Card with Postage & Postmark */}
              <div
                className={`${styles.innerLetterPeek} ${
                  unsealStage >= 3 ? styles.innerLetterPeekRising : ''
                }`}
              >
                <div className={styles.stampCluster}>
                  <img
                    src="/images/velvet-letter/postage-stamp.png"
                    alt=""
                    className={styles.postageImg}
                  />
                  <img
                    src="/images/velvet-letter/postmark-stamp.png"
                    alt=""
                    className={styles.postmarkImg}
                  />
                </div>
                <div className={styles.peekTextBlock}>
                  <CanvasEditableText
                    tag="p"
                    fieldId="envelope_tagline"
                    value={String(c.envelope_tagline || '')}
                    fallback="Sebuah surat kecil & kejutan yang kusimpan khusus untukmu."
                    fontFamily={fnt('envelope_tagline')}
                    multiline
                    maxLength={120}
                    bridge={editorBridge}
                    className={styles.peekTagline}
                  />
                </div>
              </div>

              <img
                src="/images/velvet-letter/envelope-front.png"
                alt=""
                className={styles.envFrontImg}
                draggable={false}
              />

              <div
                className={`${styles.envFlapWrap} ${
                  unsealStage >= 2 ? styles.envFlapWrapOpen : ''
                }`}
              >
                <img
                  src="/images/velvet-letter/envelope-flap.png"
                  alt=""
                  className={styles.envFlapImg}
                  draggable={false}
                />
              </div>

              <img
                src="/images/velvet-letter/ribbon-band.png"
                alt=""
                className={`${styles.ribbonBandImg} ${
                  unsealStage >= 1 ? styles.ribbonUntied : ''
                }`}
                draggable={false}
              />
              <img
                src="/images/velvet-letter/ribbon-bow.png"
                alt=""
                className={`${styles.ribbonBowImg} ${
                  unsealStage >= 1 ? styles.ribbonBowUntied : ''
                }`}
                draggable={false}
              />

              <button
                type="button"
                className={`${styles.waxSealBtn} ${
                  unsealStage === 1
                    ? styles.waxSealCracking
                    : unsealStage >= 2
                    ? styles.waxSealGone
                    : ''
                }`}
                onClick={() => {
                  if (editorBridge) {
                    editorBridge.onSelectField('seal_initials');
                  } else {
                    handleTriggerUnseal(false);
                  }
                }}
                aria-label="Ketuk segel lilin untuk membuka surat"
              >
                <img
                  src={
                    unsealStage >= 1
                      ? '/images/velvet-letter/wax-seal-cracked.png'
                      : '/images/velvet-letter/wax-seal.png'
                  }
                  alt=""
                  className={styles.waxSealImg}
                  draggable={false}
                />
                <CanvasEditableText
                  tag="span"
                  fieldId="seal_initials"
                  value={rawInitials}
                  fallback={defaultInitials}
                  fontFamily={fnt('seal_initials')}
                  maxLength={5}
                  bridge={editorBridge}
                  className={styles.waxInitials}
                />
              </button>
            </div>

            {!editorBridge ? (
              <p className={styles.unsealHint}>Ketuk segel lilin untuk membuka surat</p>
            ) : (
              <button
                type="button"
                className={`${styles.secondaryPlaqueBtn} ${styles.secondaryPlaqueBtnWide}`}
                onClick={() => handleTriggerUnseal(true)}
              >
                Putar Pratinjau Buka Amplop
              </button>
            )}

            <p className={styles.fromSubtleLine}>
              Dari{' '}
              <CanvasEditableText
                tag="span"
                fieldId="sender_name"
                value={String(c.sender_name || '')}
                fallback="Raka"
                fontFamily={fnt('sender_name')}
                maxLength={40}
                bridge={editorBridge}
              />
            </p>
          </div>
        )}

        {/* PAGE 2: Baroque Gold Frame (Full Arch Mask #1) & Live Togetherness Counter */}
        {currentPage === 'counter' && (
          <div className={styles.pageScene} key="scene-counter">
            <div className={styles.parchmentSheet}>
              <img
                src="/images/velvet-letter/photo-corner.png"
                alt=""
                className={`${styles.brassCorner} ${styles.brassCornerTL}`}
              />
              <img
                src="/images/velvet-letter/photo-corner.png"
                alt=""
                className={`${styles.brassCorner} ${styles.brassCornerTR}`}
              />
              <img
                src="/images/velvet-letter/photo-corner.png"
                alt=""
                className={`${styles.brassCorner} ${styles.brassCornerBR}`}
              />
              <img
                src="/images/velvet-letter/photo-corner.png"
                alt=""
                className={`${styles.brassCorner} ${styles.brassCornerBL}`}
              />

              <div className={styles.counterSpread}>
                <div className={styles.portraitMount}>
                  <CanvasEditablePhoto
                    fieldId="hero_photo"
                    bridge={editorBridge}
                    className={styles.archPhotoSlot}
                  >
                    {isMedia(c.hero_photo) ? (
                      <img
                        src={c.hero_photo}
                        alt={recipientName}
                        className={styles.photoFill}
                        draggable={false}
                      />
                    ) : (
                      <EmptyPhotoIcon label="Foto Utama Kita" />
                    )}
                  </CanvasEditablePhoto>

                  <img
                    src="/images/velvet-letter/arch-frame.png"
                    alt=""
                    className={styles.archFrameImg}
                    draggable={false}
                  />
                  <img
                    src="/images/velvet-letter/dried-rose.png"
                    alt=""
                    className={styles.driedRoseAccent}
                    draggable={false}
                  />
                </div>

                <div className={styles.counterInfoCol}>
                  <img
                    src="/images/velvet-letter/divider-ornament.png"
                    alt=""
                    className={styles.dividerFlourish}
                  />

                  <CanvasEditableText
                    tag="h2"
                    fieldId="counter_title"
                    value={String(c.counter_title || '')}
                    fallback="Setiap Detik Bersamamu"
                    fontFamily={fnt('counter_title')}
                    maxLength={60}
                    bridge={editorBridge}
                    className={styles.counterHeading}
                  />

                  <CanvasEditableText
                    tag="p"
                    fieldId="counter_subtitle"
                    value={String(c.counter_subtitle || '')}
                    fallback="Sejak hari pertama cerita kita dimulai, waktu terasa jauh lebih berarti."
                    fontFamily={fnt('counter_subtitle')}
                    multiline
                    maxLength={140}
                    bridge={editorBridge}
                    className={styles.counterSub}
                  />

                  <div className={styles.counterGrid}>
                    <div className={styles.counterCell}>
                      <span className={styles.counterNum}>{counterStats.days}</span>
                      <span className={styles.counterUnit}>Hari</span>
                    </div>
                    <div className={styles.counterCell}>
                      <span className={styles.counterNum}>{counterStats.hours}</span>
                      <span className={styles.counterUnit}>Jam</span>
                    </div>
                    <div className={styles.counterCell}>
                      <span className={styles.counterNum}>{counterStats.minutes}</span>
                      <span className={styles.counterUnit}>Menit</span>
                    </div>
                    <div className={styles.counterCell}>
                      <span className={styles.counterNum}>{counterStats.seconds}</span>
                      <span className={styles.counterUnit}>Detik</span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <span
                      className={styles.sinceDatePill}
                      onClick={() => editorBridge?.onSelectField('special_date')}
                      style={{ cursor: editorBridge ? 'pointer' : 'default' }}
                    >
                      Sejak {counterStats.formattedDate}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.primaryPlaqueBtn}
              onClick={() => navigateToPage('letter')}
            >
              Baca Surat Untukmu
            </button>
          </div>
        )}

        {/* PAGE 3: 3D Unfolding Cotton Love Letter */}
        {currentPage === 'letter' && (
          <div className={styles.pageScene} key="scene-letter">
            <div className={styles.letterSheet}>
              <img
                src="/images/velvet-letter/floral-corner-tl.png"
                alt=""
                className={styles.floralTL}
              />
              <img
                src="/images/velvet-letter/floral-corner-br.png"
                alt=""
                className={styles.floralBR}
              />

              <div className={styles.letterHeaderRow}>
                <CanvasEditableText
                  tag="h2"
                  fieldId="letter_greeting"
                  value={String(c.letter_greeting || '')}
                  fallback={`Untuk ${recipientName} tersayang,`}
                  fontFamily={fnt('letter_greeting')}
                  maxLength={60}
                  bridge={editorBridge}
                  className={styles.letterGreeting}
                />
                <div className={styles.stampCluster}>
                  <img
                    src="/images/velvet-letter/postage-stamp.png"
                    alt=""
                    className={styles.postageImg}
                  />
                  <img
                    src="/images/velvet-letter/postmark-stamp.png"
                    alt=""
                    className={styles.postmarkImg}
                  />
                </div>
              </div>

              <div className={styles.foldSegment}>
                <CanvasEditableText
                  tag="p"
                  fieldId="letter_p1"
                  value={String(c.letter_p1 || '')}
                  fallback="Ada banyak hal yang sering ingin kusampaikan secara langsung, tapi kadang kata-kata terasa kurang cukup setiap kali kita sedang bertatapan. Jadi kutulis semuanya pelan-pelan di halaman kecil ini untukmu."
                  fontFamily={fnt('letter_p1')}
                  multiline
                  maxLength={420}
                  bridge={editorBridge}
                  className={styles.letterParagraph}
                />
              </div>

              <div className={styles.foldSegment}>
                <CanvasEditableText
                  tag="p"
                  fieldId="letter_p2"
                  value={String(c.letter_p2 || '')}
                  fallback="Terima kasih sudah hadir dengan cara yang begitu hangat, sabar mendengar cerita-cerita kecilku, dan membuat hari-hari biasa terasa jauh lebih ringan dilalui berdua."
                  fontFamily={fnt('letter_p2')}
                  multiline
                  maxLength={420}
                  bridge={editorBridge}
                  className={styles.letterParagraph}
                />
              </div>

              <div className={styles.foldSegment}>
                <CanvasEditableText
                  tag="p"
                  fieldId="letter_p3"
                  value={String(c.letter_p3 || '')}
                  fallback="Semoga di setiap langkah ke depan, kita selalu punya ruang untuk saling menjaga, tertawa bersama, dan merayakan banyak momen indah lainnya."
                  fontFamily={fnt('letter_p3')}
                  multiline
                  maxLength={420}
                  bridge={editorBridge}
                  className={styles.letterParagraph}
                />
              </div>

              <div className={styles.signatureRow}>
                <div className={styles.quillDeskCluster}>
                  <img
                    src="/images/velvet-letter/ink-bottle.png"
                    alt=""
                    className={styles.inkBottleImg}
                  />
                  <img
                    src="/images/velvet-letter/ink-quill.png"
                    alt=""
                    className={styles.inkQuillImg}
                  />
                </div>

                <div className={styles.signatureBlock}>
                  <CanvasEditableText
                    tag="p"
                    fieldId="letter_closing"
                    value={String(c.letter_closing || '')}
                    fallback="Dengan sepenuh hati,"
                    fontFamily={fnt('letter_closing')}
                    maxLength={50}
                    bridge={editorBridge}
                    className={styles.letterClosing}
                  />
                  <div className={styles.signatureNameRow}>
                    <CanvasEditableText
                      tag="span"
                      fieldId="sender_name"
                      value={String(c.sender_name || '')}
                      fallback="Raka"
                      fontFamily={
                        fieldFonts?.sender_name
                          ? fnt('sender_name')
                          : "'Great Vibes', 'Cormorant Garamond', cursive"
                      }
                      maxLength={40}
                      bridge={editorBridge}
                      className={styles.signatureName}
                    />
                    <img
                      src="/images/velvet-letter/mini-seal-accent.png"
                      alt=""
                      className={styles.miniGoldSeal}
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.primaryPlaqueBtn}
              onClick={() => navigateToPage('film')}
            >
              Lihat Rol Film Kenangan
            </button>
          </div>
        )}

        {/* PAGE 4: 35mm Film Canister & Illuminated Velvet Print (#4 & #9) */}
        {currentPage === 'film' && (
          <div className={styles.pageScene} key="scene-film">
            <p className={styles.kickerLabel}>Rol Film 35mm</p>
            <CanvasEditableText
              tag="h2"
              fieldId="film_title"
              value={String(c.film_title || '')}
              fallback="Potret Perjalanan Kita"
              fontFamily={fnt('film_title')}
              maxLength={60}
              bridge={editorBridge}
              className={styles.counterHeading}
              style={{ marginBottom: '0.75rem' }}
            />

            <div className={styles.filmRollWrap}>
              <img
                src="/images/velvet-letter/film-canister.png"
                alt="Velvet 35mm"
                className={styles.filmCanisterImg}
                draggable={false}
              />
              <div className={styles.filmStripTrack}>
                {DEFAULT_MEMORIES.map((_, idx) => {
                  const slotNum = idx + 1;
                  const photoVal = c[`memory_${slotNum}`];
                  const isActive = activeFilmIdx === idx;
                  return (
                    <button
                      key={slotNum}
                      type="button"
                      className={`${styles.filmCellBtn} ${
                        isActive ? styles.filmCellBtnActive : ''
                      }`}
                      onClick={() => {
                        setActiveFilmIdx(idx);
                        editorBridge?.onActiveSlideChange?.(idx);
                        editorBridge?.onSelectField(`memory_${slotNum}`);
                      }}
                    >
                      <div className={styles.filmInnerPhoto}>
                        {isMedia(photoVal) ? (
                          <img
                            src={photoVal}
                            alt={`Kenangan ${slotNum}`}
                            className={styles.photoFill}
                            draggable={false}
                          />
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#C8A878',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                            }}
                          >
                            0{slotNum}
                          </div>
                        )}
                      </div>
                      <img
                        src="/images/velvet-letter/film-frame.png"
                        alt=""
                        className={styles.filmFrameOverlay}
                      />
                      <span className={styles.filmFrameNum}>0{slotNum}A</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const slotNum = activeFilmIdx + 1;
              const defMem = DEFAULT_MEMORIES[activeFilmIdx] ?? DEFAULT_MEMORIES[0];
              const photoId = `memory_${slotNum}`;
              const dateId = `memory_${slotNum}_date`;
              const noteId = `memory_${slotNum}_note`;
              const photoVal = c[photoId];

              return (
                <div className={styles.lightTableSpread} key={`print-${slotNum}`}>
                  <div className={styles.velvetPrintCol}>
                    <img
                      src="/images/velvet-letter/washi-tape.png"
                      alt=""
                      className={styles.washiTapeTop}
                    />
                    <div className={styles.velvetPrintMount}>
                      <CanvasEditablePhoto
                        fieldId={photoId}
                        bridge={editorBridge}
                        className={styles.velvetPrintPhotoSlot}
                      >
                        {isMedia(photoVal) ? (
                          <img
                            src={photoVal}
                            alt={defMem.date}
                            className={styles.photoFill}
                            draggable={false}
                          />
                        ) : (
                          <EmptyPhotoIcon label={`Foto Kenangan ${slotNum}`} />
                        )}
                      </CanvasEditablePhoto>

                      <img
                        src="/images/velvet-letter/photo-print-frame.png"
                        alt=""
                        className={styles.velvetPrintOverlay}
                      />
                    </div>
                  </div>

                  <div className={styles.printStoryCol}>
                    <div className={styles.printCaptionPlate}>
                      <CanvasEditableText
                        tag="h3"
                        fieldId={dateId}
                        value={String(c[dateId] || '')}
                        fallback={defMem.date}
                        fontFamily={fnt(dateId)}
                        maxLength={50}
                        bridge={editorBridge}
                        className={styles.printDateTag}
                      />
                      <img
                        src="/images/velvet-letter/divider-ornament.png"
                        alt=""
                        className={styles.dividerFlourish}
                        style={{ width: 140, margin: '0.2rem auto 0.55rem' }}
                      />
                      <CanvasEditableText
                        tag="p"
                        fieldId={noteId}
                        value={String(c[noteId] || '')}
                        fallback={defMem.note}
                        fontFamily={fnt(noteId)}
                        multiline
                        maxLength={180}
                        bridge={editorBridge}
                        className={styles.printNoteText}
                      />
                    </div>

                    <div className={styles.filmNavRow}>
                      <button
                        type="button"
                        className={styles.secondaryPlaqueBtn}
                        onClick={() => {
                          const prev = (activeFilmIdx - 1 + 6) % 6;
                          setActiveFilmIdx(prev);
                          editorBridge?.onActiveSlideChange?.(prev);
                        }}
                      >
                        <ChevronLeft size={15} strokeWidth={2} />
                        <span>Sebelumnya</span>
                      </button>
                      <span
                        style={{
                          fontSize: '0.88rem',
                          fontWeight: 700,
                          color: '#5C443E',
                          minWidth: 42,
                          textAlign: 'center',
                        }}
                      >
                        {slotNum} / 6
                      </span>
                      <button
                        type="button"
                        className={styles.secondaryPlaqueBtn}
                        onClick={() => {
                          const next = (activeFilmIdx + 1) % 6;
                          setActiveFilmIdx(next);
                          editorBridge?.onActiveSlideChange?.(next);
                        }}
                      >
                        <span>Berikutnya</span>
                        <ChevronRight size={15} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            <button
              type="button"
              className={styles.primaryPlaqueBtn}
              onClick={() => navigateToPage('openwhen')}
            >
              Buka Amplop Kecil Untukmu
            </button>
          </div>
        )}

        {/* PAGE 5: 4 Miniature Velvet Envelopes & Flying Crumpled Note Paper (#10) */}
        {currentPage === 'openwhen' && (
          <div className={styles.pageScene} key="scene-openwhen">
            <p className={styles.kickerLabel}>Empat Pesan Kecil</p>
            <CanvasEditableText
              tag="h2"
              fieldId="openwhen_title"
              value={String(c.openwhen_title || '')}
              fallback="Buka Saat Kamu Butuh"
              fontFamily={fnt('openwhen_title')}
              maxLength={60}
              bridge={editorBridge}
              className={styles.counterHeading}
              style={{ marginBottom: '0.35rem' }}
            />
            <p className={styles.counterSub} style={{ marginBottom: '0.9rem' }}>
              Ketuk salah satu amplop kecil di bawah agar kertas suratnya terbang terbuka untukmu.
            </p>

            <div className={styles.miniEnvGrid}>
              {DEFAULT_OPEN_WHEN.map((defItem, idx) => {
                const num = idx + 1;
                const labelId = `open_${num}_label`;
                const isOpen = Boolean(openedEnvelopes[idx]);
                const isTarget =
                  flyingPaper !== null ? flyingPaper.targetIdx === idx : activeOpenIdx === idx;

                return (
                  <div key={num} className={styles.miniEnvSlot}>
                    <div
                      ref={(el) => {
                        miniEnvRefs.current[idx] = el;
                      }}
                      className={styles.miniEnvBox}
                      onClick={() => {
                        handleSelectMiniEnvelope(idx);
                        editorBridge?.onSelectField(`open_${num}_msg`);
                      }}
                      style={{
                        outline: isTarget ? '2px solid #7F1D3A' : undefined,
                        outlineOffset: '4px',
                        borderRadius: '0.45rem',
                      }}
                    >
                      <img
                        src="/images/velvet-letter/envelope-back.png"
                        alt=""
                        className={styles.envBackImg}
                        draggable={false}
                      />
                      <div
                        className={`${styles.miniNotePaperPeek} ${
                          isTarget ? styles.miniNotePaperEjected : ''
                        }`}
                      />
                      <img
                        src="/images/velvet-letter/envelope-front.png"
                        alt=""
                        className={styles.envFrontImg}
                        draggable={false}
                      />
                      <div
                        className={`${styles.miniEnvFlap} ${
                          isOpen ? styles.miniEnvFlapOpen : ''
                        }`}
                      >
                        <img
                          src="/images/velvet-letter/envelope-flap.png"
                          alt=""
                          className={styles.envFlapImg}
                          draggable={false}
                        />
                      </div>
                      <img
                        src="/images/velvet-letter/mini-seal-accent.png"
                        alt=""
                        className={`${styles.miniSealDot} ${
                          isOpen ? styles.miniSealDotHidden : ''
                        }`}
                        draggable={false}
                      />
                    </div>

                    <CanvasEditableText
                      tag="span"
                      fieldId={labelId}
                      value={String(c[labelId] || '')}
                      fallback={defItem.label}
                      fontFamily={fnt(labelId)}
                      maxLength={45}
                      bridge={editorBridge}
                      className={styles.miniMoodLabel}
                    />
                  </div>
                );
              })}
            </div>

            {(() => {
              const num = activeOpenIdx + 1;
              const defItem = DEFAULT_OPEN_WHEN[activeOpenIdx] ?? DEFAULT_OPEN_WHEN[0];
              const labelVal = String(c[`open_${num}_label`] || '').trim() || defItem.label;
              const msgId = `open_${num}_msg`;

              return (
                <div
                  ref={notePaperStageRef}
                  className={`${styles.openNotePaperStage} ${
                    flyingPaper !== null ? styles.openNotePaperStageWaiting : ''
                  }`}
                >
                  {flyingPaper === null && (
                    <div className={styles.openNoteContentFade} key={`note-read-${num}`}>
                      <p className={styles.openNoteMoodTitle}>{labelVal}</p>
                      <img
                        src="/images/velvet-letter/divider-ornament.png"
                        alt=""
                        className={styles.dividerFlourish}
                        style={{ width: 150, margin: '0.15rem auto 0.65rem' }}
                      />
                      <CanvasEditableText
                        tag="p"
                        fieldId={msgId}
                        value={String(c[msgId] || '')}
                        fallback={defItem.msg}
                        fontFamily={fnt(msgId)}
                        multiline
                        maxLength={280}
                        bridge={editorBridge}
                        className={styles.openNoteBody}
                      />
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              type="button"
              className={styles.primaryPlaqueBtn}
              onClick={() => navigateToPage('gift')}
            >
              Buka Hadiah Terakhir
            </button>
          </div>
        )}

        {/* PAGE 6: Tear-Off Vouchers (#7 & #8) & Scratch-Off Foil Surprise */}
        {currentPage === 'gift' && (
          <div className={styles.pageScene} key="scene-gift">
            <p className={styles.kickerLabel}>Hadiah Spesial Untukmu</p>
            <CanvasEditableText
              tag="h2"
              fieldId="gift_page_title"
              value={String(c.gift_page_title || '')}
              fallback="Kupon Cinta & Kejutan Rahasia"
              fontFamily={fnt('gift_page_title')}
              maxLength={60}
              bridge={editorBridge}
              className={styles.counterHeading}
              style={{ marginBottom: '1.15rem' }}
            />

            <div className={styles.giftDeskSpread}>
              {/* 3 Tear-Off Love Vouchers */}
              <div className={styles.voucherStack}>
                {DEFAULT_VOUCHERS.map((defV, idx) => {
                  const num = idx + 1;
                  const titleId = `voucher_${num}_title`;
                  const descId = `voucher_${num}_desc`;
                  const isClaimed = Boolean(claimedVouchers[idx]);

                  return (
                    <div key={num} className={styles.voucherRow}>
                      <div className={styles.voucherBodyPart}>
                        <img
                          src="/images/velvet-letter/voucher-body.png"
                          alt=""
                          className={styles.voucherPartImg}
                        />
                        <div className={styles.voucherBodyContent}>
                          <span className={styles.voucherKicker}>
                            Kupon Hadiah 0{num}
                          </span>
                          <CanvasEditableText
                            tag="h3"
                            fieldId={titleId}
                            value={String(c[titleId] || '')}
                            fallback={defV.title}
                            fontFamily={fnt(titleId)}
                            maxLength={55}
                            bridge={editorBridge}
                            className={styles.voucherTitle}
                          />
                          <CanvasEditableText
                            tag="p"
                            fieldId={descId}
                            value={String(c[descId] || '')}
                            fallback={defV.desc}
                            fontFamily={fnt(descId)}
                            multiline
                            maxLength={120}
                            bridge={editorBridge}
                            className={styles.voucherDesc}
                          />
                        </div>

                        {isClaimed && (
                          <img
                            src="/images/velvet-letter/claimed-stamp.png"
                            alt="Claimed"
                            className={styles.claimedStampOverlay}
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        className={`${styles.voucherStubBtn} ${
                          isClaimed ? styles.voucherStubTorn : ''
                        }`}
                        onClick={() => {
                          setClaimedVouchers((prev) => ({ ...prev, [idx]: true }));
                          triggerPetalBurst();
                        }}
                        aria-label={`Sobek dan pakai kupon ${num}`}
                        title="Ketuk untuk menyobek dan mengklaim kupon ini"
                      >
                        <img
                          src="/images/velvet-letter/voucher-stub.png"
                          alt=""
                          className={styles.voucherPartImg}
                        />
                        <span className={styles.stubSerialNum}>No. 0{num}</span>
                        <span className={styles.stubInkTitle}>Pakai Kupon</span>
                        <span className={styles.stubTearCue}>
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <circle cx="6" cy="6" r="3" />
                            <circle cx="6" cy="18" r="3" />
                            <line x1="20" y1="4" x2="8.12" y2="15.88" />
                            <line x1="14.47" y1="14.48" x2="20" y2="20" />
                            <line x1="8.12" y1="8.12" x2="12" y2="12" />
                          </svg>
                          <span>Sobek</span>
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Right Column on Desktop / Bottom on Mobile: Grand Scratch-Off Foil Card */}
              <div className={styles.secretCol}>
                <img
                  src="/images/velvet-letter/divider-ornament.png"
                  alt=""
                  className={styles.dividerFlourish}
                  style={{ marginBottom: '0.95rem' }}
                />

                <div className={styles.secretCardOuter}>
                  <img
                    src="/images/velvet-letter/secret-card-frame.png"
                    alt=""
                    className={styles.secretFrameBg}
                  />

                  <div className={styles.secretInnerStage}>
                    {(isMedia(c.secret_gift_photo) || editorBridge) && (
                      <CanvasEditablePhoto
                        fieldId="secret_gift_photo"
                        bridge={editorBridge}
                      >
                        {isMedia(c.secret_gift_photo) ? (
                          <div
                            className={styles.secretPhotoThumb}
                            style={{ overflow: 'hidden' }}
                          >
                            <img
                              src={c.secret_gift_photo}
                              alt="Hadiah Rahasia"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />
                          </div>
                        ) : (
                          <div
                            style={{
                              padding: '0.28rem 0.65rem',
                              borderRadius: '999px',
                              border: '1px dashed rgba(127,29,58,0.35)',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              color: '#7F1D3A',
                              marginBottom: '0.45rem',
                            }}
                          >
                            Foto Hadiah (Opsional)
                          </div>
                        )}
                      </CanvasEditablePhoto>
                    )}

                    <CanvasEditableText
                      tag="h3"
                      fieldId="secret_gift_title"
                      value={String(c.secret_gift_title || '')}
                      fallback="Kejutan Terakhir Untukmu"
                      fontFamily={fnt('secret_gift_title')}
                      maxLength={60}
                      bridge={editorBridge}
                      className={styles.secretGiftTitle}
                    />
                    <CanvasEditableText
                      tag="p"
                      fieldId="secret_gift_note"
                      value={String(c.secret_gift_note || '')}
                      fallback="Cek bingkisan fisik atau pesan pribadiku sekarang, ada sesuatu yang sudah kusiapkan khusus untuk merayakan hari ini bersamamu."
                      fontFamily={fnt('secret_gift_note')}
                      multiline
                      maxLength={220}
                      bridge={editorBridge}
                      className={styles.secretGiftNote}
                    />
                  </div>

                  {showFoilLayer && (
                    <ScratchFoilOverlay
                      revealed={!showFoilLayer}
                      onRevealComplete={() => {
                        setFoilRevealed(true);
                        setEditorTestFoilMode(false);
                        triggerPetalBurst();
                      }}
                    />
                  )}
                </div>

                {editorBridge ? (
                  <button
                    type="button"
                    className={`${styles.secondaryPlaqueBtn} ${styles.secondaryPlaqueBtnWide}`}
                    onClick={() => {
                      setFoilRevealed(false);
                      setEditorTestFoilMode((v) => !v);
                    }}
                  >
                    {editorTestFoilMode
                      ? 'Sembunyikan Foil (Edit Teks Hadiah)'
                      : 'Tutup Foil & Uji Gosok Koin'}
                  </button>
                ) : (
                  foilRevealed && (
                    <button
                      type="button"
                      className={`${styles.secondaryPlaqueBtn} ${styles.secondaryPlaqueBtnWide}`}
                      onClick={() => triggerPetalBurst()}
                    >
                      Taburkan Kelopak Mawar Lagi
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Floating Chapter Navigation Bar */}
      {(currentPage !== 'envelope' || Boolean(editorBridge)) && (
        <nav className={styles.chapterDock} aria-label="Navigasi halaman surat">
          {PAGE_ORDER.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => navigateToPage(p.id)}
              className={`${styles.chapterPill} ${
                currentPage === p.id ? styles.chapterPillActive : ''
              }`}
            >
              {p.label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
