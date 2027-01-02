'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, Pause, Play } from 'lucide-react';
import type { Site } from '@/types';
import {
  resolveFieldFont,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import { resolveLaPetiteFleuristeConfig } from '@/lib/laPetiteFleuristeConfig';
import { isUsableAudioSource } from '@/lib/midnightLanternConfig';
import { MidnightLanternAudioEngine } from '@/lib/midnightLanternAudio';
import {
  FLEURISTE_ASSETS,
  PAGE_ROMAN_LABELS,
  PAGE_SEQUENCE,
  PETAL_IMAGES,
  type FleuristePageId,
  type StemId,
} from './la-petite-fleuriste/shared';
import BouquetTrayHud from './la-petite-fleuriste/BouquetTrayHud';
import Scene00Cover from './la-petite-fleuriste/Scene00Cover';
import Scene01Entree from './la-petite-fleuriste/Scene01Entree';
import Scene02MusicBox from './la-petite-fleuriste/Scene02MusicBox';
import Scene03Cabinet from './la-petite-fleuriste/Scene03Cabinet';
import Scene04Cloche from './la-petite-fleuriste/Scene04Cloche';
import Scene05LoveClock from './la-petite-fleuriste/Scene05LoveClock';
import Scene06BouquetTable from './la-petite-fleuriste/Scene06BouquetTable';
import Scene07Finale from './la-petite-fleuriste/Scene07Finale';
import styles from './la-petite-fleuriste/LaPetiteFleuriste.module.css';

interface LaPetiteFleuristeProps {
  site: Site;
  editorBridge?: TemplateEditorBridge;
}

const RISING_TWILIGHT_PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  isPetal: i % 2 === 0,
  img: PETAL_IMAGES[i % PETAL_IMAGES.length],
  leftPct: 6 + ((i * 8) % 88),
  delayMs: 200 + i * 540,
  durMs: 8500 + (i % 5) * 1300,
  swayPx: (i % 2 === 0 ? 1 : -1) * (22 + (i % 4) * 12),
}));

