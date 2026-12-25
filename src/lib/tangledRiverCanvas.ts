/**
 * 60fps Tangled-on-the-River Living Canvas Engine
 * Renders:
 * 1. Multi-depth warm glowing floating sky lanterns with mirror-water reflections
 * 2. Interactive sky fireworks on click + solo main highlight firework for Scene 05 climax
 * 3. Rising climax lantern wave that always emerges smoothly from below the waterline/bottom
 * 4. Perspective elliptical water-ripple rings around the boat, lotuses, floating crate, and water clicks
 */

export type RiverCanvasMode =
  | 'calm-river'
  | 'intimate-deck'
  | 'floating-crate'
  | 'lantern-memories'
  | 'grand-climax'
  | 'wishes';

interface FloatingLanternParticle {
  x: number;
  y: number;
  depth: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  flickerSpeed: number;
  hueShift: number;
  alphaScale: number;
  oneShot?: boolean;
}

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX?: number;
  targetY: number;
  trail: Array<{ x: number; y: number; alpha: number }>;
  paletteIdx: number;
  sparkCount?: number;
  isHero?: boolean;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  r: number;
  g: number;
  b: number;
  prevX: number;
  prevY: number;
}

interface WaterRippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  alpha: number;
  delay: number;
  warmTint: number;
  tiltRad: number;
}

const FAIRYTALE_FIREWORK_PALETTES: Array<Array<[number, number, number]>> = [
  [
    [255, 247, 214],
    [255, 212, 128],
    [245, 178, 92],
  ],
  [
    [255, 244, 232],
    [248, 176, 194],
    [255, 216, 148],
  ],
  [
    [255, 250, 224],
    [255, 196, 118],
    [242, 156, 168],
  ],
];

