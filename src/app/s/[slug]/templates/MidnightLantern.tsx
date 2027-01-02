'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Pause, Play, Volume2 } from 'lucide-react';
import type { Site } from '@/types';
import {
  resolveFieldFont,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import {
  isUsableAudioSource,
  resolveMidnightLanternConfig,
} from '@/lib/midnightLanternConfig';
import { MidnightLanternAudioEngine } from '@/lib/midnightLanternAudio';
import {
  TangledRiverCanvasController,
  type RiverCanvasMode,
} from '@/lib/tangledRiverCanvas';
import styles from './midnight-lantern-2627/styles/base.module.css';
import {
  FireworkVideo,
  PAGE_ID_TO_SCENE,
  SCENE1_WATER_LOTUSES,
  SCENE_PAGE_IDS,
  TANGLED_BASE,
  type ClickRippleFx,
  type Scene5Phase,
  type SceneId,
} from './midnight-lantern-2627/shared';
import Scene01 from './midnight-lantern-2627/Scene01';
import Scene02 from './midnight-lantern-2627/Scene02';
import Scene03 from './midnight-lantern-2627/Scene03';
import Scene04 from './midnight-lantern-2627/Scene04';
import Scene05 from './midnight-lantern-2627/Scene05';
import Scene06 from './midnight-lantern-2627/Scene06';

interface MidnightLanternProps {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}

export default function MidnightLantern({ site, editorBridge }: MidnightLanternProps) {
  const config = useMemo(() => resolveMidnightLanternConfig(site), [site]);
  const c = (site.customization ?? {}) as Record<string, string>;
  const fieldFonts = site.customization?.fieldFonts as Record<string, string> | undefined;
  const globalFont = site.font || 'Adelora';

  const getAdeloraFont = (fieldId: string) =>
    resolveFieldFont(fieldId, fieldFonts, globalFont, 'Georgia, serif');
  const getActivistsFont = (fieldId: string) =>
    resolveFieldFont(fieldId, fieldFonts, 'Activists', '"Adelora", serif');

  const stageRootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasCtrlRef = useRef<TangledRiverCanvasController | null>(null);
  const [layoutMode, setLayoutMode] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    const el = stageRootRef.current;
    if (!el || typeof window === 'undefined') return;
    const syncLayout = () => {
      const w = el.clientWidth || window.innerWidth;
      setLayoutMode(w < 768 ? 'mobile' : 'desktop');
      canvasCtrlRef.current?.resize();
    };
    syncLayout();
    const ro = new ResizeObserver(syncLayout);
    ro.observe(el);
    window.addEventListener('resize', syncLayout);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncLayout);
    };
  }, []);

  const isMobile = layoutMode === 'mobile';

  // Scene State Machine
  const [scene, setScene] = useState<SceneId>(1);
  const [sceneVisitKey, setSceneVisitKey] = useState(0);
  const [s1Releasing, setS1Releasing] = useState(false);

  useEffect(() => {
    if (!editorBridge?.activePageId) return;
    const mapped = PAGE_ID_TO_SCENE[editorBridge.activePageId];
    if (mapped && mapped !== scene) {
      setScene(mapped);
      setSceneVisitKey((k) => k + 1);
      setS1Releasing(false);
    }
  }, [editorBridge?.activePageId, scene]);

  const navigateScene = useCallback(
    (next: SceneId) => {
      setScene(next);
      setSceneVisitKey((k) => k + 1);
      setS1Releasing(false);
      editorBridge?.onActivePageChange(SCENE_PAGE_IDS[next]);
    },
    [editorBridge]
  );

  // Persistent 60fps Living River Lantern, Water Ripple & Firework Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctrl = new TangledRiverCanvasController(canvas);
    canvasCtrlRef.current = ctrl;
    ctrl.start();
    return () => {
      ctrl.stop();
      canvasCtrlRef.current = null;
    };
  }, []);

  // Persistent Dual Audio + YouTube Engine with Volume & Start-Time Support
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const sfxElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<MidnightLanternAudioEngine | null>(null);
  const [activeSongIdx, setActiveSongIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.78);

  // Sync Scene02 vinyl turntable directly to whichever song slot the user clicks in sidebar
  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const match = sel.match(/^song_([1-5])_/);
    if (match) {
      setActiveSongIdx(Number(match[1]) - 1);
    }
  }, [editorBridge?.selectedFieldId]);

  useEffect(() => {
    const engine = new MidnightLanternAudioEngine();
    engine.attachAudioElement(audioElRef.current);
    engine.attachSfxElement(sfxElRef.current);
    engine.setVolume(0.78);
    audioEngineRef.current = engine;
    return () => {
      engine.destroy();
      audioEngineRef.current = null;
    };
  }, []);

  const songs = config.favoriteSongs.songs;
  const safeSongIdx = Math.min(activeSongIdx, Math.max(0, songs.length - 1));
  const currentSong = songs[safeSongIdx] ?? songs[0];

  // Pre-warm YouTube player if first song uses a YouTube link so mobile gesture unlock works cleanly
  useEffect(() => {
    if (currentSong?.audioUrl) {
      audioEngineRef.current?.preloadYouTubeTrack(
        currentSong.audioUrl,
        currentSong.startTimeSec
      );
    }
  }, [currentSong?.audioUrl, currentSong?.startTimeSec]);

  // Live-sync edited timeline (startTimeSec) or replaced track URL while editing in Customize mode
  const prevSongSnapshotRef = useRef<{
    idx: number;
    url: string;
    startSec: number;
    allStarts: number[];
  } | null>(null);
  const liveSeekTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (liveSeekTimerRef.current !== null) {
        window.clearTimeout(liveSeekTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const engine = audioEngineRef.current;
    const allStarts = songs.map((s) => s.startTimeSec);
    const currUrl = currentSong?.audioUrl ?? '';
    const currStart = currentSong?.startTimeSec ?? 0;

    const prev = prevSongSnapshotRef.current;
    prevSongSnapshotRef.current = {
      idx: safeSongIdx,
      url: currUrl,
      startSec: currStart,
      allStarts,
    };

    if (!prev || !engine || !currentSong) return;

    const scheduleLiveAction = (fn: () => void) => {
      if (liveSeekTimerRef.current !== null) {
        window.clearTimeout(liveSeekTimerRef.current);
      }
      liveSeekTimerRef.current = window.setTimeout(() => {
        liveSeekTimerRef.current = null;
        fn();
      }, 140);
    };

    // 1. User edited the startTimeSec of a DIFFERENT song slot in the editor sidebar while music is playing:
    //    switch the turntable to that edited slot & immediately preview from the new timestamp
    if (
      editorBridge &&
      isPlaying &&
      prev.idx === safeSongIdx &&
      prev.allStarts.length === allStarts.length
    ) {
      const otherEditedIdx = allStarts.findIndex(
        (sec, i) => i !== safeSongIdx && sec !== prev.allStarts[i]
      );
      if (otherEditedIdx !== -1) {
        const editedSong = songs[otherEditedIdx];
        if (editedSong) {
          setActiveSongIdx(otherEditedIdx);
          scheduleLiveAction(() => {
            audioEngineRef.current?.switchTrack(
              editedSong.audioUrl,
              true,
              editedSong.startTimeSec
            );
          });
          return;
        }
      }
    }

    // 2. Active song slot replaced with a new YouTube/audio track while playing
    if (prev.idx === safeSongIdx && prev.url !== currUrl) {
      if (liveSeekTimerRef.current !== null) {
        window.clearTimeout(liveSeekTimerRef.current);
        liveSeekTimerRef.current = null;
      }
      if (isPlaying) {
        engine.switchTrack(currUrl, true, currStart);
      } else {
        engine.syncStartTime(currUrl, currStart);
      }
      return;
    }

    // 3. Active song slot's startTimeSec (timeline) changed -> seek live while playing (or arm for next play)
    if (prev.idx === safeSongIdx && prev.url === currUrl && prev.startSec !== currStart) {
      if (!isPlaying) {
        engine.syncStartTime(currUrl, currStart);
        return;
      }
      scheduleLiveAction(() => {
        audioEngineRef.current?.syncStartTime(currUrl, currStart);
      });
    }
  }, [songs, safeSongIdx, currentSong, isPlaying, editorBridge]);

  const handleVolumeChange = useCallback((nextVol: number) => {
    const clamped = Math.max(0, Math.min(1, nextVol));
    setVolume(clamped);
    audioEngineRef.current?.setVolume(clamped);
  }, []);

  // Scene 02: 3D Flip-from-Sleeve-to-Player Disc Animation State
  const [discFlipNonce, setDiscFlipNonce] = useState(0);
  const [isDiscFlipping, setIsDiscFlipping] = useState(false);
  const discFlipTimerRef = useRef<number | null>(null);

  const triggerDiscFlipAnimation = useCallback(() => {
    if (discFlipTimerRef.current !== null) {
      window.clearTimeout(discFlipTimerRef.current);
    }
    setIsDiscFlipping(true);
    setDiscFlipNonce((n) => n + 1);
    discFlipTimerRef.current = window.setTimeout(() => {
      setIsDiscFlipping(false);
      discFlipTimerRef.current = null;
    }, 700);
  }, []);

  useEffect(() => {
    if (scene === 2) {
      triggerDiscFlipAnimation();
    }
    return () => {
      if (discFlipTimerRef.current !== null) {
        window.clearTimeout(discFlipTimerRef.current);
      }
    };
  }, [scene, sceneVisitKey, triggerDiscFlipAnimation]);

  const handleTogglePlay = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine || !currentSong) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      engine.play(currentSong.audioUrl, currentSong.startTimeSec);
      setIsPlaying(true);
    }
  }, [currentSong, isPlaying]);

  const handleSelectSong = useCallback(
    (nextIdx: number, toggleIfSame = false) => {
      if (songs.length === 0) return;
      const wrapped = ((nextIdx % songs.length) + songs.length) % songs.length;
      if (wrapped === safeSongIdx) {
        if (toggleIfSame) handleTogglePlay();
        return;
      }
      setActiveSongIdx(wrapped);
      triggerDiscFlipAnimation();
      const nextTrack = songs[wrapped];
      if (nextTrack && audioEngineRef.current) {
        audioEngineRef.current.switchTrack(
          nextTrack.audioUrl,
          true,
          nextTrack.startTimeSec
        );
        setIsPlaying(true);
      }
    },
    [songs, safeSongIdx, handleTogglePlay, triggerDiscFlipAnimation]
  );

  // Scene 01 & 03: Interactive Sky Fireworks & Water Ripples + Drifting Realistic Water Lotuses
  const [lotusOffsets, setLotusOffsets] = useState<Array<{ dx: number; dy: number }>>(() =>
    SCENE1_WATER_LOTUSES.map(() => ({ dx: 0, dy: 0 }))
  );
  const [waterClickRipples, setWaterClickRipples] = useState<ClickRippleFx[]>([]);
  const rippleIdRef = useRef(1);

  const spawnInteractiveWaterFx = useCallback((normX: number, normY: number) => {
    canvasCtrlRef.current?.spawnWaterRipple(normX, normY, 1.25);
    const nextId = rippleIdRef.current++;
    setWaterClickRipples((prev) => [
      ...prev.slice(-6),
      { id: nextId, xPct: normX * 100, yPct: normY * 100 },
    ]);
    window.setTimeout(() => {
      setWaterClickRipples((prev) => prev.filter((r) => r.id !== nextId));
    }, 1400);
  }, []);

  const handleScene1StageClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest('button') ||
        target?.closest('[data-canvas-editable]') ||
        target?.closest('input')
      ) {
        return;
      }
      const root = stageRootRef.current;
      if (!root) return;
      const rect = root.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const normX = (e.clientX - rect.left) / rect.width;
      const normY = (e.clientY - rect.top) / rect.height;

      // Sky click (above the river horizon ~63%) -> Launch celebratory firework!
      if (normY < 0.63) {
        canvasCtrlRef.current?.launchInteractiveSkyFirework(normX, normY);
        return;
      }

      // Water click -> Spawn water ripples AND gently push nearby water lotuses across the river!
      spawnInteractiveWaterFx(normX, normY);
      setLotusOffsets((prev) =>
        SCENE1_WATER_LOTUSES.map((lotus, idx) => {
          const cur = prev[idx] ?? { dx: 0, dy: 0 };
          const curNormX = lotus.normX + cur.dx / rect.width;
          const curNormY = lotus.normY + cur.dy / rect.height;
          const vx = curNormX - normX;
          const vy = curNormY - normY;
          const dist = Math.hypot(vx, vy);
          if (dist > 0.42) return cur;

          const pushStrength = (1 - dist / 0.42) * (isMobile ? 28 : 42);
          const angle = dist < 0.005 ? idx * 1.1 : Math.atan2(vy, vx);
          const nextDx = Math.max(-72, Math.min(72, cur.dx + Math.cos(angle) * pushStrength));
          const nextDy = Math.max(-24, Math.min(24, cur.dy + Math.sin(angle) * pushStrength * 0.45));
          return { dx: nextDx, dy: nextDy };
        })
      );
    },
    [isMobile, spawnInteractiveWaterFx]
  );

  // Candlelight Optical Exposure Dissolve
  const [exposureKey, setExposureKey] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimersRef = useRef<number[]>([]);

  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((t) => window.clearTimeout(t));
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => clearTransitionTimers, [clearTransitionTimers]);

  const triggerExposureTransition = useCallback(
    (targetScene: SceneId) => {
      if (isTransitioning) return;
      clearTransitionTimers();
      setIsTransitioning(true);
      setExposureKey((k) => k + 1);

      const tSwap = window.setTimeout(() => {
        navigateScene(targetScene);
      }, 360);

      const tDone = window.setTimeout(() => {
        setIsTransitioning(false);
      }, 1050);

      transitionTimersRef.current = [tSwap, tDone];
    },
    [isTransitioning, clearTransitionTimers, navigateScene]
  );

  const handleOpenStory = useCallback(() => {
    if (s1Releasing || isTransitioning) return;
    if (currentSong && audioEngineRef.current) {
      audioEngineRef.current.unlockAndPlay(
        currentSong.audioUrl,
        currentSong.startTimeSec
      );
      setIsPlaying(true);
    }
    canvasCtrlRef.current?.launchInteractiveSkyFirework(0.5, 0.28);
    setS1Releasing(true);
    const t = window.setTimeout(() => {
      navigateScene(2);
    }, 520);
    transitionTimersRef.current.push(t);
  }, [s1Releasing, isTransitioning, currentSong, navigateScene]);

  // Scene 03 Persistent Discovery State (preserved if navigating back/forth)
  const [openedCrateItems, setOpenedCrateItems] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [crateTapCounts, setCrateTapCounts] = useState<number[]>([0, 0, 0, 0, 0]);
  const [boxLidOpened, setBoxLidOpened] = useState<boolean>(false);

  // Scene 05: Choreographed Midnight 2026 -> 2027 Sequence
  // Order: 1. Solo Hero Firework -> 2. Accompanying Fireworks -> 3. Lanterns Rise Smoothly From Below
  const [s5Phase, setS5Phase] = useState<Scene5Phase>('calm');
  const [s5RunNonce, setS5RunNonce] = useState(0);
  const s5BlurRef = useRef<SVGFEGaussianBlurElement | null>(null);
  const s5EditorRunRef = useRef(false);

  // Sync Living Canvas Mode & Fireworks Intensity with Active Scene + Scene 05 Phase
  useEffect(() => {
    const ctrl = canvasCtrlRef.current;
    if (!ctrl) return;
    let mode: RiverCanvasMode = 'calm-river';
    let fw = false;
    if (scene === 1) {
      mode = 'calm-river';
      fw = true;
    } else if (scene === 2 || scene === 4) {
      mode = 'intimate-deck';
      fw = false;
    } else if (scene === 3) {
      mode = 'floating-crate';
      fw = false;
    } else if (scene === 5) {
      const multiFwActive =
        s5Phase === 'multiFireworks' ||
        s5Phase === 'lanternsRising' ||
        s5Phase === 'exiting';
      mode = multiFwActive || s5Phase === 'soloFirework' ? 'grand-climax' : 'calm-river';
      fw = multiFwActive;
    } else if (scene === 6) {
      mode = 'wishes';
      fw = false;
    }
    ctrl.setMode(mode, fw);
  }, [scene, s5Phase]);

  useEffect(() => {
    if (scene !== 5) {
      setS5Phase('calm');
      if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
      return;
    }

    if (editorBridge && !s5EditorRunRef.current) {
      setS5Phase('message');
      return;
    }
    s5EditorRunRef.current = false;

    setS5Phase('calm');
    const timers: number[] = [];
    let blurRaf = 0;

    timers.push(window.setTimeout(() => setS5Phase('message'), 600));
    timers.push(window.setTimeout(() => setS5Phase('year2026'), 3550));

    timers.push(
      window.setTimeout(() => {
        setS5Phase('rolling');
        const rollStart = performance.now();
        const rollDur = 1460;
        const animateBlur = (now: number) => {
          const p = Math.min(1, (now - rollStart) / rollDur);
          const bell = Math.sin(p * Math.PI);
          if (s5BlurRef.current) {
            s5BlurRef.current.setAttribute('stdDeviation', `0 ${(bell * 5.2).toFixed(2)}`);
          }
          if (p < 1) {
            blurRaf = window.requestAnimationFrame(animateBlur);
          } else if (s5BlurRef.current) {
            s5BlurRef.current.setAttribute('stdDeviation', '0 0');
          }
        };
        blurRaf = window.requestAnimationFrame(animateBlur);
      }, 4950)
    );

    // Beat 4a (6450ms): 2027 locks -> FIRST, 1 single main highlight firework launches & explodes!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('soloFirework');
        if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
        canvasCtrlRef.current?.launchSoloHeroFirework();
      }, 6450)
    );

    // Beat 4b (7750ms): AFTER the solo highlight firework bursts -> accompanying fireworks join in!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('multiFireworks');
      }, 7750)
    );

    // Beat 4c (8500ms): AFTER fireworks are lighting the sky -> golden lanterns rise smoothly from BELOW!
    timers.push(
      window.setTimeout(() => {
        setS5Phase('lanternsRising');
        canvasCtrlRef.current?.startRisingLanternWave();
      }, 8500)
    );

    if (!editorBridge) {
      timers.push(
        window.setTimeout(() => {
          setS5Phase('exiting');
          triggerExposureTransition(6);
        }, 15200)
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (blurRaf) window.cancelAnimationFrame(blurRaf);
      if (s5BlurRef.current) s5BlurRef.current.setAttribute('stdDeviation', '0 0');
    };
  }, [scene, sceneVisitKey, s5RunNonce, editorBridge, triggerExposureTransition]);

  const camClass =
    scene === 1
      ? styles.camScene1
      : scene === 2
        ? styles.camScene2
        : scene === 3
          ? styles.camScene3
          : scene === 4
            ? styles.camScene4
            : scene === 5
              ? styles.camScene5
              : styles.camScene6;

  const isBoatDeckCloseup = scene === 2 || scene === 4;
  const areWingsParted = scene === 2 || scene === 4 || scene === 6;

  const isS5LockedOrLater =
    s5Phase === 'soloFirework' ||
    s5Phase === 'multiFireworks' ||
    s5Phase === 'lanternsRising' ||
    s5Phase === 'exiting';

  const isS5MultiFireworks =
    s5Phase === 'multiFireworks' ||
    s5Phase === 'lanternsRising' ||
    s5Phase === 'exiting';

  const isS5LanternsRising =
    s5Phase === 'lanternsRising' || s5Phase === 'exiting';

  return (
    <div
      ref={stageRootRef}
      data-layout={layoutMode}
      data-scene={scene}
      className={`${styles.stageRoot} ${editorBridge ? styles.stageEditorMode : ''}`}
    >
      {/* Hidden SVG Vertical Motion Blur Filter for Scene 05 Odometer Roll */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="ml-vertical-blur" x="-15%" y="-30%" width="130%" height="160%">
            <feGaussianBlur ref={s5BlurRef} in="SourceGraphic" stdDeviation="0 0" />
          </filter>
        </defs>
      </svg>

      {/* Persistent Root <audio> Elements */}
      <audio ref={audioElRef} preload="auto" />
      <audio ref={sfxElRef} preload="auto" />

      {/* 1. Persistent Continuous Multi-Plane World Backdrops */}
      <div className={`${styles.worldBackdropLayer} ${camClass}`} aria-hidden="true">
        <img
          src={`${TANGLED_BASE}/river-kingdom-panorama.webp`}
          alt=""
          className={styles.panoramaImg}
          draggable={false}
        />
      </div>

      <div
        className={`${styles.boatDeckBgWrap} ${isBoatDeckCloseup ? styles.boatDeckBgVisible : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/boat-deck-closeup.webp`}
          alt=""
          className={styles.boatDeckBgImg}
          draggable={false}
        />
        <div className={styles.boatDeckVignette} />
      </div>

      {/* 2. Persistent 60fps Living River Lanterns, Water Ripples & Champagne Fireworks */}
      <canvas ref={canvasRef} className={styles.riverCanvas} aria-hidden="true" />

      {/* 2b. Root-Level Screen-Blended Photographic Fireworks */}
      {scene === 1 && (
        <FireworkVideo
          style={{
            top: isMobile ? '-6%' : '-14%',
            right: isMobile ? '-24%' : '4%',
            height: isMobile ? '74%' : '88%',
            aspectRatio: '772 / 1373',
            transform: 'rotate(14deg)',
            opacity: 0.56,
          }}
          playbackRate={0.88}
        />
      )}
      {scene === 5 && isS5MultiFireworks && (
        <>
          <FireworkVideo
            fadeIn
            style={{
              top: isMobile ? '-12%' : '-22%',
              left: isMobile ? '-20%' : '2%',
              height: isMobile ? '102%' : '116%',
              aspectRatio: '772 / 1373',
              transform: 'rotate(-15deg)',
            }}
            playbackRate={0.94}
          />
          <FireworkVideo
            fadeIn
            style={{
              top: isMobile ? '-14%' : '-20%',
              right: isMobile ? '-20%' : '2%',
              height: isMobile ? '104%' : '116%',
              aspectRatio: '772 / 1373',
              transform: 'rotate(15.5deg)',
            }}
            playbackRate={1.04}
            startOffsetSec={1.7}
          />
        </>
      )}

      {/* 3. Persistent Theater-Wing Rim-Lit Weeping Willow Boughs & Depth-of-Field Bokeh Lanterns */}
      <div
        className={`${styles.wingWillowLeft} ${areWingsParted ? styles.wingWillowPartedLeft : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/willow-bough-corner.webp`}
          alt=""
          className={styles.wingWillowImgLeft}
          draggable={false}
        />
      </div>
      <div
        className={`${styles.wingWillowRight} ${areWingsParted ? styles.wingWillowPartedRight : ''}`}
        aria-hidden="true"
      >
        <img
          src={`${TANGLED_BASE}/willow-bough-corner.webp`}
          alt=""
          className={styles.wingWillowImgRight}
          draggable={false}
        />
      </div>

      <img
        src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${styles.fgBokehLanternLeft} ${isBoatDeckCloseup ? styles.fgLanternTucked : ''}`}
      />
      <img
        src={`${TANGLED_BASE}/royal-sky-lantern.webp`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`${styles.fgBokehLanternRight} ${isBoatDeckCloseup ? styles.fgLanternTucked : ''}`}
      />

      {/* Top Controls (Scenes 02 - 06) */}
      {scene >= 2 && currentSong && (
        <button
          type="button"
          className={styles.audioToggleBtn}
          onClick={handleTogglePlay}
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
          data-testid="floating-audio-pill"
        >
          {isPlaying ? (
            <Pause size={13} strokeWidth={2} />
          ) : isUsableAudioSource(currentSong.audioUrl) ? (
            <Play size={13} strokeWidth={2} />
          ) : (
            <Volume2 size={14} strokeWidth={1.8} />
          )}
          <span className={styles.audioToggleTrack}>{currentSong.title}</span>
        </button>
      )}

      {(scene === 2 || scene === 3 || scene === 4) && (
        <button
          type="button"
          className={styles.backNavBtn}
          onClick={() => navigateScene((scene - 1) as SceneId)}
          aria-label="Previous scene"
          data-testid="scene-back-btn"
        >
          <ChevronLeft size={17} strokeWidth={1.9} />
        </button>
      )}

      {scene === 1 && (
        <Scene01
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          getActivistsFont={getActivistsFont}
          isMobile={isMobile}
          sceneVisitKey={sceneVisitKey}
          waterClickRipples={waterClickRipples}
          lotusOffsets={lotusOffsets}
          handleScene1StageClick={handleScene1StageClick}
          handleOpenStory={handleOpenStory}
        />
      )}

      {scene === 2 && currentSong && (
        <Scene02
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          isMobile={isMobile}
          sceneVisitKey={sceneVisitKey}
          songs={songs}
          safeSongIdx={safeSongIdx}
          currentSong={currentSong}
          isPlaying={isPlaying}
          volume={volume}
          discFlipNonce={discFlipNonce}
          isDiscFlipping={isDiscFlipping}
          handleTogglePlay={handleTogglePlay}
          handleSelectSong={handleSelectSong}
          handleVolumeChange={handleVolumeChange}
          navigateScene={navigateScene}
        />
      )}

      {scene === 3 && (
        <Scene03
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          isMobile={isMobile}
          sceneVisitKey={sceneVisitKey}
          stageRootRef={stageRootRef}
          canvasCtrlRef={canvasCtrlRef}
          waterClickRipples={waterClickRipples}
          spawnInteractiveWaterFx={spawnInteractiveWaterFx}
          openedCrateItems={openedCrateItems}
          setOpenedCrateItems={setOpenedCrateItems}
          crateTapCounts={crateTapCounts}
          setCrateTapCounts={setCrateTapCounts}
          boxLidOpened={boxLidOpened}
          setBoxLidOpened={setBoxLidOpened}
          navigateScene={navigateScene}
        />
      )}

      {scene === 4 && (
        <Scene04
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          isMobile={isMobile}
          sceneVisitKey={sceneVisitKey}
          canvasCtrlRef={canvasCtrlRef}
          navigateScene={navigateScene}
        />
      )}

      {scene === 5 && (
        <Scene05
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          isMobile={isMobile}
          sceneVisitKey={sceneVisitKey}
          s5Phase={s5Phase}
          isS5LockedOrLater={isS5LockedOrLater}
          isS5LanternsRising={isS5LanternsRising}
          onReplaySimulation={() => {
            s5EditorRunRef.current = true;
            setS5RunNonce((n) => n + 1);
          }}
        />
      )}

      {scene === 6 && (
        <Scene06
          config={config}
          c={c}
          editorBridge={editorBridge}
          getAdeloraFont={getAdeloraFont}
          sceneVisitKey={sceneVisitKey}
          navigateScene={navigateScene}
        />
      )}

      {/* Candlelight Optical Exposure Dissolve Veil */}
      {isTransitioning && (
        <div key={`exp-${exposureKey}`} className={styles.exposureVeil} aria-hidden="true" />
      )}
    </div>
  );
}
