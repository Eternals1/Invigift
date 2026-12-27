/**
 * Real-time 60fps HTML5 Canvas Atmospheric Shader & Particle Engine for Golden Odyssey.
 * Seamlessly blends across the 3 Homeric Realms based on vertical scroll progress (0 -> 1):
 *   1. Realm I  (0.00 - 0.38): Sunlit Mount Olympus — volumetric golden sunshafts, drifting olive leaves & gold dust motes.
 *   2. Realm II (0.28 - 0.70): Sunset & Twilight Aegean Sea — horizontal golden water caustics, sun-path shimmer & horizon embers.
 *   3. Realm III(0.56 - 1.00): Nocturnal Starry Olympus — golden mythic constellations (Lyra, Argo Navis, Corona), twinkling stars, shooting meteors & rising brazier sparks.
 * Also responds to pointer movement/clicks with subtle golden resonance ripples.
 */

export interface OdysseyCanvasController {
  setScrollProgress: (p: number) => void;
  triggerGoldenBurst: (normX?: number, normY?: number) => void;
  destroy: () => void;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  isLeaf: boolean;
  angle: number;
  spin: number;
}

interface StarNode {
  x: number;
  y: number;
  r: number;
  twinklePhase: number;
  twinkleSpeed: number;
}

interface ConstellationGroup {
  name: string;
  stars: Array<{ x: number; y: number; mag: number }>;
  edges: Array<[number, number]>;
}

interface GoldenRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

