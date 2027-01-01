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

export interface InertialScrollOptions {
  /** Exponential damping stiffness (default 11.5 -> ~87ms silky settle, never sluggish) */
  damping?: number;
  /** Wheel delta multiplier (default 0.92) */
  wheelMultiplier?: number;
  /** Optional lock predicate (e.g. while opening gatefold cover is closed) */
  isLocked?: () => boolean;
  /** Called on every smoothed scroll frame (both inertial wheel and native touch/scrollbar) */
  onScrollFrame?: (scrollTop: number, viewportHeight: number) => void;
}

export interface InertialScrollController {
  scrollTo: (top: number, immediate?: boolean) => void;
  destroy: () => void;
}

function canNestedElementScroll(
  startNode: EventTarget | null,
  boundary: HTMLElement | Window,
  deltaY: number
): boolean {
  if (!(startNode instanceof HTMLElement)) return false;
  let el: HTMLElement | null = startNode;
  const stopEl = boundary === window ? document.body : (boundary as HTMLElement);

  while (el && el !== stopEl && el !== document.documentElement) {
    const tag = el.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) {
      return true;
    }
    const style = window.getComputedStyle(el);
    if (/(auto|scroll)/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 2) {
      if (deltaY < 0 && el.scrollTop > 0) return true;
      if (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    }
    el = el.parentElement;
  }
  return false;
}

/**
 * Lightweight 60/120fps inertial smooth-scroll & parallax frame driver.
 * Smooths stepped mouse-wheel & trackpad scrolling with natural exponential damping
 * while preserving native mobile touch momentum and zero idle rAF overhead.
 */
export function attachInertialSmoothScroll(
  scrollTarget: HTMLElement | Window,
  options: InertialScrollOptions = {}
): InertialScrollController {
  const {
    damping = 11.5,
    wheelMultiplier = 0.94,
    isLocked,
    onScrollFrame,
  } = options;

  const isWin = scrollTarget === window;
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const getScrollTop = (): number =>
    isWin ? window.scrollY || window.pageYOffset || 0 : (scrollTarget as HTMLElement).scrollTop;

  const getViewportHeight = (): number =>
    isWin
      ? window.innerHeight || 800
      : (scrollTarget as HTMLElement).clientHeight || window.innerHeight || 800;

  const getMaxScroll = (): number => {
    if (isWin) {
      const docH = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight
      );
      return Math.max(0, docH - (window.innerHeight || 0));
    }
    const el = scrollTarget as HTMLElement;
    return Math.max(0, el.scrollHeight - el.clientHeight);
  };

  const applyScrollTop = (y: number) => {
    if (isWin) {
      window.scrollTo({ top: y, behavior: 'auto' });
    } else {
      (scrollTarget as HTMLElement).scrollTop = y;
    }
  };

  let currentY = getScrollTop();
  let targetY = currentY;
  let rafId = 0;
  let passiveRafId = 0;
  let running = false;
  let lastTime = 0;
  let programmaticFrame = false;

  const emitFrame = () => {
    if (onScrollFrame) {
      onScrollFrame(currentY, getViewportHeight());
    }
  };

  const tick = (now: number) => {
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
    lastTime = now;

    const maxScroll = getMaxScroll();
    targetY = Math.max(0, Math.min(maxScroll, targetY));

    const diff = targetY - currentY;
    if (Math.abs(diff) < 0.35 || reducedMotionQuery.matches) {
      currentY = targetY;
      programmaticFrame = true;
      applyScrollTop(currentY);
      programmaticFrame = false;
      emitFrame();
      running = false;
      lastTime = 0;
      return;
    }

    const alpha = 1 - Math.exp(-damping * dt);
    currentY += diff * alpha;
    programmaticFrame = true;
    applyScrollTop(currentY);
    programmaticFrame = false;
    emitFrame();

    rafId = window.requestAnimationFrame(tick);
  };

  const startLoop = () => {
    if (!running) {
      running = true;
      lastTime = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (reducedMotionQuery.matches) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
    if (isLocked?.()) {
      e.preventDefault();
      return;
    }
    // Let horizontal carousels / swipe gestures scroll natively
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 4) {
      return;
    }
    if (canNestedElementScroll(e.target, scrollTarget, e.deltaY)) {
      return;
    }

    let dy = e.deltaY;
    if (e.deltaMode === 1) {
      dy *= 34;
    } else if (e.deltaMode === 2) {
      dy *= getViewportHeight() * 0.85;
    }

    // Soft-clamp extreme single wheel ticks so scrolling stays calm and composed
    const clampedDelta = Math.max(-240, Math.min(240, dy * wheelMultiplier));
    const maxScroll = getMaxScroll();
    if (maxScroll <= 0) return;

    e.preventDefault();
    if (!running) {
      currentY = getScrollTop();
      targetY = currentY;
    }
    targetY = Math.max(0, Math.min(maxScroll, targetY + clampedDelta));
    startLoop();
  };

  const onNativeScroll = () => {
    if (programmaticFrame) return;
    if (!running) {
      currentY = getScrollTop();
      targetY = currentY;
      if (!passiveRafId) {
        passiveRafId = window.requestAnimationFrame(() => {
          passiveRafId = 0;
          emitFrame();
        });
      }
    }
  };

  const onTouchStart = () => {
    // Hand control back seamlessly to native hardware momentum on touch interaction
    if (running) {
      if (rafId) window.cancelAnimationFrame(rafId);
      running = false;
      lastTime = 0;
    }
    currentY = getScrollTop();
    targetY = currentY;
  };

  const onResize = () => {
    const maxScroll = getMaxScroll();
    targetY = Math.max(0, Math.min(maxScroll, targetY));
    currentY = Math.max(0, Math.min(maxScroll, getScrollTop()));
    emitFrame();
  };

  const wheelNode: HTMLElement | Window = isWin ? window : (scrollTarget as HTMLElement);
  wheelNode.addEventListener('wheel', onWheel as EventListener, { passive: false });
  scrollTarget.addEventListener('scroll', onNativeScroll, { passive: true });
  wheelNode.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });

  emitFrame();

  return {
    scrollTo: (nextTop: number, immediate = false) => {
      const clamped = Math.max(0, Math.min(getMaxScroll(), nextTop));
      if (immediate || reducedMotionQuery.matches) {
        if (rafId) window.cancelAnimationFrame(rafId);
        running = false;
        currentY = clamped;
        targetY = clamped;
        programmaticFrame = true;
        applyScrollTop(clamped);
        programmaticFrame = false;
        emitFrame();
        return;
      }
      if (!running) {
        currentY = getScrollTop();
      }
      targetY = clamped;
      startLoop();
    },
    destroy: () => {
      wheelNode.removeEventListener('wheel', onWheel as EventListener);
      scrollTarget.removeEventListener('scroll', onNativeScroll);
      wheelNode.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (passiveRafId) window.cancelAnimationFrame(passiveRafId);
    },
  };
}
