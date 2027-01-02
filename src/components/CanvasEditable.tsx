'use client';

import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface PhotoFrame {
  /** Horizontal focal point percentage (0 = left edge, 50 = center, 100 = right edge) */
  x: number;
  /** Vertical focal point percentage (0 = top edge, 50 = center, 100 = bottom edge) */
  y: number;
  /** Scale multiplier (1 = fit cover, up to 2.6 = 260% zoom) */
  zoom: number;
}

export const DEFAULT_PHOTO_FRAME: PhotoFrame = { x: 50, y: 50, zoom: 1 };

export function normalizePhotoFrame(raw?: Partial<PhotoFrame> | null): PhotoFrame {
  const x = typeof raw?.x === 'number' && Number.isFinite(raw.x) ? raw.x : 50;
  const y = typeof raw?.y === 'number' && Number.isFinite(raw.y) ? raw.y : 50;
  const zoom = typeof raw?.zoom === 'number' && Number.isFinite(raw.zoom) ? raw.zoom : 1;
  return {
    x: Math.round(Math.max(0, Math.min(100, x)) * 10) / 10,
    y: Math.round(Math.max(0, Math.min(100, y)) * 10) / 10,
    zoom: Math.round(Math.max(1, Math.min(2.6, zoom)) * 100) / 100,
  };
}

export function isDefaultPhotoFrame(frame?: Partial<PhotoFrame> | null): boolean {
  const f = normalizePhotoFrame(frame);
  return Math.abs(f.x - 50) < 0.2 && Math.abs(f.y - 50) < 0.2 && Math.abs(f.zoom - 1) < 0.015;
}

const PhotoFramesContext = createContext<Record<string, PhotoFrame> | undefined>(undefined);

export function PhotoFramesProvider({
  frames,
  children,
}: {
  frames?: Record<string, PhotoFrame>;
  children: React.ReactNode;
}) {
  return <PhotoFramesContext.Provider value={frames}>{children}</PhotoFramesContext.Provider>;
}

export interface TemplateEditorBridge {
  activePageId: string;
  activeSlideIndex?: number;
  selectedFieldId: string | null;
  editingFieldId: string | null;
  /** Monotonic counter incremented on explicit sidebar field/page clicks so preview always scrolls to the target region */
  focusRequestSeq?: number;
  photoFrames?: Record<string, PhotoFrame>;
  adjustingPhotoFieldId?: string | null;
  onSelectField: (fieldId: string) => void;
  onStartInlineEdit: (fieldId: string) => void;
  onEndInlineEdit: () => void;
  onChangeField: (fieldId: string, value: string) => void;
  onTriggerPhotoUpload: (fieldId: string) => void;
  onStartPhotoAdjust?: (fieldId: string) => void;
  onEndPhotoAdjust?: () => void;
  onChangePhotoFrame?: (fieldId: string, frame: PhotoFrame) => void;
  onActivePageChange: (pageId: string) => void;
  onActiveSlideChange?: (slideIndex: number) => void;
}

/**
 * Resolves the exact CSS font-family stack for a specific field, ensuring
 * individual field font overrides always take highest priority over global font.
 */
export function resolveFieldFont(
  fieldId: string,
  fieldFonts: Record<string, string> | undefined,
  globalFont: string | undefined,
  fallbackStack = 'sans-serif'
): string {
  const override = fieldFonts?.[fieldId]?.trim();
  const chosen = override && override.length > 0 ? override : globalFont?.trim() || 'Gilroy';
  return `"${chosen}", ${fallbackStack}`;
}

interface CanvasEditableTextProps {
  fieldId: string;
  value: string;
  fallback: string;
  displayValue?: React.ReactNode;
  fontFamily: string;
  tag?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
  multiline?: boolean;
  maxLength?: number;
  style?: React.CSSProperties;
  className?: string;
  bridge?: TemplateEditorBridge;
}