export default function LaPetiteFleuriste({ site, editorBridge }: LaPetiteFleuristeProps) {
  const config = useMemo(() => resolveLaPetiteFleuristeConfig(site), [site]);
  const c = (site.customization ?? {}) as Record<string, string>;
  const fieldFonts = site.customization?.fieldFonts as Record<string, string> | undefined;
  const globalFont = site.font || 'Cormorant Garamond';

  const getDisplayFont = useCallback(
    (fieldId: string) =>
      resolveFieldFont(fieldId, fieldFonts, globalFont, '"Cormorant Garamond", Georgia, serif'),
    [fieldFonts, globalFont]
  );

  const getBodyFont = useCallback(
    (fieldId: string) =>
      resolveFieldFont(fieldId, fieldFonts, 'Lora', '"Plus Jakarta Sans", Georgia, serif'),
    [fieldFonts]
  );

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof window === 'undefined') return;
    const sync = () => {
      const w = el.clientWidth || window.innerWidth;
      setIsMobile(w < 768);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, []);

  // Page-per-Page Interactive Storybook State Machine
  const [activePage, setActivePage] = useState<FleuristePageId>(() => {
    const bridgePage = editorBridge?.activePageId as FleuristePageId | undefined;
    return bridgePage && PAGE_SEQUENCE.includes(bridgePage) ? bridgePage : 'gate';
  });
  const [transitionVeilKey, setTransitionVeilKey] = useState(0);
  const [showVeil, setShowVeil] = useState(false);

  // Sync directly when user clicks a different page tab in customizer sidebar
  useEffect(() => {
    const bridgePage = editorBridge?.activePageId as FleuristePageId | undefined;
    if (bridgePage && PAGE_SEQUENCE.includes(bridgePage) && bridgePage !== activePage) {
      setActivePage(bridgePage);
    }
  }, [editorBridge?.activePageId, activePage]);

  const navigateToPage = useCallback(
    (nextPage: FleuristePageId) => {
      if (nextPage === activePage) return;
      setTransitionVeilKey((k) => k + 1);
      setShowVeil(true);
      setActivePage(nextPage);
      editorBridge?.onActivePageChange(nextPage);
      window.setTimeout(() => setShowVeil(false), 520);
    },
    [activePage, editorBridge]
  );

  const currentPageIdx = PAGE_SEQUENCE.indexOf(activePage);
  const isTwilightWorld =
    activePage === 'clock' || activePage === 'bouquet' || activePage === 'finale';

  // Persistent Dual Audio + YouTube Engine (MM:SS Chorus Start Support)
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioEngineRef = useRef<MidnightLanternAudioEngine | null>(null);
  const [activeSongIdx, setActiveSongIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.78);

  const songs = config.musicBox.songs;
  const safeSongIdx = Math.min(activeSongIdx, Math.max(0, songs.length - 1));
  const currentSong = songs[safeSongIdx] ?? songs[0];

  useEffect(() => {
    const engine = new MidnightLanternAudioEngine();
    engine.attachAudioElement(audioElRef.current);
    engine.setVolume(0.78);
    audioEngineRef.current = engine;
    if (songs[0]?.audioUrl) {
      engine.preloadYouTubeTrack(songs[0].audioUrl, songs[0].startTimeSec);
    }
    return () => {
      engine.destroy();
      audioEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const sel = editorBridge?.selectedFieldId;
    if (!sel) return;
    const match = sel.match(/^song_([1-5])_/);
    if (match) {
      setActiveSongIdx(Number(match[1]) - 1);
    }
  }, [editorBridge?.selectedFieldId]);

  const playSongAtIndex = useCallback(
    (idx: number, isInitialUnlock = false) => {
      const target = songs[idx];
      if (!target || !audioEngineRef.current) return;
      if (isUsableAudioSource(target.audioUrl)) {
        if (isInitialUnlock) {
          audioEngineRef.current.unlockAndPlay(target.audioUrl, target.startTimeSec);
        } else {
          audioEngineRef.current.switchTrack(target.audioUrl, true, target.startTimeSec);
        }
        setIsPlaying(true);
      }
    },
    [songs]
  );

  const handleSelectSong = useCallback(
    (idx: number) => {
      setActiveSongIdx(idx);
      playSongAtIndex(idx);
    },
    [playSongAtIndex]
  );

  const handleTogglePlay = useCallback(() => {
    const engine = audioEngineRef.current;
    if (!engine || !currentSong) return;
    if (isPlaying) {
      engine.pause();
      setIsPlaying(false);
    } else {
      playSongAtIndex(safeSongIdx);
    }
  }, [currentSong, isPlaying, playSongAtIndex, safeSongIdx]);

  const handleVolumeChange = useCallback((nextVol: number) => {
    setVolume(nextVol);
    audioEngineRef.current?.setVolume(nextVol);
  }, []);

  const handleEnterAtelier = useCallback(() => {
    playSongAtIndex(safeSongIdx, true);
    navigateToPage('entree');
  }, [navigateToPage, playSongAtIndex, safeSongIdx]);

  // "5 Stems of Us" Bouquet Collection Mechanics
  const [collectedStems, setCollectedStems] = useState<StemId[]>([]);
  const [recentStemToast, setRecentStemToast] = useState<StemId | null>(null);
  const [snipActive, setSnipActive] = useState(false);
  const [bouquetTied, setBouquetTied] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const handleCollectStem = useCallback((id: StemId) => {
    setCollectedStems((prev) => {
      if (prev.includes(id)) return prev;
      setRecentStemToast(id);
      setSnipActive(true);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setRecentStemToast(null);
        setSnipActive(false);
      }, 2800);
      return [...prev, id];
    });
  }, []);

  const handleCollectAllStems = useCallback(() => {
    setCollectedStems([1, 2, 3, 4, 5]);
  }, []);

  const camClass =
    styles[`cam_${activePage}` as keyof typeof styles] || '';

  return (
    <div
      ref={rootRef}
      className={`${styles.stageRoot} ${editorBridge ? styles.stageEditorMode : ''} ${
        isTwilightWorld ? styles.stageTwilightTheme : ''
      }`}
      data-testid="la-petite-fleuriste-root"
    >
      <audio ref={audioElRef} preload="none" />

      {/* Persistent Multi-Plane Sunlit Morning World Backdrop */}
      <div
        className={`${styles.worldBackdrop} ${camClass} ${
          isTwilightWorld ? styles.worldBackdropHidden : ''
        }`}
        aria-hidden="true"
      >
        <img src={FLEURISTE_ASSETS.morningBg} alt="" className={styles.worldBackdropImg} />
        <div className={styles.morningWarmVeil} />
      </div>

      {/* Persistent Multi-Plane Velvet Rose Twilight World Backdrop */}
      <div
        className={`${styles.worldBackdrop} ${camClass} ${
          isTwilightWorld ? '' : styles.worldBackdropHidden
        }`}
        aria-hidden="true"
      >
        <img src={FLEURISTE_ASSETS.twilightBg} alt="" className={styles.worldBackdropImg} />
        <div className={styles.twilightWarmVeil} />
      </div>

      {/* Ambient Rising Twilight Fireflies & Petals on Pages 5-7 */}
      {isTwilightWorld && (
        <div className={styles.twilightRisingField} aria-hidden="true">
          {RISING_TWILIGHT_PARTICLES.map((pt) =>
            pt.isPetal ? (
              <img
                key={pt.id}
                src={pt.img}
                alt=""
                className={styles.risingTwilightPetal}
                style={
                  {
                    left: `${pt.leftPct}%`,
                    animationDelay: `${pt.delayMs}ms`,
                    animationDuration: `${pt.durMs}ms`,
                    '--sway-x': `${pt.swayPx}px`,
                  } as React.CSSProperties
                }
              />
            ) : (
              <span
                key={pt.id}
                className={styles.risingRoseFirefly}
                style={
                  {
                    left: `${pt.leftPct}%`,
                    animationDelay: `${pt.delayMs}ms`,
                    animationDuration: `${pt.durMs}ms`,
                    '--sway-x': `${pt.swayPx}px`,
                  } as React.CSSProperties
                }
              />
            )
          )}
        </div>
      )}

      {/* Top Navigation Chrome (Back Button + Page Dots + Audio Pill) */}
      {activePage !== 'gate' && (
        <header className={styles.topStageChrome}>
          <button
            type="button"
            className={styles.backNavCircleBtn}
            onClick={() => {
              const prev = PAGE_SEQUENCE[Math.max(0, currentPageIdx - 1)];
              if (prev) navigateToPage(prev);
            }}
            aria-label="Halaman sebelumnya"
            data-testid="fleuriste-prev-page-btn"
          >
            <ChevronLeft size={17} strokeWidth={2} />
          </button>

          <nav className={styles.pageStepperNav} aria-label="Navigasi Babak Atelier">
            {PAGE_SEQUENCE.slice(1).map((pid) => {
              const active = pid === activePage;
              return (
                <button
                  key={pid}
                  type="button"
                  className={`${styles.pageStepDotBtn} ${
                    active ? styles.pageStepDotBtnActive : ''
                  }`}
                  onClick={() => navigateToPage(pid)}
                  aria-label={`Babak ${PAGE_ROMAN_LABELS[pid]}`}
                >
                  <span>{PAGE_ROMAN_LABELS[pid]}</span>
                </button>
              );
            })}
          </nav>

          {currentSong && (
            <button
              type="button"
              className={styles.floatingAudioPill}
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Jeda musik latar' : 'Putar musik latar'}
              data-testid="fleuriste-audio-pill"
            >
              <span className={styles.audioPillIcon}>
                {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              </span>
              <span className={styles.audioPillTitle}>{currentSong.title}</span>
            </button>
          )}
        </header>
      )}

      {/* Persistent Bottom-Right Compact Bouquet Tray HUD */}
      {activePage !== 'gate' && (
        <BouquetTrayHud
          collectedStems={collectedStems}
          recentStemToast={recentStemToast}
          snipActive={snipActive}
          onJumpToBouquet={() => navigateToPage('bouquet')}
        />
      )}

      {/* ACTIVE PAGE STAGE (Strictly One Page Per Screen, Interactive on Mobile & Desktop) */}
      <main key={activePage} className={styles.activePageContainer}>
        {activePage === 'gate' && (
          <Scene00Cover
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            onEnterAtelier={handleEnterAtelier}
          />
        )}

        {activePage === 'entree' && (
          <Scene01Entree
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            onNextPage={() => navigateToPage('music')}
          />
        )}

        {activePage === 'music' && currentSong && (
          <Scene02MusicBox
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            songs={songs}
            activeSongIdx={safeSongIdx}
            currentSong={currentSong}
            isPlaying={isPlaying}
            volume={volume}
            onSelectSong={handleSelectSong}
            onTogglePlay={handleTogglePlay}
            onVolumeChange={handleVolumeChange}
            collectedStems={collectedStems}
            onCollectStem={handleCollectStem}
            onNextPage={() => navigateToPage('cabinet')}
          />
        )}

        {activePage === 'cabinet' && (
          <Scene03Cabinet
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            collectedStems={collectedStems}
            onCollectStem={handleCollectStem}
            onNextPage={() => navigateToPage('cloche')}
          />
        )}

        {activePage === 'cloche' && (
          <Scene04Cloche
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            isMobile={isMobile}
            collectedStems={collectedStems}
            onCollectStem={handleCollectStem}
            onNextPage={() => navigateToPage('clock')}
          />
        )}

        {activePage === 'clock' && (
          <Scene05LoveClock
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            collectedStems={collectedStems}
            onCollectStem={handleCollectStem}
            onNextPage={() => navigateToPage('bouquet')}
          />
        )}

        {activePage === 'bouquet' && (
          <Scene06BouquetTable
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            collectedStems={collectedStems}
            onCollectAllStems={handleCollectAllStems}
            bouquetTied={bouquetTied}
            onTieBouquet={() => setBouquetTied(true)}
            onResetBouquet={() => setBouquetTied(false)}
            onNextPage={() => navigateToPage('finale')}
          />
        )}

        {activePage === 'finale' && (
          <Scene07Finale
            config={config}
            c={c}
            editorBridge={editorBridge}
            getDisplayFont={getDisplayFont}
            getBodyFont={getBodyFont}
            onRestartStory={() => navigateToPage('gate')}
          />
        )}
      </main>

      {/* Soft Blush Optical Exposure Veil on Page Switch */}
      {showVeil && (
        <div
          key={`veil-${transitionVeilKey}`}
          className={styles.pageExposureVeil}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
