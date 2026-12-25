'use client';

import React, { useCallback, useRef } from 'react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import {
  isUsableMediaUrl,
  type MidnightLanternConfig,
  type MidnightLanternSong,
} from '@/lib/midnightLanternConfig';
import {
  ASSET_BASE,
  RoyalPlaqueButton,
  TANGLED_BASE,
  type SceneId,
} from './shared';
import baseStyles from './styles/base.module.css';
import sceneStyles from './styles/scene02.module.css';

const styles = { ...baseStyles, ...sceneStyles };

/* 18 Harmonic Audio Spectrum Bars Filling the Right Side of Scene 02's Now Playing Card */
const AUDIO_SPECTRUM_BARS = [
  { peak: 0.42, dur: '0.92s', delay: '-0.12s', rest: 0.22 },
  { peak: 0.68, dur: '0.76s', delay: '-0.44s', rest: 0.30 },
  { peak: 0.94, dur: '0.64s', delay: '-0.28s', rest: 0.42 },
  { peak: 0.58, dur: '0.84s', delay: '-0.61s', rest: 0.34 },
  { peak: 1.00, dur: '0.58s', delay: '-0.19s', rest: 0.52 },
  { peak: 0.76, dur: '0.72s', delay: '-0.53s', rest: 0.38 },
  { peak: 0.88, dur: '0.66s', delay: '-0.35s', rest: 0.46 },
  { peak: 0.52, dur: '0.90s', delay: '-0.72s', rest: 0.28 },
  { peak: 0.96, dur: '0.61s', delay: '-0.08s', rest: 0.50 },
  { peak: 0.82, dur: '0.74s', delay: '-0.47s', rest: 0.40 },
  { peak: 0.64, dur: '0.82s', delay: '-0.23s', rest: 0.32 },
  { peak: 0.92, dur: '0.63s', delay: '-0.59s', rest: 0.45 },
  { peak: 0.72, dur: '0.78s', delay: '-0.31s', rest: 0.36 },
  { peak: 0.98, dur: '0.60s', delay: '-0.15s', rest: 0.48 },
  { peak: 0.62, dur: '0.86s', delay: '-0.66s', rest: 0.30 },
  { peak: 0.84, dur: '0.69s', delay: '-0.39s', rest: 0.38 },
  { peak: 0.54, dur: '0.88s', delay: '-0.51s', rest: 0.26 },
  { peak: 0.36, dur: '0.96s', delay: '-0.21s', rest: 0.20 },
];

interface Scene02Props {
  config: MidnightLanternConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getAdeloraFont: (fieldId: string) => string;
  isMobile: boolean;
  sceneVisitKey: number;
  songs: MidnightLanternSong[];
  safeSongIdx: number;
  currentSong: MidnightLanternSong;
  isPlaying: boolean;
  volume: number;
  discFlipNonce: number;
  isDiscFlipping: boolean;
  handleTogglePlay: () => void;
  handleSelectSong: (nextIdx: number, toggleIfSame?: boolean) => void;
  handleVolumeChange: (nextVol: number) => void;
  navigateScene: (next: SceneId) => void;
}