export function CanvasEditableText({
  fieldId,
  value,
  fallback,
  displayValue,
  fontFamily,
  tag = 'span',
  multiline = false,
  maxLength = 300,
  style,
  className,
  bridge,
}: CanvasEditableTextProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const isSelected = Boolean(bridge && bridge.selectedFieldId === fieldId);
  const isEditing = Boolean(bridge && bridge.editingFieldId === fieldId);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      try {
        inputRef.current.setSelectionRange(len, len);
      } catch {}
    }
  }, [isEditing]);

  const Tag = tag as React.ElementType;
  const shownContent = displayValue !== undefined ? displayValue : value || fallback;

  if (!bridge) {
    return (
      <Tag className={className} style={{ ...style, fontFamily }}>
        {shownContent}
      </Tag>
    );
  }

  if (isEditing) {
    const isBlockTag = tag !== 'span';
    const sharedInputStyle: React.CSSProperties = {
      width: '100%',
      minWidth: multiline || isBlockTag ? 0 : '48px',
      maxWidth: '100%',
      boxSizing: 'border-box',
      fontFamily,
      fontSize: 'inherit',
      fontWeight: 'inherit',
      fontStyle: 'inherit',
      letterSpacing: 'inherit',
      lineHeight: 'inherit',
      textAlign: (style?.textAlign as React.CSSProperties['textAlign']) ?? 'inherit',
      color: 'inherit',
      background: 'rgba(17, 17, 19, 0.42)',
      border: '1.5px solid #B91C47',
      boxShadow: 'none',
      borderRadius: '8px',
      padding: '0.2em 0.45em',
      outline: 'none',
      resize: 'none',
      overflowWrap: 'anywhere',
      wordBreak: 'break-word',
    };

    return (
      <Tag
        className={className}
        style={{
          ...style,
          fontFamily,
          position: 'relative',
          zIndex: 60,
          maxWidth: '100%',
          boxSizing: 'border-box',
        }}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        onDoubleClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        {multiline ? (
          <textarea
            ref={(el) => {
              inputRef.current = el;
            }}
            value={value}
            placeholder={fallback}
            maxLength={maxLength}
            rows={3}
            style={sharedInputStyle}
            onChange={(e) => bridge.onChangeField(fieldId, e.target.value)}
            onBlur={() => bridge.onEndInlineEdit()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                bridge.onEndInlineEdit();
              }
            }}
          />
        ) : (
          <input
            ref={(el) => {
              inputRef.current = el;
            }}
            type="text"
            value={value}
            placeholder={fallback}
            maxLength={maxLength}
            style={sharedInputStyle}
            onChange={(e) => bridge.onChangeField(fieldId, e.target.value)}
            onBlur={() => bridge.onEndInlineEdit()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') {
                e.preventDefault();
                bridge.onEndInlineEdit();
              }
            }}
          />
        )}
      </Tag>
    );
  }

  return (
    <Tag
      className={className}
      data-canvas-field={fieldId}
      title="Klik untuk pilih di panel • Klik 2x untuk edit teks langsung"
      style={{
        ...style,
        fontFamily,
        cursor: 'text',
        borderRadius: style?.borderRadius ?? '6px',
        outline: isSelected ? '1.5px solid #B91C47' : '1px dashed transparent',
        outlineOffset: '3px',
        transition: 'outline-color 140ms ease-out',
      }}
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        bridge.onSelectField(fieldId);
      }}
      onDoubleClick={(e: React.MouseEvent) => {
        e.stopPropagation();
        bridge.onSelectField(fieldId);
        bridge.onStartInlineEdit(fieldId);
      }}
    >
      {shownContent}
    </Tag>
  );
}

/**
 * Recursively applies saved focal point (`objectPosition`) and `zoom` to any non-decorative
 * user `<img>` inside `CanvasEditablePhoto` so pan & zoom work universally across all templates.
 */