export class TangledRiverCanvasController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private mode: RiverCanvasMode = 'calm-river';
  private fireworksActive = false;
  private nextRocketTimer = 1.2;
  private ambientRippleTimer = 0.4;

  private lanterns: FloatingLanternParticle[] = [];
  private risingWaveLanterns: FloatingLanternParticle[] = [];
  private rockets: FireworkRocket[] = [];
  private sparks: FireworkSpark[] = [];
  private ripples: WaterRippleRing[] = [];
  private heroFlashAlpha = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.seedLanterns();
    this.resize();
  }

  private seedLanterns() {
    this.lanterns = [];
    // 34 distant & mid-distance floating river lights biased toward left/right wings so center view is clear
    for (let i = 0; i < 34; i += 1) {
      const isMid = i < 10;
      const depth = isMid ? 0.52 + (i % 5) * 0.09 : 0.16 + (i % 7) * 0.05;
      let x = (i * 0.6180339887) % 1;
      if (isMid && x > 0.25 && x < 0.75) {
        x = i % 2 === 0 ? 0.05 + (x - 0.25) * 0.36 : 0.77 + (x - 0.25) * 0.36;
      }
      const y = 0.08 + ((i * 0.381966) % 0.58);
      this.lanterns.push({
        x,
        y,
        depth,
        speedY: (0.007 + depth * 0.012) * (0.85 + (i % 3) * 0.12),
        swayAmp: 0.005 + depth * 0.011,
        swayFreq: 0.34 + (i % 5) * 0.08,
        phase: i * 1.37,
        flickerSpeed: 1.8 + (i % 4) * 0.55,
        hueShift: (i % 3) * 6,
        alphaScale: 1,
      });
    }
  }

  public resize() {
    if (typeof window === 'undefined') return;
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    if (this.ctx) {
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
  }

  public setMode(mode: RiverCanvasMode, fireworksActive: boolean) {
    const prevMode = this.mode;
    const becameFireworks = fireworksActive && !this.fireworksActive;
    this.mode = mode;
    this.fireworksActive = fireworksActive;

    if (mode !== 'grand-climax' && prevMode === 'grand-climax') {
      this.risingWaveLanterns = [];
    }

    if (becameFireworks) {
      if (mode === 'grand-climax') {
        // Accompanying wing fireworks that follow AFTER the solo hero firework!
        this.spawnRocket(0.22);
        this.spawnRocket(0.78);
        this.nextRocketTimer = 0.62;
      } else {
        this.spawnRocket(0.2);
        this.nextRocketTimer = 3.2;
      }
    }
  }

  /**
   * Scene 05 Step 1: Launches ONE grand main highlight firework first before any other rockets or lanterns.
   */
  public launchSoloHeroFirework() {
    if (!this.width || !this.height) return;
    const startX = this.width * 0.5;
    const startY = this.height * 0.69;
    const targetY = this.height * 0.23;
    const vy = -((startY - targetY) / 0.92) * 0.0185;

    this.rockets.push({
      x: startX,
      y: startY,
      vx: 0,
      vy,
      targetY,
      trail: [],
      paletteIdx: 0,
      sparkCount: 104,
      isHero: true,
    });
  }

  /**
   * Scene 05 Step 3: Spawns warm golden sky lanterns strictly from BELOW the waterline/screen bottom
   * so zero lanterns ever pop into mid-air abruptly.
   */
  public startRisingLanternWave() {
    this.risingWaveLanterns = [];
    for (let i = 0; i < 22; i += 1) {
      const depth = 0.42 + (i % 5) * 0.13;
      const x = 0.06 + ((i * 0.19 + (i % 3) * 0.07) % 0.88);
      // Start below horizon / lower edge (0.76 -> 1.24) so each lantern glides smoothly up from below
      const y = 0.76 + i * 0.024;
      this.risingWaveLanterns.push({
        x,
        y,
        depth,
        speedY: 0.036 + depth * 0.024,
        swayAmp: 0.008 + depth * 0.012,
        swayFreq: 0.42 + (i % 4) * 0.09,
        phase: i * 1.13,
        flickerSpeed: 2.0 + (i % 3) * 0.5,
        hueShift: (i % 3) * 5,
        alphaScale: 0,
      });
    }
  }

  /**
   * Scene 01 Interactive Sky Click: Launches a rising golden comet firework to the clicked sky coordinate.
   */
  public launchInteractiveSkyFirework(normX: number, normY: number) {
    if (!this.width || !this.height) return;
    const clampedX = Math.max(0.06, Math.min(0.94, normX));
    const clampedY = Math.max(0.08, Math.min(0.62, normY));
    const targetX = clampedX * this.width;
    const targetY = clampedY * this.height;
    const startX = targetX + (clampedX < 0.5 ? 18 : -18);
    const startY = this.height * 0.68;

    const dy = Math.max(40, startY - targetY);
    const flightFrames = Math.max(24, Math.min(46, dy * 0.11));
    // Account for 0.986 per-frame drag on vy
    const vy = -(dy / flightFrames) * 1.28;
    const vx = (targetX - startX) / flightFrames;

    this.rockets.push({
      x: startX,
      y: startY,
      vx,
      vy,
      targetX,
      targetY,
      trail: [],
      paletteIdx: Math.floor(Math.random() * FAIRYTALE_FIREWORK_PALETTES.length),
      sparkCount: 64,
    });
  }

  /**
   * Spawns concentric perspective-foreshortened elliptical water ripples on the river surface.
   */
  public spawnWaterRipple(normX: number, normY: number, strength = 1, tiltRad = 0) {
    if (!this.width || !this.height) return;
    const cx = Math.max(0.03, Math.min(0.97, normX)) * this.width;
    const cy = Math.max(0.56, Math.min(0.98, normY)) * this.height;
    const ringCount = strength >= 0.9 ? 3 : 2;
    const baseMax = (this.width < 600 ? 56 : 82) * strength;

    for (let i = 0; i < ringCount; i += 1) {
      this.ripples.push({
        x: cx,
        y: cy,
        radius: 4 + i * 3,
        maxRadius: baseMax * (0.72 + i * 0.24),
        speed: (34 + i * 6) * (0.85 + strength * 0.2),
        alpha: (0.56 - i * 0.12) * Math.min(1.15, strength),
        delay: i * 0.14,
        warmTint: i === 0 ? 1 : 0.55,
        tiltRad,
      });
    }
    if (this.ripples.length > 48) {
      this.ripples.splice(0, this.ripples.length - 48);
    }
  }

  public burstAt(normX: number, normY: number) {
    if (!this.width || !this.height) return;
    this.explode(normX * this.width, normY * this.height, 0, 56);
  }

  private spawnRocket(forcedNormX?: number) {
    if (!this.width || !this.height) return;
    const isClimax = this.mode === 'grand-climax';
    const wingLeft = Math.random() < 0.5;
    const normX =
      forcedNormX !== undefined
        ? forcedNormX
        : isClimax
          ? wingLeft
            ? 0.12 + Math.random() * 0.24
            : 0.64 + Math.random() * 0.24
          : wingLeft
            ? 0.14 + Math.random() * 0.14
            : 0.72 + Math.random() * 0.14;

    const startX = normX * this.width;
    const startY = this.height * 0.68;
    const targetY =
      this.height * (isClimax ? 0.15 + Math.random() * 0.25 : 0.2 + Math.random() * 0.2);
    const angleDrift = (normX < 0.5 ? -1 : 1) * (16 + Math.random() * 26);
    const flightTime = 1.0 + Math.random() * 0.24;
    const vy = -((startY - targetY) / flightTime) * 0.0175;
    const vx = (angleDrift / flightTime) * 0.016;

    this.rockets.push({
      x: startX,
      y: startY,
      vx,
      vy,
      targetY,
      trail: [],
      paletteIdx: Math.floor(Math.random() * FAIRYTALE_FIREWORK_PALETTES.length),
    });
  }

  private explode(
    x: number,
    y: number,
    paletteIdx: number,
    countOverride?: number,
    isHero = false
  ) {
    const palette = FAIRYTALE_FIREWORK_PALETTES[paletteIdx % FAIRYTALE_FIREWORK_PALETTES.length];
    const count = countOverride ?? (this.mode === 'grand-climax' ? 68 : 46);
    const baseSpeed =
      Math.min(this.width, this.height) *
      (isHero ? 0.0068 : this.mode === 'grand-climax' ? 0.0052 : 0.004);

    if (isHero) {
      this.heroFlashAlpha = 0.28;
    }

    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.13;
      const tier = i % 3 === 0 ? 1 : i % 2 === 0 ? 0.72 : 0.44;
      const speed = baseSpeed * tier * (0.86 + Math.random() * 0.28);
      const col = palette[i % palette.length];
      this.sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 0.98,
        decay: (isHero ? 0.0085 : 0.011) + Math.random() * 0.007,
        size: (isHero ? 1.45 : 1.2) + tier * 1.4,
        r: col[0],
        g: col[1],
        b: col[2],
      });
    }
  }

  public start() {
    if (this.rafId !== null || typeof window === 'undefined') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      this.renderFrame(0.016);
      return;
    }
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.elapsed += dt;
      this.renderFrame(dt);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public stop() {
    if (this.rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private drawLanternParticle(
    ctx: CanvasRenderingContext2D,
    p: FloatingLanternParticle,
    w: number,
    h: number,
    horizonY: number,
    isDeckScene: boolean
  ) {
    const swayX = Math.sin(this.elapsed * p.swayFreq + p.phase) * p.swayAmp;
    const normX = p.x + swayX;
    const lx = normX * w;
    const ly = p.y * h;
    const flicker =
      (0.84 + 0.16 * Math.sin(this.elapsed * p.flickerSpeed + p.phase)) * p.alphaScale;
    if (flicker <= 0.01) return;

    const radius = (2.2 + p.depth * 11.2) * (w < 600 ? 0.82 : 1);

    const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, radius * 2.55);
    grad.addColorStop(0, `rgba(255, 246, 206, ${(0.88 * flicker).toFixed(3)})`);
    grad.addColorStop(
      0.28,
      `rgba(255, ${188 + p.hueShift}, 88, ${(0.52 * flicker).toFixed(3)})`
    );
    grad.addColorStop(0.65, `rgba(242, 128, 52, ${(0.16 * flicker).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(242, 118, 42, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, radius * 2.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 248, 220, ${(0.92 * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, radius * 0.36, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!isDeckScene && ly < horizonY && ly > h * 0.16) {
      const distAbove = horizonY - ly;
      const reflY = horizonY + distAbove * 0.52;
      if (reflY < h * 0.98) {
        const rippleShift =
          Math.sin(this.elapsed * 2.4 + reflY * 0.12 + p.phase) * (3.5 + p.depth * 5);
        const reflAlpha = Math.max(0.03, (1 - distAbove / (h * 0.56)) * 0.32 * flicker);
        const rGrad = ctx.createRadialGradient(
          lx + rippleShift,
          reflY,
          0,
          lx + rippleShift,
          reflY,
          radius * 2.1
        );
        rGrad.addColorStop(0, `rgba(255, 204, 112, ${reflAlpha.toFixed(3)})`);
        rGrad.addColorStop(1, 'rgba(255, 168, 76, 0)');
        ctx.fillStyle = rGrad;
        ctx.save();
        ctx.translate(lx + rippleShift, reflY);
        ctx.scale(1.65, 0.4);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 2.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private renderFrame(dt: number) {
    const ctx = this.ctx;
    if (!ctx || !this.width || !this.height) return;

    ctx.clearRect(0, 0, this.width, this.height);
    const w = this.width;
    const h = this.height;
    const horizonY = h * 0.68;
    const isDeckScene = this.mode === 'intimate-deck';
    const speedMult = isDeckScene ? 0.55 : 1.0;

    // Periodic subtle water ripples beneath the couple's boat (tilted to match hull) or floating river crate
    if (!isDeckScene) {
      this.ambientRippleTimer -= dt;
      if (this.ambientRippleTimer <= 0) {
        if (this.mode === 'calm-river' || this.mode === 'grand-climax') {
          this.spawnWaterRipple(0.5 + (Math.random() - 0.5) * 0.03, 0.85, 0.62, -0.25);
          this.ambientRippleTimer = 1.85;
        } else if (this.mode === 'floating-crate') {
          this.spawnWaterRipple(0.5 + (Math.random() - 0.5) * 0.08, 0.74, 0.82, 0);
          this.ambientRippleTimer = 1.5;
        } else {
          this.ambientRippleTimer = 2.2;
        }
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Soft sky bloom when the solo hero firework detonates
    if (this.heroFlashAlpha > 0.005) {
      const bloom = ctx.createRadialGradient(w * 0.5, h * 0.25, 0, w * 0.5, h * 0.25, w * 0.55);
      bloom.addColorStop(0, `rgba(255, 226, 152, ${this.heroFlashAlpha.toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(255, 184, 88, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);
      this.heroFlashAlpha = Math.max(0, this.heroFlashAlpha - dt * 0.45);
    }

    // 1. Ambient Background Floating Lanterns (never teleported!)
    const lanternDensity = isDeckScene ? 16 : this.lanterns.length;
    for (let i = 0; i < lanternDensity; i += 1) {
      const p = this.lanterns[i];
      p.y -= p.speedY * speedMult * dt;
      if (p.y < -0.06) {
        p.y = 0.68;
      }
      this.drawLanternParticle(ctx, p, w, h, horizonY, isDeckScene);
    }

    // 1b. Scene 05 Rising Climax Lantern Wave (strictly rises from below waterline/bottom!)
    for (let i = 0; i < this.risingWaveLanterns.length; i += 1) {
      const p = this.risingWaveLanterns[i];
      p.y -= p.speedY * dt;
      if (p.y < 0.74) {
        p.alphaScale = Math.min(1, p.alphaScale + dt * 1.15);
      }
      if (p.y < -0.08) {
        p.y = 0.78 + (i % 5) * 0.04;
        p.alphaScale = 0;
      }
      if (p.alphaScale > 0.01) {
        this.drawLanternParticle(ctx, p, w, h, horizonY, false);
      }
    }

    // 2. Water Ripples on the River Surface
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      const rp = this.ripples[i];
      if (rp.delay > 0) {
        rp.delay -= dt;
        continue;
      }
      rp.radius += rp.speed * dt;
      const progress = rp.radius / Math.max(1, rp.maxRadius);
      const fade = Math.max(0, (1 - progress) * rp.alpha);

      if (progress >= 1 || fade <= 0.01) {
        this.ripples.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(rp.x, rp.y);
      if (rp.tiltRad) {
        ctx.rotate(rp.tiltRad);
      }
      ctx.scale(1, 0.31);
      ctx.strokeStyle =
        rp.warmTint > 0.8
          ? `rgba(255, 224, 152, ${fade.toFixed(3)})`
          : `rgba(176, 220, 238, ${(fade * 0.85).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, (1 - progress * 0.5) * 2.1);
      ctx.beginPath();
      ctx.arc(0, 0, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Rising Firework Rockets
    if (this.fireworksActive) {
      this.nextRocketTimer -= dt;
      if (this.nextRocketTimer <= 0) {
        this.spawnRocket();
        this.nextRocketTimer =
          this.mode === 'grand-climax' ? 0.65 + Math.random() * 0.55 : 3.4 + Math.random() * 1.8;
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
      const r = this.rockets[i];
      r.trail.push({ x: r.x, y: r.y, alpha: 0.92 });
      if (r.trail.length > (r.isHero ? 24 : 18)) r.trail.shift();

      r.x += r.vx * 60 * dt;
      r.y += r.vy * 60 * dt;
      r.vy *= Math.pow(0.986, 60 * dt);

      for (let t = 0; t < r.trail.length; t += 1) {
        const pt = r.trail[t];
        const frac = (t + 1) / r.trail.length;
        ctx.fillStyle = r.isHero
          ? `rgba(255, 240, 192, ${(frac * 0.88).toFixed(3)})`
          : `rgba(255, 234, 186, ${(frac * 0.64).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (r.isHero ? 1.3 : 0.9) + frac * (r.isHero ? 2.6 : 1.9), 0, Math.PI * 2);
        ctx.fill();
      }

      if (r.y <= r.targetY || Math.abs(r.vy) < 1.35) {
        this.explode(r.x, r.y, r.paletteIdx, r.sparkCount, Boolean(r.isHero));
        this.rockets.splice(i, 1);
      }
    }

    // 4. Champagne & Rose-Gold Firework Sparks + River Reflections
    for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
      const s = this.sparks[i];
      s.prevX = s.x;
      s.prevY = s.y;
      s.x += s.vx * 60 * dt;
      s.y += s.vy * 60 * dt;
      s.vx *= Math.pow(0.955, 60 * dt);
      s.vy = s.vy * Math.pow(0.955, 60 * dt) + 0.042 * 60 * dt;
      s.alpha -= s.decay * 60 * dt;

      if (s.alpha <= 0.02) {
        this.sparks.splice(i, 1);
        continue;
      }

      ctx.strokeStyle = `rgba(${s.r}, ${s.g}, ${s.b}, ${s.alpha.toFixed(3)})`;
      ctx.lineWidth = s.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.prevX, s.prevY);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();

      if (!isDeckScene && i % 4 === 0 && s.y < horizonY) {
        const reflY = horizonY + (horizonY - s.y) * 0.45;
        if (reflY < h * 0.97) {
          ctx.fillStyle = `rgba(${s.r}, ${s.g}, ${s.b}, ${(s.alpha * 0.2).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(s.x, reflY, s.size * 2.3, s.size * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
}
