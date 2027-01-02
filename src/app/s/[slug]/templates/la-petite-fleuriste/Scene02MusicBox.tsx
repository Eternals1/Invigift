'use client';

import React, { useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import {
  CanvasEditableText,
  type TemplateEditorBridge,
} from '@/components/CanvasEditable';
import type {
  FleuristeSong,
  LaPetiteFleuristeConfig,
} from '@/lib/laPetiteFleuristeConfig';
import {
  FLEURISTE_ASSETS,
  OrnateFrenchCard,
  ScallopedPageButton,
  type StemId,
} from './shared';
import styles from './LaPetiteFleuriste.module.css';

interface Scene02MusicBoxProps {
  config: LaPetiteFleuristeConfig;
  c: Record<string, string>;
  editorBridge?: TemplateEditorBridge;
  getDisplayFont: (fieldId: string) => string;
  getBodyFont: (fieldId: string) => string;
  songs: FleuristeSong[];
  activeSongIdx: number;
  currentSong: FleuristeSong;
  isPlaying: boolean;
  volume: number;
  onSelectSong: (idx: number) => void;
  onTogglePlay: () => void;
  onVolumeChange: (v: number) => void;
  collectedStems: StemId[];
  onCollectStem: (id: StemId) => void;
  onNextPage: () => void;
}

const DISC_TINTS = [
  'hue-rotate(0deg) saturate(1.04)',
  'hue-rotate(-14deg) saturate(1.12)',
  'hue-rotate(12deg) brightness(1.03)',
  'hue-rotate(-24deg) saturate(0.95)',
  'hue-rotate(20deg) saturate(1.08)',
];

const SPECTRUM_BARS = Array.from({ length: 18 }, (_, i) => i);

export default function Scene02MusicBox({
  config,
  c,
  editorBridge,
  getDisplayFont,
  getBodyFont,
  songs,
  activeSongIdx,
  currentSong,
  isPlaying,
  volume,
  onSelectSong,
  onTogglePlay,
  onVolumeChange,
  collectedStems,
  onCollectStem,
  onNextPage,
}: Scene02MusicBoxProps) {
  const [windNonce, setWindNonce] = useState(0);
  const stem1Collected = collectedStems.includes(1);

  const handleChooseDisc = (idx: number) => {
    setWindNonce((n) => n + 1);
    onSelectSong(idx);
    onCollectStem(1);
  };

  const handlePlayPress = () => {
    setWindNonce((n) => n + 1);
    onTogglePlay();
    onCollectStem(1);
  };

  return (
    <section className={styles.pageViewport} data-testid="scene-02-musicbox">
      <div className={styles.compactHeaderBlock}>
        <p className={styles.sectionEyebrow}>{config.musicBox.sectionEyebrow}</p>
        <CanvasEditableText
          fieldId="music_section_title"
          value={c.music_section_title ?? ''}
          fallback={config.musicBox.sectionTitle}
          fontFamily={getDisplayFont('music_section_title')}
          tag="h2"
          maxLength={52}
          className={styles.pageHeading}
          bridge={editorBridge}
        />
      </div>

      <div className={styles.musicPageGrid}>
        {/* LEFT / TOP: Porcelain Music Box Deck + 5 Floral Resin Disc Strip */}
        <div className={styles.porcelainDeckColumn}>
          <div className={styles.porcelainDeckStage}>
            <div
              className={`${styles.causticRoseAura} ${
                isPlaying ? styles.causticRoseAuraSpin : ''
              }`}
              aria-hidden="true"
            />

            <button
              key={`wind-${windNonce}`}
              type="button"
              className={`${styles.brassWindingKey} ${
                windNonce > 0 || isPlaying ? styles.brassWindingKeyTurn : ''
              }`}
              onClick={handlePlayPress}
              aria-label={isPlaying ? 'Jeda kotak musik' : 'Putar kotak musik'}
            >
              <span className={styles.windingKeyBow} />
              <span className={styles.windingKeyShaft} />
            </button>

            <img
              src={FLEURISTE_ASSETS.porcelainMusicBox}
              alt="Kotak Musik Porselen"
              className={styles.porcelainDeckBaseImg}
            />

            <div
              className={`${styles.activePlatterDisc} ${
                isPlaying ? styles.activePlatterDiscSpinning : ''
              }`}
              onClick={handlePlayPress}
              role="button"
              tabIndex={0}
              aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
            >
              <img
                src={FLEURISTE_ASSETS.pressedFlowerDisc}
                alt=""
                className={styles.activePlatterResinImg}
                style={{ filter: DISC_TINTS[activeSongIdx % DISC_TINTS.length] }}
              />
              {currentSong.coverImage && (
                <div className={styles.activePlatterMedallion}>
                  <img
                    src={currentSong.coverImage}
                    alt={currentSong.title}
                    className={styles.ytCoverCropped}
                  />
                </div>
              )}
              <div className={styles.platterBrassSpindle} aria-hidden="true" />
            </div>

            <img
              src={FLEURISTE_ASSETS.brassTonearm}
              alt=""
              aria-hidden="true"
              className={`${styles.brassTonearmImg} ${
                isPlaying ? styles.brassTonearmEngaged : ''
              }`}
            />
          </div>

          {/* Responsive 5-Disc Selector Row (Works cleanly on both Mobile & Desktop without overflow!) */}
          <div className={styles.discSelectorStrip} role="tablist" aria-label="Pilih Piringan Bunga">
            {songs.map((song, idx) => {
              const active = idx === activeSongIdx;
              return (
                <button
                  key={song.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`${styles.discMiniBtn} ${active ? styles.discMiniBtnActive : ''}`}
                  onClick={() => handleChooseDisc(idx)}
                  title={`${song.title} — ${song.singer}`}
                  data-testid={`floral-disc-btn-${idx + 1}`}
                >
                  <div className={styles.discMiniThumb}>
                    <img
                      src={FLEURISTE_ASSETS.pressedFlowerDisc}
                      alt=""
                      className={styles.discFanResinImg}
                      style={{ filter: DISC_TINTS[idx % DISC_TINTS.length] }}
                    />
                    {song.coverImage && (
                      <span className={styles.discFanCenterCover}>
                        <img src={song.coverImage} alt="" className={styles.ytCoverCropped} />
                      </span>
                    )}
                  </div>
                  <span className={styles.discMiniIndex}>0{idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT / BOTTOM: Ornate Scalloped French Now-Playing Card */}
        <div className={styles.musicCardColumn}>
          <OrnateFrenchCard variant="scalloped" className={styles.nowPlayingOrnateCard}>
            <div className={styles.nowPlayingTopRow}>
              <button
                type="button"
                className={styles.musicPlayCircleBtn}
                onClick={handlePlayPress}
                aria-label={isPlaying ? 'Jeda lagu' : 'Putar lagu'}
                data-testid="musicbox-play-toggle"
              >
                {isPlaying ? <Pause size={17} /> : <Play size={17} />}
              </button>

              <div className={styles.nowPlayingTrackInfo}>
                <span className={styles.nowPlayingEyebrow}>
                  Piringan 0{activeSongIdx + 1} • {isPlaying ? 'Berputar' : 'Siap Diputar'}
                </span>
                <h3 className={styles.nowPlayingTitle}>{currentSong.title}</h3>
                <p className={styles.nowPlayingArtist}>{currentSong.singer}</p>
              </div>

              {currentSong.coverImage && (
                <div className={styles.nowPlayingThumbFrame}>
                  <img src={currentSong.coverImage} alt="" className={styles.ytCoverCropped} />
                </div>
              )}
            </div>

            <div
              className={`${styles.roseSpectrumRow} ${
                isPlaying ? styles.roseSpectrumActive : ''
              }`}
              aria-hidden="true"
            >
              {SPECTRUM_BARS.map((b) => (
                <span
                  key={b}
                  className={styles.roseSpectrumBar}
                  style={{ animationDelay: `${(b * 90) % 720}ms` }}
                />
              ))}
            </div>

            <div className={styles.songMemoryNoteBox}>
              <CanvasEditableText
                fieldId={currentSong.noteFieldId}
                value={c[currentSong.noteFieldId] ?? ''}
                fallback={currentSong.memoryNote}
                fontFamily={getBodyFont(currentSong.noteFieldId)}
                tag="p"
                maxLength={80}
                className={styles.songMemoryNoteText}
                bridge={editorBridge}
              />
            </div>

            <div className={styles.volumeFaderRow}>
              <Volume2 size={15} className={styles.volumeIcon} />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={volume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className={styles.apothecaryVolumeSlider}
                aria-label="Volume musik latar"
              />
            </div>

            <div className={styles.inlineStemStatus}>
              <img
                src={FLEURISTE_ASSETS.stem1Peony}
                alt=""
                className={styles.stemHarvestMiniImg}
                aria-hidden="true"
              />
              <span>
                {stem1Collected
                  ? 'Tangkai I (Sarah Bernhardt Peony) tersimpan di baki buket'
                  : 'Putar piringan lagu untuk memetik Tangkai I (Peony)'}
              </span>
            </div>
          </OrnateFrenchCard>
        </div>
      </div>

      <div className={styles.pageBottomActionRow}>
        <ScallopedPageButton
          label="Buka Kabinet Kenangan"
          onClick={onNextPage}
          testId="next-to-cabinet-btn"
        />
      </div>
    </section>
  );
}