function applyPhotoFrameToChildren(
  node: React.ReactNode,
  frame: PhotoFrame,
  inEditor: boolean,
  isInteracting: boolean
): React.ReactNode {
  return React.Children.map(node, (child) => {
    if (!React.isValidElement(child)) return child;

    const props = child.props as Record<string, any>;

    // Skip decorative aria-hidden stickers/ornaments
    if (props['aria-hidden'] === true || props['aria-hidden'] === 'true') {
      return child;
    }

    if (child.type === 'img') {
      const existingStyle = (props.style || {}) as React.CSSProperties;
      const existingTransform =
        typeof existingStyle.transform === 'string' ? existingStyle.transform : '';
      const scalePart = frame.zoom > 1.001 ? `scale(${frame.zoom})` : '';
      const combinedTransform = [existingTransform, scalePart].filter(Boolean).join(' ') || undefined;

      return React.cloneElement(child as React.ReactElement<any>, {
        draggable: false,
        style: {
          ...existingStyle,
          objectPosition: `${frame.x}% ${frame.y}%`,
          transformOrigin: `${frame.x}% ${frame.y}%`,
          transform: combinedTransform,
          userSelect: inEditor ? 'none' : existingStyle.userSelect,
          pointerEvents: inEditor ? 'none' : existingStyle.pointerEvents,
          transition: isInteracting ? 'none' : 'transform 120ms ease-out',
        },
      });
    }

    if (props.children !== undefined) {
      return React.cloneElement(child as React.ReactElement<any>, {
        children: applyPhotoFrameToChildren(props.children, frame, inEditor, isInteracting),
      });
    }

    return child;
  });
}

interface GhostOverlayMetrics {
  src: string;
  vpLeft: number;
  vpTop: number;
  vpWidth: number;
  vpHeight: number;
  clipLeft: number;
  clipTop: number;
  clipWidth: number;
  clipHeight: number;
  fullLeft: number;
  fullTop: number;
  fullWidth: number;
  fullHeight: number;
  angleRad: number;
  clipBorderRadius: string;
}

function getElementRotationRad(el: HTMLElement): number {
  const tf = window.getComputedStyle(el).transform;
  if (!tf || tf === 'none') return 0;
  const match = tf.match(/^matrix\(([^)]+)\)$/);
  if (!match) return 0;
  const parts = match[1].split(',').map((n) => parseFloat(n.trim()));
  if (parts.length < 4 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) return 0;
  return Math.atan2(parts[1], parts[0]);
}

