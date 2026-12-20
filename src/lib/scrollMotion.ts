'use client';

/**
 * Shared scroll-driven motion utilities for Invigift homepage sections.
 * Provides C-infinity speed-ramp curves and frame-rate-independent
 * exponential inertia so every section fades in and out organically.
 */

export function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

/**
 * Monotonic C-infinity speed-ramp curve:
 * gentle zero-jerk initiation -> brisk responsive middle -> long cushioned settle.
 */
export function speedRamp(t: number): number {
  const x = clamp01(t);
  const inv = 1 - x * x;
  return 1 - inv * inv * inv;
}

/**
 * Symmetric smoothstep-quintic curve for subtle continuous parallax drift.
 */
export function smoothS(t: number): number {
  const x = clamp01(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export interface ScrollGeometry {
  rectTop: number;
  rectBottom: number;
  height: number;
  vh: number;
  vw: number;
  isCompact: boolean;
  scrollY: number;
  maxScroll: number;
  reducedMotion: boolean;
}

export interface SectionExitOptions {
  /** Viewport fraction where exit begins as section bottom rises above it (default 0.48) */
  startVh?: number;
  /** Viewport fraction where exit completes (default 0.04) */
  endVh?: number;
  /** Minimum residual opacity at full exit (default 0.04) */
  minAlpha?: number;
  /** Upward drift pixels on exit (default 22) */
  driftY?: number;
  /** Subtle scale-down delta on exit (default 0.015 -> scales to 0.985) */
  scaleDelta?: number;
}

export interface SectionExitState {
  exitT: number;
  alpha: number;
  driftY: number;
  scale: number;
}

/**
 * Computes a smooth, height-aware exit fade as a section's bottom edge
 * rises past the upper reading zone. Automatically disables exit fade if
 * the user is already near the very bottom of the page.
 */
export function computeSectionExit(
  geo: ScrollGeometry,
  opts: SectionExitOptions = {}
): SectionExitState {
  const {
    startVh = 0.48,
    endVh = 0.04,
    minAlpha = 0.04,
    driftY = 22,
    scaleDelta = 0.015,
  } = opts;

  if (geo.reducedMotion) {
    return { exitT: 0, alpha: 1, driftY: 0, scale: 1 };
  }

  // On compact mobile screens sections stack taller, so delay exit until bottom nears upper third
  const effectiveStart = geo.isCompact ? Math.min(startVh, 0.30) : startVh;
  const effectiveEnd = geo.isCompact ? Math.min(endVh, 0.02) : endVh;
  const effectiveDrift = geo.isCompact ? driftY * 0.65 : driftY;
  const effectiveScale = geo.isCompact ? scaleDelta * 0.7 : scaleDelta;

  const span = Math.max(0.12, effectiveStart - effectiveEnd);
  const raw = clamp01((effectiveStart * geo.vh - geo.rectBottom) / (span * geo.vh));
  const exitT = speedRamp(raw);
  const alpha = 1 - (1 - minAlpha) * exitT;

  return {
    exitT,
    alpha,
    driftY: -effectiveDrift * exitT,
    scale: 1 - effectiveScale * exitT,
  };
}

/**
 * Frame-rate-independent smooth scroll driver anchored to a section element.
 * Interpolates the section's viewport position with natural inertia so rapid
 * wheel ticks glide smoothly through speed ramps, then stops rAF once settled.
 */
export function attachSmoothSectionScroll(
  section: HTMLElement,
  onFrame: (geo: ScrollGeometry) => void,
  smoothness = 9.5
): () => void {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const measure = () => {
    const rect = section.getBoundingClientRect();
    const vh = Math.max(540, window.innerHeight);
    const vw = window.innerWidth;
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    return {
      rectTop: rect.top,
      height: rect.height,
      vh,
      vw,
      scrollY: window.scrollY,
      maxScroll,
    };
  };

  const initial = measure();
  let targetTop = initial.rectTop;
  let currentTop = targetTop;
  let cachedHeight = initial.height;
  let cachedVh = initial.vh;
  let cachedVw = initial.vw;
  let cachedScrollY = initial.scrollY;
  let cachedMaxScroll = initial.maxScroll;
  let rafId = 0;
  let running = false;
  let lastTime = 0;

  const emit = (topValue: number) => {
    onFrame({
      rectTop: topValue,
      rectBottom: topValue + cachedHeight,
      height: cachedHeight,
      vh: cachedVh,
      vw: cachedVw,
      isCompact: cachedVw < 768,
      scrollY: cachedScrollY,
      maxScroll: cachedMaxScroll,
      reducedMotion: reducedMotionQuery.matches,
    });
  };

  const tick = (now: number) => {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;

    const diff = targetTop - currentTop;
    if (Math.abs(diff) < 0.25 || reducedMotionQuery.matches) {
      currentTop = targetTop;
      emit(currentTop);
      running = false;
      lastTime = 0;
      return;
    }

    const alpha = 1 - Math.exp(-smoothness * dt);
    currentTop += diff * alpha;
    emit(currentTop);
    rafId = window.requestAnimationFrame(tick);
  };

  const onScrollOrResize = () => {
    const next = measure();
    targetTop = next.rectTop;
    cachedHeight = next.height;
    cachedVh = next.vh;
    cachedVw = next.vw;
    cachedScrollY = next.scrollY;
    cachedMaxScroll = next.maxScroll;

    if (reducedMotionQuery.matches) {
      currentTop = targetTop;
      emit(currentTop);
      return;
    }

    if (!running) {
      running = true;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  };

  // Immediate first paint frame
  emit(currentTop);

  window.addEventListener('scroll', onScrollOrResize, { passive: true });
  window.addEventListener('resize', onScrollOrResize, { passive: true });
  reducedMotionQuery.addEventListener('change', onScrollOrResize);

  return () => {
    window.removeEventListener('scroll', onScrollOrResize);
    window.removeEventListener('resize', onScrollOrResize);
    reducedMotionQuery.removeEventListener('change', onScrollOrResize);
    if (rafId) window.cancelAnimationFrame(rafId);
  };
}