interface ShootingMeteor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const MYTHIC_CONSTELLATIONS: ConstellationGroup[] = [
  // Lyra (Orpheus & Apollo's Lyre — upper left)
  {
    name: 'Lyra',
    stars: [
      { x: 0.14, y: 0.16, mag: 2.6 },
      { x: 0.18, y: 0.21, mag: 1.7 },
      { x: 0.23, y: 0.22, mag: 1.8 },
      { x: 0.22, y: 0.29, mag: 1.9 },
      { x: 0.16, y: 0.28, mag: 1.7 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
    ],
  },
  // Corona Laurea (The Bridal Crown — upper right)
  {
    name: 'Corona',
    stars: [
      { x: 0.75, y: 0.15, mag: 1.6 },
      { x: 0.79, y: 0.19, mag: 2.1 },
      { x: 0.84, y: 0.20, mag: 2.7 },
      { x: 0.89, y: 0.18, mag: 2.0 },
      { x: 0.92, y: 0.13, mag: 1.5 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  // Argo / Odyssey Trireme Stern (mid-lower sky)
  {
    name: 'Argo',
    stars: [
      { x: 0.11, y: 0.58, mag: 2.2 },
      { x: 0.17, y: 0.63, mag: 1.8 },
      { x: 0.25, y: 0.64, mag: 2.3 },
      { x: 0.31, y: 0.59, mag: 1.9 },
      { x: 0.21, y: 0.54, mag: 2.5 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [1, 4],
      [2, 4],
    ],
  },
  // Ithaca Guiding Compass (lower right)
  {
    name: 'IthacaStar',
    stars: [
      { x: 0.83, y: 0.52, mag: 2.8 },
      { x: 0.83, y: 0.60, mag: 1.8 },
      { x: 0.78, y: 0.56, mag: 1.6 },
      { x: 0.88, y: 0.56, mag: 1.6 },
    ],
    edges: [
      [0, 1],
      [2, 3],
    ],
  },
];

function smoothBand(value: number, inStart: number, inPeak: number, outStart: number, outEnd: number): number {
  if (value <= inStart || value >= outEnd) return 0;
  if (value >= inPeak && value <= outStart) return 1;
  if (value < inPeak) {
    const t = (value - inStart) / Math.max(0.0001, inPeak - inStart);
    return t * t * (3 - 2 * t);
  }
  const t = 1 - (value - outStart) / Math.max(0.0001, outEnd - outStart);
  return t * t * (3 - 2 * t);
}

export function mountGoldenOdysseyCanvas(canvas: HTMLCanvasElement): OdysseyCanvasController {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      setScrollProgress: () => {},
      triggerGoldenBurst: () => {},
      destroy: () => {},
    };
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let targetScroll = 0;
  let smoothScroll = 0;
  let rafId = 0;
  let destroyed = false;
  let lastTime = performance.now();
  let meteorCooldown = 3.5;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const motes: DustMote[] = Array.from({ length: 38 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.2 + Math.random() * 2.5,
    vx: (Math.random() - 0.45) * 0.014,
    vy: (i % 5 === 0 ? 0.012 : -0.009) + (Math.random() - 0.5) * 0.01,
    phase: Math.random() * Math.PI * 2,
    speed: 0.7 + Math.random() * 1.4,
    isLeaf: i % 6 === 0,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.9,
  }));

  const ambientStars: StarNode[] = Array.from({ length: 68 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.88,
    r: 0.6 + Math.random() * 1.55,
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleSpeed: 0.9 + Math.random() * 2.1,
  }));

  const ripples: GoldenRipple[] = [];
  const meteors: ShootingMeteor[] = [];

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width || window.innerWidth);
    height = Math.max(1, rect.height || window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();

  const onPointerDown = (ev: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ev.clientX - rect.left;
    const y = ev.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: 84 + Math.random() * 36,
      alpha: 0.52,
    });
    if (ripples.length > 8) ripples.shift();
  };

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });

  const triggerGoldenBurst = (normX = 0.5, normY = 0.5) => {
    const cx = width * normX;
    const cy = height * normY;
    for (let i = 0; i < 3; i++) {
      ripples.push({
        x: cx,
        y: cy,
        radius: 8 + i * 18,
        maxRadius: 150 + i * 55,
        alpha: 0.65 - i * 0.14,
      });
    }
  };

  const render = (now: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const t = now * 0.001;

    smoothScroll += (targetScroll - smoothScroll) * Math.min(1, dt * 7.5);

    ctx.clearRect(0, 0, width, height);

    const dayWeight = smoothBand(smoothScroll, -0.1, 0.0, 0.25, 0.44);
    const seaWeight = smoothBand(smoothScroll, 0.22, 0.38, 0.56, 0.74);
    const nightWeight = smoothBand(smoothScroll, 0.50, 0.68, 1.05, 1.2);

    // 1. REALM I: Sunlit Mount Olympus Volumetric Sunbeams & Drifting Olive Leaves
    if (dayWeight > 0.01) {
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const sway = Math.sin(t * 0.32 + i * 1.4) * 35;
        const x0 = width * (0.18 + i * 0.3) + sway;
        const grad = ctx.createLinearGradient(x0, 0, x0 + width * 0.22, height * 0.78);
        grad.addColorStop(0, `rgba(255, 236, 185, ${(0.16 * dayWeight).toFixed(3)})`);
        grad.addColorStop(0.55, `rgba(230, 194, 118, ${(0.07 * dayWeight).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(230, 194, 118, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x0 - 45, 0);
        ctx.lineTo(x0 + 75, 0);
        ctx.lineTo(x0 + width * 0.28, height * 0.82);
        ctx.lineTo(x0 + width * 0.05, height * 0.82);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. REALM II: Aegean Sunset & Twilight Shimmering Water Caustics
    if (seaWeight > 0.01) {
      ctx.save();
      const horizonY = height * 0.44;
      const sunGlow = ctx.createRadialGradient(
        width * 0.5,
        horizonY,
        10,
        width * 0.5,
        horizonY,
        Math.max(width, height) * 0.48
      );
      sunGlow.addColorStop(0, `rgba(242, 196, 110, ${(0.18 * seaWeight).toFixed(3)})`);
      sunGlow.addColorStop(0.5, `rgba(204, 148, 62, ${(0.07 * seaWeight).toFixed(3)})`);
      sunGlow.addColorStop(1, 'rgba(14, 36, 57, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, width, height);

      // Horizontal golden sea-path wave glints
      for (let row = 0; row < 16; row++) {
        const progress = row / 15;
        const y = horizonY + progress * (height * 0.52);
        const spread = (0.12 + progress * 0.34) * width;
        const shimmer = Math.sin(t * 1.6 + row * 0.9) * 18;
        const lineW = (24 + progress * 75) * (0.75 + 0.25 * Math.cos(t * 2.1 + row));
        const x = width * 0.5 + Math.sin(row * 2.3 + t * 0.55) * spread * 0.55 + shimmer;
        const alpha = (1 - Math.abs(progress - 0.35)) * 0.24 * seaWeight;

        if (alpha > 0.01) {
          ctx.strokeStyle = `rgba(246, 212, 138, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1.2 + progress * 1.3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x - lineW * 0.5, y);
          ctx.lineTo(x + lineW * 0.5, y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. REALM III: Starry Nocturnal Olympus & Mythic Golden Constellations
    if (nightWeight > 0.01) {
      ctx.save();
      const parallaxY = (smoothScroll - 0.65) * -45;

      // Ambient starfield
      for (const s of ambientStars) {
        const tw = 0.45 + 0.55 * Math.sin(t * s.twinkleSpeed + s.twinklePhase);
        const alpha = nightWeight * tw * 0.72;
        if (alpha <= 0.02) continue;
        const sx = s.x * width;
        const sy = ((s.y * height + parallaxY) % height + height) % height;
        ctx.fillStyle = `rgba(255, 241, 204, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Golden Mythic Constellations
      for (const group of MYTHIC_CONSTELLATIONS) {
        const breath = 0.72 + 0.28 * Math.sin(t * 0.8 + group.name.length);
        ctx.strokeStyle = `rgba(226, 185, 102, ${(0.24 * nightWeight * breath).toFixed(3)})`;
        ctx.lineWidth = 0.95;

        for (const [aIdx, bIdx] of group.edges) {
          const a = group.stars[aIdx];
          const b = group.stars[bIdx];
          ctx.beginPath();
          ctx.moveTo(a.x * width, a.y * height + parallaxY * 0.6);
          ctx.lineTo(b.x * width, b.y * height + parallaxY * 0.6);
          ctx.stroke();
        }

        for (const st of group.stars) {
          const sx = st.x * width;
          const sy = st.y * height + parallaxY * 0.6;
          const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, st.mag * 4.2);
          glow.addColorStop(0, `rgba(255, 238, 190, ${(0.85 * nightWeight).toFixed(3)})`);
          glow.addColorStop(0.4, `rgba(224, 179, 88, ${(0.32 * nightWeight).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(224, 179, 88, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(sx, sy, st.mag * 4.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 249, 230, ${(0.92 * nightWeight).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, st.mag * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Occasional Shooting Golden Meteor
      if (!reducedMotion) {
        meteorCooldown -= dt;
        if (meteorCooldown <= 0 && nightWeight > 0.35) {
          meteorCooldown = 5.5 + Math.random() * 5.5;
          meteors.push({
            x: width * (0.2 + Math.random() * 0.6),
            y: height * (0.06 + Math.random() * 0.24),
            vx: -240 - Math.random() * 130,
            vy: 110 + Math.random() * 75,
            life: 0,
            maxLife: 0.85,
          });
        }

        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.life += dt;
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.life >= m.maxLife) {
            meteors.splice(i, 1);
            continue;
          }
          const p = m.life / m.maxLife;
          const op = Math.sin(p * Math.PI) * 0.78 * nightWeight;
          const tailX = m.x - m.vx * 0.16;
          const tailY = m.y - m.vy * 0.16;
          const mg = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          mg.addColorStop(0, `rgba(255, 246, 214, ${op.toFixed(3)})`);
          mg.addColorStop(1, 'rgba(230, 186, 96, 0)');
          ctx.strokeStyle = mg;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    // 4. Unified Golden Dust Motes / Olive Leaves (Day) / Rising Brazier Embers (Night)
    for (const m of motes) {
      if (!reducedMotion) {
        const upwardBias = nightWeight > 0.4 ? -0.022 : 0;
        m.x += m.vx * dt;
        m.y += (m.vy + upwardBias) * dt;
        m.angle += m.spin * dt;
        if (m.x < -0.04) m.x = 1.04;
        if (m.x > 1.04) m.x = -0.04;
        if (m.y < -0.04) m.y = 1.04;
        if (m.y > 1.04) m.y = -0.04;
      }

      const px = m.x * width + Math.sin(t * m.speed + m.phase) * 12;
      const py = m.y * height;
      const pulse = 0.5 + 0.5 * Math.sin(t * m.speed * 1.5 + m.phase);

      if (m.isLeaf && dayWeight > 0.15) {
        // Drifting golden-olive leaf silhouette in Olympus daylight
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(m.angle);
        ctx.fillStyle = `rgba(176, 152, 82, ${(0.36 * dayWeight).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 2.8, m.r * 1.05, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Golden dust mote / torch ember
        const baseAlpha = (0.28 * dayWeight + 0.36 * seaWeight + 0.48 * nightWeight) * pulse;
        if (baseAlpha > 0.02) {
          const rg = ctx.createRadialGradient(px, py, 0, px, py, m.r * 2.6);
          rg.addColorStop(0, `rgba(255, 232, 172, ${baseAlpha.toFixed(3)})`);
          rg.addColorStop(1, 'rgba(214, 162, 68, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(px, py, m.r * 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 5. Interactive Golden Lyre / Stardust Resonance Ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, dt * 4.2) + 22 * dt;
      rp.alpha -= dt * 0.48;
      if (rp.alpha <= 0.01 || rp.radius >= rp.maxRadius) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = `rgba(230, 189, 104, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(255, 240, 198, ${(rp.alpha * 0.55).toFixed(3)})`;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(render);
    }
  };

  rafId = window.requestAnimationFrame(render);

  return {
    setScrollProgress: (p: number) => {
      targetScroll = Math.max(0, Math.min(1, p));
      if (reducedMotion) {
        smoothScroll = targetScroll;
        render(performance.now());
      }
    },
    triggerGoldenBurst,
    destroy: () => {
      destroyed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