function computeGhostMetrics(
  containerEl: HTMLElement,
  frame: PhotoFrame
): GhostOverlayMetrics | null {
  const imgs = Array.from(containerEl.querySelectorAll<HTMLImageElement>('img'));
  const imgEl = imgs.find((im) => im.getAttribute('aria-hidden') !== 'true');
  if (!imgEl || !imgEl.naturalWidth || !imgEl.naturalHeight) return null;

  const src = imgEl.currentSrc || imgEl.src;
  if (!src) return null;

  const clipEl = (imgEl.parentElement as HTMLElement | null) || containerEl;
  const clipRect = clipEl.getBoundingClientRect();
  if (clipRect.width < 8 || clipRect.height < 8) return null;

  const vpEl = containerEl.closest<HTMLElement>('[data-canvas-viewport="1"]');
  const vpRect = vpEl
    ? vpEl.getBoundingClientRect()
    : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

  const angleRad = getElementRotationRad(clipEl) || getElementRotationRad(containerEl);
  const clipStyle = window.getComputedStyle(clipEl);
  const clipBorderRadius = clipStyle.borderRadius || '0px';

  // For rotated frames (like polaroids), derive unrotated width/height around the visual center
  const cos = Math.abs(Math.cos(angleRad));
  const sin = Math.abs(Math.sin(angleRad));
  let cw = clipRect.width;
  let ch = clipRect.height;
  if (Math.abs(angleRad) > 0.002 && clipEl.offsetWidth > 0 && clipEl.offsetHeight > 0) {
    const scaleApprox =
      clipRect.width / Math.max(1, clipEl.offsetWidth * cos + clipEl.offsetHeight * sin);
    cw = clipEl.offsetWidth * scaleApprox;
    ch = clipEl.offsetHeight * scaleApprox;
  }

  const centerX = clipRect.left + clipRect.width / 2;
  const centerY = clipRect.top + clipRect.height / 2;
  const unrotClipLeft = centerX - cw / 2;
  const unrotClipTop = centerY - ch / 2;

  const natRatio = imgEl.naturalWidth / imgEl.naturalHeight;
  const boxRatio = cw / ch;
  let baseW = cw;
  let baseH = ch;
  if (natRatio > boxRatio) {
    baseH = ch;
    baseW = ch * natRatio;
  } else {
    baseW = cw;
    baseH = cw / natRatio;
  }

  const offsetX = (cw - baseW) * (frame.x / 100);
  const offsetY = (ch - baseH) * (frame.y / 100);
  const ox = cw * (frame.x / 100);
  const oy = ch * (frame.y / 100);

  const fullLeft = unrotClipLeft + ox + (offsetX - ox) * frame.zoom;
  const fullTop = unrotClipTop + oy + (offsetY - oy) * frame.zoom;
  const fullWidth = baseW * frame.zoom;
  const fullHeight = baseH * frame.zoom;

  return {
    src,
    vpLeft: vpRect.left,
    vpTop: vpRect.top,
    vpWidth: vpRect.width,
    vpHeight: vpRect.height,
    clipLeft: unrotClipLeft,
    clipTop: unrotClipTop,
    clipWidth: cw,
    clipHeight: ch,
    fullLeft,
    fullTop,
    fullWidth,
    fullHeight,
    angleRad,
    clipBorderRadius,
  };
}

interface CanvasEditablePhotoProps {
  fieldId: string;
  bridge?: TemplateEditorBridge;
  style?: React.CSSProperties;
  className?: string;
  children: React.ReactNode;
  onNormalClick?: (e: React.MouseEvent) => void;
}