export default function Scene02({
  config,
  c,
  editorBridge,
  getAdeloraFont,
  isMobile,
  sceneVisitKey,
  songs,
  safeSongIdx,
  currentSong,
  isPlaying,
  volume,
  discFlipNonce,
  isDiscFlipping,
  handleTogglePlay,
  handleSelectSong,
  handleVolumeChange,
  navigateScene,
}: Scene02Props) {
  // Scene 02 Circular 5-Song Wheel Scroll & Drag State
  const wheelCooldownRef = useRef<number>(0);
  const wheelDragRef = useRef<{
    pointerId: number;
    startPos: number;
    didStep: boolean;
  } | null>(null);

  const handleSongWheelScroll = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const primaryDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(primaryDelta) < 8) return;
      const now = performance.now();
      if (now - wheelCooldownRef.current < 210) return;
      wheelCooldownRef.current = now;
      handleSelectSong(safeSongIdx + (primaryDelta > 0 ? 1 : -1), false);
    },
    [handleSelectSong, safeSongIdx]
  );

  // Scene 02 Volume Fader Pointer Drag Helper
  const faderTrackRef = useRef<HTMLDivElement | null>(null);
  const updateVolumeFromPointer = useCallback(
    (clientY: number) => {
      const el = faderTrackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      // Top of fader = 100% volume (1.0), Bottom of fader = 0% volume (0.0)
      const ratio = 1 - (clientY - rect.top) / rect.height;
      handleVolumeChange(ratio);
    },
    [handleVolumeChange]
  );

  return (
    <section
      key={`s2-${sceneVisitKey}`}
      className={styles.sceneLayer}
      aria-label="Our Favorite Songs"
    >
      <header className={styles.s2TopHeader}>
        <CanvasEditableText
          fieldId="songs_section_title"
          value={c.songs_section_title ?? ''}
          fallback={config.favoriteSongs.sectionTitle}
          fontFamily={getAdeloraFont('songs_section_title')}
          tag="h2"
          maxLength={48}
          className={styles.s3TitleText}
          bridge={editorBridge}
        />
      </header>

      <div className={styles.s2VinylWorkspace}>
        {/* Left Column (Top Curved Carousel on Mobile): Circular Scrollable 5-Song Disc Wheel */}
        <div
          className={styles.s2SleevesCol}
          onWheel={handleSongWheelScroll}
          onPointerDown={(e) => {
            wheelDragRef.current = {
              pointerId: e.pointerId,
              startPos: isMobile ? e.clientX : e.clientY,
              didStep: false,
            };
          }}
          onPointerMove={(e) => {
            const drag = wheelDragRef.current;
            if (!drag || drag.pointerId !== e.pointerId) return;
            const currPos = isMobile ? e.clientX : e.clientY;
            const delta = currPos - drag.startPos;
            const threshold = isMobile ? 34 : 42;
            if (Math.abs(delta) >= threshold) {
              drag.startPos = currPos;
              drag.didStep = true;
              // Dragging up/left advances to next song around the wheel; down/right goes previous
              handleSelectSong(safeSongIdx + (delta < 0 ? 1 : -1), false);
            }
          }}
          onPointerUp={() => {
            window.setTimeout(() => {
              wheelDragRef.current = null;
            }, 40);
          }}
          onPointerCancel={() => {
            wheelDragRef.current = null;
          }}
          data-testid="scene2-song-wheel"
        >
          <div className={styles.s2CircularWheelStage}>
            {songs.map((song, idx) => {
              const total = songs.length;
              let rel = idx - safeSongIdx;
              if (rel > Math.floor(total / 2)) rel -= total;
              if (rel < -Math.floor(total / 2)) rel += total;

              const isActive = rel === 0;
              const absRel = Math.abs(rel);

              // Bold circular wheel arc matching reference diagram (center steps right, ±1 & ±2 curve back left)
              const angleRad = (rel * 33 * Math.PI) / 180;
              const wheelStyle: React.CSSProperties = isMobile
                ? {
                    transform: `translate3d(calc(-50% + ${(
                      Math.sin(angleRad) * 114
                    ).toFixed(1)}px), calc(-50% + ${(
                      (1 - Math.cos(angleRad)) * 38
                    ).toFixed(1)}px), 0) scale(${(1 - absRel * 0.13).toFixed(3)})`,
                    zIndex: 20 - absRel * 3,
                    opacity: absRel > 2 ? 0 : 1 - absRel * 0.1,
                  }
                : {
                    transform: `translate3d(calc(-50% + ${(
                      Math.cos(angleRad) * 176 - 134
                    ).toFixed(1)}px), calc(-50% + ${(
                      Math.sin(angleRad) * 212
                    ).toFixed(1)}px), 0) scale(${(1 - absRel * 0.065).toFixed(3)})`,
                    zIndex: 20 - absRel * 3,
                    opacity: absRel > 2 ? 0 : 1 - absRel * 0.08,
                  };

              return (
                <div
                  key={song.id}
                  role="button"
                  tabIndex={0}
                  className={`${styles.s2SleeveUnit} ${
                    isActive ? styles.s2SleeveUnitActive : ''
                  }`}
                  style={wheelStyle}
                  onClick={() => {
                    if (wheelDragRef.current?.didStep) return;
                    handleSelectSong(idx, true);
                    editorBridge?.onSelectField(song.audioFieldId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectSong(idx, true);
                      editorBridge?.onSelectField(song.audioFieldId);
                    }
                  }}
                  data-testid={`song-card-${idx}`}
                  data-active={isActive ? 'true' : 'false'}
                >
                  {/* Black Vinyl Disc: Peeks Slightly (15%) When Unselected, Extends HALFWAY OUT (50%) When Selected! */}
                  <div
                    className={`${styles.s2PeekingBlackDisc} ${
                      isActive ? styles.s2PeekingDiscHalfOut : ''
                    }`}
                    aria-hidden="true"
                  >
                    <img
                      src={`${ASSET_BASE}/vinyl-disc.webp`}
                      alt=""
                      draggable={false}
                      className={styles.s2BlackDiscImg}
                    />
                    <div className={styles.s2BlackDiscCenter} />
                  </div>

                  {/* Larger Square Royal Cream-Parchment & Gold Album Jacket Card */}
                  <div className={styles.s2AlbumJacket}>
                    <div className={styles.s2JacketCoverSlot}>
                      {isUsableMediaUrl(song.coverImage) ? (
                        <img
                          src={song.coverImage}
                          alt={song.title}
                          className={styles.s2JacketCoverImg}
                          draggable={false}
                        />
                      ) : (
                        <div className={styles.s2JacketFallback}>
                          <img
                            src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                            alt=""
                            draggable={false}
                            className={styles.s2JacketSunIcon}
                          />
                          <span className={styles.s2JacketNum}>0{idx + 1}</span>
                        </div>
                      )}
                    </div>
                    <div className={styles.s2JacketSpineLabel}>
                      <span className={styles.s2JacketSongName}>{song.title}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Carved Mahogany & Antique Brass Disc Driver + Now Playing Spectrum Card */}
        <div className={styles.s2PlayerCol}>
          <div className={styles.turntableDeckStage} data-testid="scene2-turntable">
            <img
              src={`${TANGLED_BASE}/turntable-deck-topdown.webp`}
              alt=""
              className={styles.turntableDeckImg}
              draggable={false}
            />

            {/* 3D Flipping Disc: Black Vinyl Back -> Flips 180deg -> Reveals YouTube Cover Art Spinning on Platter */}
            <div
              key={`flip-${discFlipNonce}-${currentSong.id}`}
              className={`${styles.platterDiscAnchor} ${
                isDiscFlipping ? styles.platterDiscFlipping : ''
              }`}
              onClick={handleTogglePlay}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleTogglePlay();
                }
              }}
              aria-label={isPlaying ? 'Pause turntable' : 'Play turntable'}
            >
              <div className={styles.disc3dFlipBody}>
                <div className={styles.discFaceBlackBack}>
                  <img
                    src={`${ASSET_BASE}/vinyl-disc.webp`}
                    alt=""
                    draggable={false}
                    className={styles.s2BlackDiscImg}
                  />
                  <div className={styles.s2BlackDiscCenter} />
                </div>

                <div className={styles.discFacePictureFront}>
                  <div
                    className={`${styles.pictureDiscSpinRotor} ${
                      isPlaying && !isDiscFlipping ? styles.pictureDiscSpinning : ''
                    }`}
                  >
                    <img
                      src={`${ASSET_BASE}/vinyl-disc.webp`}
                      alt=""
                      draggable={false}
                      className={styles.pictureDiscOuterRim}
                    />
                    <div className={styles.pictureDiscArtCircle}>
                      {isUsableMediaUrl(currentSong.coverImage) ? (
                        <img
                          src={currentSong.coverImage}
                          alt={currentSong.title}
                          draggable={false}
                          className={styles.pictureDiscArtImg}
                        />
                      ) : (
                        <div className={styles.pictureDiscFallbackArt}>
                          <img
                            src={`${TANGLED_BASE}/sun-crest-emblem.svg`}
                            alt=""
                            draggable={false}
                            className={styles.pictureDiscFallbackSun}
                          />
                        </div>
                      )}
                      <div className={styles.pictureDiscGrooveSheen} />
                    </div>
                    <div className={styles.pictureDiscSpindlePin} />
                  </div>
                </div>
              </div>
            </div>

            {/* Pivoting Antique Brass S-Tonearm */}
            <img
              src={`${TANGLED_BASE}/brass-tonearm.svg`}
              alt=""
              aria-hidden="true"
              draggable={false}
              className={`${styles.turntableTonearm} ${
                isPlaying && !isDiscFlipping ? styles.turntableTonearmPlaying : ''
              }`}
            />

            {/* Engraved Brass Start / Stop Switch + Jewel Indicator Dot */}
            <button
              type="button"
              className={styles.deckStartStopHitbox}
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Stop turntable' : 'Start turntable'}
              data-testid="turntable-start-stop"
            >
              <span className={styles.deckStartStopLabel}>
                {isPlaying ? 'STOP' : 'START'}
              </span>
            </button>
            <span
              className={`${styles.deckPowerLed} ${
                isPlaying ? styles.deckPowerLedLit : ''
              }`}
              aria-hidden="true"
            />

            {/* Interactive Vertical Brass Volume Fader */}
            <div
              ref={faderTrackRef}
              className={styles.deckVolumeFaderTrack}
              role="slider"
              tabIndex={0}
              aria-label="Music volume"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(volume * 100)}
              onPointerDown={(e) => {
                e.stopPropagation();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {}
                updateVolumeFromPointer(e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) {
                  updateVolumeFromPointer(e.clientY);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  handleVolumeChange(volume + 0.08);
                } else if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  handleVolumeChange(volume - 0.08);
                }
              }}
              data-testid="turntable-volume-fader"
            >
              <div
                className={styles.deckVolumeFillGlow}
                style={{ height: `${Math.round(volume * 100)}%` }}
              />
              <div
                className={styles.deckVolumeBrassKnob}
                style={{ bottom: `calc(${Math.round(volume * 100)}% - 9px)` }}
              />
            </div>

            {/* Floating Golden Musical Notes When Spinning */}
            <img
              src={`${ASSET_BASE}/collage-note-gold.svg`}
              alt=""
              aria-hidden="true"
              draggable={false}
              className={`${styles.musicBoxFloatingNote} ${
                isPlaying ? styles.musicBoxNoteActive1 : ''
              }`}
            />
            <img
              src={`${ASSET_BASE}/collage-note-gold.svg`}
              alt=""
              aria-hidden="true"
              draggable={false}
              className={`${styles.musicBoxFloatingNote} ${
                isPlaying ? styles.musicBoxNoteActive2 : ''
              }`}
            />
          </div>

          {/* Below Disc Driver: YouTube Song Name, Singer, "Didengar saat..." & Audio Spectrum Equalizer */}
          <div className={styles.s2NowPlayingPlaque} data-testid="scene2-now-playing">
            <div className={styles.s2NowPlayingLeft}>
              <div className={styles.s2ListenWhenBadge}>
                <span aria-hidden="true">✦</span>
                <CanvasEditableText
                  fieldId={currentSong.whenFieldId}
                  value={c[currentSong.whenFieldId] ?? ''}
                  fallback={currentSong.listenWhen}
                  fontFamily={getAdeloraFont(currentSong.whenFieldId)}
                  tag="span"
                  maxLength={64}
                  className={styles.s2ListenWhenText}
                  bridge={editorBridge}
                />
              </div>
              <h3 className={styles.s2NowSongTitle}>{currentSong.title}</h3>
              <p className={styles.s2NowSongArtist}>{currentSong.singer}</p>
            </div>

            {/* Warm Antique-Gold Audio Spectrum Filling the Right Side of the Card */}
            <div
              className={`${styles.s2AudioSpectrum} ${
                isPlaying ? styles.s2AudioSpectrumPlaying : ''
              }`}
              style={
                {
                  '--vol-scale': (0.28 + volume * 0.72).toFixed(2),
                } as React.CSSProperties
              }
              aria-hidden="true"
              data-testid="scene2-audio-spectrum"
            >
              {AUDIO_SPECTRUM_BARS.map((bar, bIdx) => (
                <span
                  key={bIdx}
                  className={styles.s2SpectrumBar}
                  style={
                    {
                      '--bar-peak': bar.peak,
                      '--bar-rest': bar.rest,
                      '--bar-dur': bar.dur,
                      '--bar-delay': bar.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.bottomActionDock}>
        <RoyalPlaqueButton onClick={() => navigateScene(3)} testId="scene2-next-cta">
          <CanvasEditableText
            fieldId="songs_cta_label"
            value={c.songs_cta_label ?? ''}
            fallback={config.favoriteSongs.ctaLabel}
            fontFamily={getAdeloraFont('songs_cta_label')}
            tag="span"
            maxLength={34}
            bridge={editorBridge}
          />
        </RoyalPlaqueButton>
      </div>
    </section>
  );
}