export function CanvasEditablePhoto({
  fieldId,
  bridge,
  style,
  className,
  children,
  onNormalClick,
}: CanvasEditablePhotoProps) {
  const contextFrames = useContext(PhotoFramesContext);
  const rawFrame = bridge?.photoFrames?.[fieldId] ?? contextFrames?.[fieldId];
  const frame = normalizePhotoFrame(rawFrame);

  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<PhotoFrame>(frame);
  frameRef.current = frame;

  const isSelected = Boolean(bridge && bridge.selectedFieldId === fieldId);
  const isAdjusting = Boolean(bridge && bridge.adjustingPhotoFieldId === fieldId);
  const isAdjustingRef = useRef(isAdjusting);
  isAdjustingRef.current = isAdjusting;

  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  const [isDragging, setIsDragging] = useState(false);
  const [ghostMetrics, setGhostMetrics] = useState<GhostOverlayMetrics | null>(null);
  const mouseDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const suppressNextClickRef = useRef(false);
  const lastTapAtRef = useRef(0);

  const showGhost = Boolean(bridge && (isDragging || isAdjusting));

  // Keep translucent uncropped ghost overlay tightly synced with frame & scroll position
  useLayoutEffect(() => {
    if (!showGhost || !containerRef.current) {
      setGhostMetrics(null);
      return;
    }

    let rafId = 0;
    const sync = () => {
      if (!containerRef.current) return;
      setGhostMetrics(computeGhostMetrics(containerRef.current, frameRef.current));
    };

    sync();

    const scheduleSync = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(sync);
    };

    window.addEventListener('scroll', scheduleSync, true);
    window.addEventListener('resize', scheduleSync);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleSync, true);
      window.removeEventListener('resize', scheduleSync);
    };
  }, [showGhost, frame.x, frame.y, frame.zoom]);

  // Native non-passive touch (2-finger instant adjust+pan+pinch OR 1-finger pan in adjust mode) & wheel zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !bridge) return;

    let touchMode: 'none' | 'one' | 'two' = 'none';
    let startMidX = 0;
    let startMidY = 0;
    let startDist = 0;
    let startFrame: PhotoFrame = DEFAULT_PHOTO_FRAME;
    let didGestureMove = false;

    const getDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e: TouchEvent) => {
      const b = bridgeRef.current;
      if (!b?.onChangePhotoFrame) return;

      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        touchMode = 'two';
        didGestureMove = true;
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        startMidX = (t1.clientX + t2.clientX) / 2;
        startMidY = (t1.clientY + t2.clientY) / 2;
        startDist = Math.max(12, getDist(t1, t2));
        startFrame = frameRef.current;
        setIsDragging(true);
        // Mobile: immediately enter floating Adjust Mode & hide Edit bottom sheet on first pan/pinch
        if (!isAdjustingRef.current) {
          b.onStartPhotoAdjust?.(fieldId);
        }
        return;
      }

      if (e.touches.length === 1) {
        if (isAdjustingRef.current) {
          e.preventDefault();
          touchMode = 'one';
          didGestureMove = false;
          startMidX = e.touches[0].clientX;
          startMidY = e.touches[0].clientY;
          startFrame = frameRef.current;
          setIsDragging(true);
        } else {
          touchMode = 'none';
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const b = bridgeRef.current;
      if (!b?.onChangePhotoFrame) return;

      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const dist = Math.max(12, getDist(t1, t2));

        if (touchMode !== 'two') {
          touchMode = 'two';
          startMidX = midX;
          startMidY = midY;
          startDist = dist;
          startFrame = frameRef.current;
          setIsDragging(true);
          if (!isAdjustingRef.current) {
            b.onStartPhotoAdjust?.(fieldId);
          }
        }

        didGestureMove = true;
        const rect = el.getBoundingClientRect();
        const scaleRatio = dist / Math.max(12, startDist);
        const nextZoom = Math.max(1, Math.min(2.6, startFrame.zoom * scaleRatio));
        const speed = 1 / Math.max(0.7, nextZoom * 0.65);
        const dxPct = ((midX - startMidX) / Math.max(40, rect.width)) * 100 * speed;
        const dyPct = ((midY - startMidY) / Math.max(40, rect.height)) * 100 * speed;

        b.onChangePhotoFrame(
          fieldId,
          normalizePhotoFrame({
            x: startFrame.x - dxPct,
            y: startFrame.y - dyPct,
            zoom: nextZoom,
          })
        );
        return;
      }

      if (touchMode === 'one' && e.touches.length === 1 && isAdjustingRef.current) {
        e.preventDefault();
        e.stopPropagation();
        const dx = e.touches[0].clientX - startMidX;
        const dy = e.touches[0].clientY - startMidY;
        if (Math.hypot(dx, dy) > 3) didGestureMove = true;
        const rect = el.getBoundingClientRect();
        const speed = 1 / Math.max(0.7, startFrame.zoom * 0.65);
        const dxPct = (dx / Math.max(40, rect.width)) * 100 * speed;
        const dyPct = (dy / Math.max(40, rect.height)) * 100 * speed;

        b.onChangePhotoFrame(
          fieldId,
          normalizePhotoFrame({
            x: startFrame.x - dxPct,
            y: startFrame.y - dyPct,
            zoom: startFrame.zoom,
          })
        );
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        if (didGestureMove) {
          suppressNextClickRef.current = true;
          window.setTimeout(() => {
            suppressNextClickRef.current = false;
          }, 260);
        } else if (!isAdjustingRef.current) {
          // Quick double-tap on mobile enters floating Adjust Mode (1-finger pan + bottom bar)
          const now = Date.now();
          if (now - lastTapAtRef.current < 320) {
            lastTapAtRef.current = 0;
            bridgeRef.current?.onStartPhotoAdjust?.(fieldId);
            suppressNextClickRef.current = true;
            window.setTimeout(() => {
              suppressNextClickRef.current = false;
            }, 260);
          } else {
            lastTapAtRef.current = now;
          }
        }
        touchMode = 'none';
        didGestureMove = false;
        setIsDragging(false);
      } else if (e.touches.length === 1 && touchMode === 'two') {
        touchMode = isAdjustingRef.current ? 'one' : 'none';
        startMidX = e.touches[0].clientX;
        startMidY = e.touches[0].clientY;
        startFrame = frameRef.current;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isAdjustingRef.current) return;
      const b = bridgeRef.current;
      if (!b?.onChangePhotoFrame) return;
      e.preventDefault();
      e.stopPropagation();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const curr = frameRef.current;
      b.onChangePhotoFrame(
        fieldId,
        normalizePhotoFrame({
          x: curr.x,
          y: curr.y,
          zoom: curr.zoom + delta,
        })
      );
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchEnd, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [bridge, fieldId]);

  const styledChildren = applyPhotoFrameToChildren(children, frame, Boolean(bridge), isDragging);

  // Public site / read-only preview rendering
  if (!bridge) {
    return (
      <div className={className} style={style} onClick={onNormalClick}>
        {styledChildren}
      </div>
    );
  }

  // Desktop mouse drag directly on photo: pan smoothly without popping up the control bar
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !bridge.onChangePhotoFrame) return;

    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = frameRef.current;

    mouseDragRef.current = {
      startX,
      startY,
      origX: orig.x,
      origY: orig.y,
      moved: false,
    };

    const onWindowMove = (ev: MouseEvent) => {
      const state = mouseDragRef.current;
      const el = containerRef.current;
      if (!state || !el) return;

      const dx = ev.clientX - state.startX;
      const dy = ev.clientY - state.startY;
      if (!state.moved && Math.hypot(dx, dy) < 4) return;

      if (!state.moved) {
        state.moved = true;
        setIsDragging(true);
      }

      ev.preventDefault();
      const rect = el.getBoundingClientRect();
      const currZoom = frameRef.current.zoom;
      const speed = 1 / Math.max(0.7, currZoom * 0.65);
      const dxPct = (dx / Math.max(40, rect.width)) * 100 * speed;
      const dyPct = (dy / Math.max(40, rect.height)) * 100 * speed;

      bridgeRef.current?.onChangePhotoFrame?.(
        fieldId,
        normalizePhotoFrame({
          x: state.origX - dxPct,
          y: state.origY - dyPct,
          zoom: currZoom,
        })
      );
    };

    const onWindowUp = () => {
      window.removeEventListener('mousemove', onWindowMove);
      window.removeEventListener('mouseup', onWindowUp);
      if (mouseDragRef.current?.moved) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 120);
      }
      mouseDragRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('mousemove', onWindowMove);
    window.addEventListener('mouseup', onWindowUp);
  };

  // Render translucent ghost layer of uncropped photo area via portal so overflow:hidden never clips it
  const renderGhostPortal = () => {
    if (!ghostMetrics || typeof document === 'undefined') return null;

    const {
      src,
      vpLeft,
      vpTop,
      vpWidth,
      vpHeight,
      clipLeft,
      clipTop,
      clipWidth,
      clipHeight,
      fullLeft,
      fullTop,
      fullWidth,
      fullHeight,
      angleRad,
      clipBorderRadius,
    } = ghostMetrics;

    // Coordinates relative to the preview viewport portal box
    const x1 = clipLeft - vpLeft;
    const y1 = clipTop - vpTop;
    const x2 = x1 + clipWidth;
    const y2 = y1 + clipHeight;
    const cx = x1 + clipWidth / 2;
    const cy = y1 + clipHeight / 2;
    const imgRelLeft = fullLeft - vpLeft;
    const imgRelTop = fullTop - vpTop;

    const rotDeg = (angleRad * 180) / Math.PI;
    const hasRot = Math.abs(rotDeg) > 0.15;

    // Cutout polygon hides the ghost inside the crop window so the in-frame photo stays 100% sharp
    const evenOddCutout = hasRot
      ? undefined
      : `polygon(evenodd, 0px 0px, ${vpWidth}px 0px, ${vpWidth}px ${vpHeight}px, 0px ${vpHeight}px, 0px 0px, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px)`;

    return createPortal(
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: `${vpLeft}px`,
          top: `${vpTop}px`,
          width: `${vpWidth}px`,
          height: `${vpHeight}px`,
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: 940,
        }}
      >
        {/* Uncropped translucent photo ghost layer */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: evenOddCutout,
            transform: hasRot ? `rotate(${rotDeg}deg)` : undefined,
            transformOrigin: hasRot ? `${cx}px ${cy}px` : undefined,
          }}
        >
          <img
            src={src}
            alt=""
            draggable={false}
            style={{
              position: 'absolute',
              left: `${imgRelLeft}px`,
              top: `${imgRelTop}px`,
              width: `${fullWidth}px`,
              height: `${fullHeight}px`,
              maxWidth: 'none',
              maxHeight: 'none',
              opacity: hasRot ? 0.24 : 0.38,
              border: '1px dashed rgba(255, 255, 255, 0.85)',
              boxShadow: '0 0 0 1px rgba(18, 18, 22, 0.35)',
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          />
        </div>

        {/* Crisp crop window guide + subtle rule-of-thirds alignment grid while dragging */}
        <div
          style={{
            position: 'absolute',
            left: `${x1}px`,
            top: `${y1}px`,
            width: `${clipWidth}px`,
            height: `${clipHeight}px`,
            borderRadius: clipBorderRadius,
            border: '1.5px solid rgba(255, 255, 255, 0.94)',
            boxShadow: '0 0 0 1.5px rgba(185, 28, 71, 0.88)',
            transform: hasRot ? `rotate(${rotDeg}deg)` : undefined,
            transformOrigin: 'center center',
            overflow: 'hidden',
            pointerEvents: 'none',
          }}
        >
          {isDragging && (
            <>
              <span
                style={{
                  position: 'absolute',
                  left: '33.33%',
                  top: 0,
                  bottom: 0,
                  width: '1px',
                  background: 'rgba(255, 255, 255, 0.35)',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '66.66%',
                  top: 0,
                  bottom: 0,
                  width: '1px',
                  background: 'rgba(255, 255, 255, 0.35)',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: '33.33%',
                  left: 0,
                  right: 0,
                  height: '1px',
                  background: 'rgba(255, 255, 255, 0.35)',
                }}
              />
              <span
                style={{
                  position: 'absolute',
                  top: '66.66%',
                  left: 0,
                  right: 0,
                  height: '1px',
                  background: 'rgba(255, 255, 255, 0.35)',
                }}
              />
            </>
          )}
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div
      ref={containerRef}
      className={className}
      data-canvas-field={fieldId}
      title="Seret untuk geser foto • Klik 2x untuk buka kontrol zoom (HP: 2 jari)"
      style={{
        ...style,
        cursor: isDragging ? 'grabbing' : isAdjusting ? 'grab' : 'pointer',
        touchAction: isAdjusting ? 'none' : 'pan-y',
        userSelect: 'none',
        outline: isAdjusting
          ? '2px solid #B91C47'
          : isSelected
          ? '2px solid #B91C47'
          : undefined,
        outlineOffset: '2px',
        transition: 'outline-color 140ms ease-out',
      }}
      onMouseDown={handleMouseDown}
      onClick={(e) => {
        e.stopPropagation();
        if (suppressNextClickRef.current) return;
        bridge.onSelectField(fieldId);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (isAdjusting) {
          bridge.onEndPhotoAdjust?.();
        } else {
          bridge.onStartPhotoAdjust?.(fieldId);
        }
      }}
    >
      {styledChildren}
      {renderGhostPortal()}
    </div>
  );
}
