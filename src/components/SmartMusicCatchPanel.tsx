'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Check, Loader2, Pause, Play, Search } from 'lucide-react';
import styles from './SmartMusicCatchPanel.module.css';
import { extractYouTubeVideoId } from '@/lib/midnightLanternAudio';
import type { MusicCatchTrack } from '@/app/api/music/search/route';

interface SmartMusicCatchPanelProps {
  audioFieldId: string;
  audioValue: string;
  startTimeSec: number;
  durationSec?: number;
  currentTitle?: string;
  currentArtist?: string;
  currentCover?: string;
  youtubeOnly?: boolean;
  allowYouTube: boolean;
  language: 'id' | 'en';
  onPickTrack: (track: MusicCatchTrack) => void;
  onChangeStartTime: (seconds: number) => void;
}

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseMmSsInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  if (/^\d+$/.test(trimmed)) {
    return Math.max(0, parseInt(trimmed, 10));
  }
  const parts = trimmed.split(':');
  if (parts.length === 2) {
    const m = parseInt(parts[0], 10);
    const s = parseInt(parts[1], 10);
    if (!Number.isNaN(m) && !Number.isNaN(s)) {
      return Math.max(0, m * 60 + s);
    }
  }
  return null;
}

export default function SmartMusicCatchPanel({
  audioFieldId,
  audioValue,
  startTimeSec,
  durationSec,
  currentTitle,
  currentArtist,
  currentCover,
  youtubeOnly = false,
  allowYouTube,
  language,
  onPickTrack,
  onChangeStartTime,
}: SmartMusicCatchPanelProps) {
  const tr = (id: string, en: string) => (language === 'id' ? id : en);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<MusicCatchTrack[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [testingStart, setTestingStart] = useState(false);
  const [timeDraft, setTimeDraft] = useState(() => formatMmSs(startTimeSec));

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setTimeDraft(formatMmSs(startTimeSec));
  }, [startTimeSec]);

  useEffect(() => {
    return () => {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
    };
  }, []);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
    }
    setPreviewingId(null);
    setTestingStart(false);
  };

  const runSearchQuery = async (rawQuery: string) => {
    const q = rawQuery.trim();
    if (!q) return;

    if (!allowYouTube && !youtubeOnly && extractYouTubeVideoId(q)) {
      setErrorMsg(
        tr(
          'Ketik judul lagu atau nama penyanyi untuk mencari musik.',
          'Type a song title or artist name to search.'
        )
      );
      return;
    }

    stopPreviewAudio();
    setSearching(true);
    setErrorMsg('');

    try {
      const preferYoutube = youtubeOnly || allowYouTube;
      const sourceParam = preferYoutube ? '&source=youtube' : '';
      const res = await fetch(`/api/music/search?q=${encodeURIComponent(q)}${sourceParam}`);
      const data = (await res.json()) as { tracks?: MusicCatchTrack[]; error?: string };
      const list = Array.isArray(data.tracks)
        ? data.tracks.filter((t) => preferYoutube || t.source !== 'youtube')
        : [];
      setResults(list);
      if (list.length === 0) {
        setErrorMsg(
          data.error ||
            (preferYoutube
              ? tr(
                  'Lagu tidak ditemukan di YouTube. Coba kata kunci lain atau tempel link YouTube.',
                  'No YouTube tracks found. Try another keyword or paste a YouTube URL.'
                )
              : tr(
                  'Lagu tidak ditemukan. Coba kata kunci atau judul lain.',
                  'No songs found. Try another keyword or title.'
                ))
        );
      } else if (list.length === 1 && list[0].source === 'youtube' && extractYouTubeVideoId(q)) {
        // Instant 1-step catch when user pastes a direct YouTube link!
        onPickTrack(list[0]);
        setResults([]);
        setQuery('');
      }
    } catch {
      const preferYoutube = youtubeOnly || allowYouTube;
      setErrorMsg(
        preferYoutube
          ? tr(
              'Gagal mengambil data dari YouTube. Periksa koneksi internet Anda.',
              'Could not fetch from YouTube. Please check your connection.'
            )
          : tr(
              'Gagal mencari lagu. Periksa koneksi internet Anda.',
              'Could not search songs. Please check your connection.'
            )
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = () => {
    void runSearchQuery(query);
  };

  const togglePreviewTrack = (track: MusicCatchTrack) => {
    if (track.source === 'youtube') {
      onPickTrack(track);
      return;
    }
    if (previewingId === track.id) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    const audio = new Audio(track.audioUrl);
    audio.volume = 0.8;
    audio.onended = () => setPreviewingId(null);
    previewAudioRef.current = audio;
    setPreviewingId(track.id);
    audio.play().catch(() => setPreviewingId(null));
  };

  const ytVideoId = extractYouTubeVideoId(audioValue);
  const hasDirectAudio =
    !ytVideoId &&
    typeof audioValue === 'string' &&
    (audioValue.startsWith('http://') ||
      audioValue.startsWith('https://') ||
      audioValue.startsWith('data:') ||
      audioValue.startsWith('/'));
  const hasAnyAudio = Boolean(ytVideoId) || hasDirectAudio;

  const isItunesPreview = hasDirectAudio && /mzstatic\.com/i.test(audioValue);
  const maxStartSec = isItunesPreview
    ? 24
    : Math.max(30, (durationSec && durationSec > 15 ? durationSec : 260) - 10);

  const toggleTestCurrentStart = () => {
    if (!hasDirectAudio) return;
    if (testingStart) {
      stopPreviewAudio();
      return;
    }
    stopPreviewAudio();
    const audio = new Audio(audioValue);
    audio.volume = 0.82;
    const seekTarget = Math.min(startTimeSec, maxStartSec);
    audio.addEventListener(
      'loadedmetadata',
      () => {
        try {
          audio.currentTime = Math.min(
            seekTarget,
            Math.max(0, (Number.isFinite(audio.duration) ? audio.duration : 30) - 1.5)
          );
        } catch {}
      },
      { once: true }
    );
    audio.onended = () => setTestingStart(false);
    previewAudioRef.current = audio;
    setTestingStart(true);
    audio.play().catch(() => setTestingStart(false));
  };

  const resolvedCover =
    currentCover || (ytVideoId ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg` : '');

  return (
    <div
      className={youtubeOnly ? styles.catchRootStandalone : styles.catchRoot}
    >
      {ytVideoId && (
        <div className={styles.ytConnectedCard}>
          {resolvedCover ? (
            <img src={resolvedCover} alt={currentTitle || 'YouTube Cover'} className={styles.ytThumb} />
          ) : (
            <div className={styles.ytThumb} />
          )}
          <div className={styles.ytInfo}>
            <p className={styles.ytTitle}>
              {currentTitle || tr('Musik YouTube Terhubung', 'YouTube Track Active')}
            </p>
            <p className={styles.ytSub}>
              {currentArtist ? `${currentArtist} · YouTube` : `youtube.com/watch?v=${ytVideoId}`}
            </p>
          </div>
        </div>
      )}

      {(hasAnyAudio || youtubeOnly) && (allowYouTube || youtubeOnly) && (
        <div className={styles.startBox}>
          <div className={styles.startTopRow}>
            <span className={styles.startLabel}>
              {tr('Mulai putar dari menit:detik', 'Start playback from')}
            </span>
            <div className={styles.startInputWrap}>
              <input
                type="text"
                className={styles.timeInput}
                value={timeDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setTimeDraft(raw);
                  const parsed = parseMmSsInput(raw);
                  if (parsed !== null) {
                    onChangeStartTime(Math.min(maxStartSec, parsed));
                  }
                }}
                onBlur={() => setTimeDraft(formatMmSs(startTimeSec))}
                aria-label={tr('Waktu mulai lagu', 'Song start timestamp')}
              />
              {hasDirectAudio && (
                <button
                  type="button"
                  className={styles.testStartBtn}
                  onClick={toggleTestCurrentStart}
                >
                  {testingStart ? <Pause size={11} /> : <Play size={11} />}
                  <span>{testingStart ? tr('Berhenti', 'Stop') : tr('Tes', 'Test')}</span>
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={maxStartSec}
            step={1}
            value={Math.min(maxStartSec, startTimeSec)}
            onChange={(e) => onChangeStartTime(Number(e.target.value))}
            className={styles.startSlider}
          />
        </div>
      )}

      {!youtubeOnly && (
        <div className={styles.catchHeader}>
          <span className={styles.catchBadge}>
            {allowYouTube
              ? tr('Cari Lagu & Cover Otomatis / Link YouTube', 'Auto Song & Cover Search / YouTube')
              : tr('Cari Lagu & Cover Otomatis', 'Auto Song & Cover Search')}
          </span>
        </div>
      )}

      <div className={styles.searchBar}>
        <input
          id={`music-search-${audioFieldId}`}
          type="text"
          className={styles.searchInput}
          value={query}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            // Auto-catch immediately when user pastes a valid YouTube link!
            if ((youtubeOnly || allowYouTube) && extractYouTubeVideoId(next)) {
              void runSearchQuery(next);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch();
            }
          }}
          placeholder={
            youtubeOnly
              ? tr(
                  'Tempel link YouTube atau cari judul lagu...',
                  'Paste YouTube URL or search song on YouTube...'
                )
              : allowYouTube
                ? tr(
                    'Ketik lagu / penyanyi atau tempel link YouTube...',
                    'Type song / artist or paste YouTube URL...'
                  )
                : tr('Ketik judul lagu atau penyanyi...', 'Type song title or artist...')
          }
        />
        <button
          type="button"
          className={styles.searchBtn}
          onClick={handleSearch}
          disabled={searching || !query.trim()}
        >
          {searching ? <Loader2 size={14} /> : <Search size={14} />}
          <span>
            {searching
              ? tr('Mencari', 'Fetching')
              : youtubeOnly || allowYouTube
                ? tr('Cari YT', 'Search')
                : tr('Cari', 'Search')}
          </span>
        </button>
      </div>

      {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

      {results.length > 0 && (
        <div className={styles.resultsList}>
          {results.map((track) => {
            const isPicked = audioValue === track.audioUrl;
            const isPlayingThis = previewingId === track.id;
            return (
              <div
                key={track.id}
                className={`${styles.resultItem} ${isPicked ? styles.resultItemActive : ''}`}
              >
                {track.coverUrl ? (
                  <img src={track.coverUrl} alt={track.title} className={styles.resultCover} />
                ) : (
                  <div className={styles.resultCover} />
                )}
                <div className={styles.resultMeta}>
                  <p className={styles.resultTitle}>{track.title}</p>
                  <p className={styles.resultArtist}>
                    {track.artist}
                    {track.durationSec ? ` · ${formatMmSs(track.durationSec)}` : ''}
                  </p>
                </div>
                <div className={styles.resultActions}>
                  {track.source !== 'youtube' && (
                    <button
                      type="button"
                      className={styles.previewBtn}
                      onClick={() => togglePreviewTrack(track)}
                      title={tr('Dengar cuplikan', 'Preview track')}
                    >
                      {isPlayingThis ? <Pause size={13} /> : <Play size={13} />}
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.pickBtn}
                    onClick={() => {
                      stopPreviewAudio();
                      onPickTrack(track);
                      if (youtubeOnly) {
                        setResults([]);
                        setQuery('');
                      }
                    }}
                  >
                    {isPicked ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                        <Check size={12} /> {tr('Dipakai', 'Active')}
                      </span>
                    ) : (
                      tr('Pilih', 'Use')
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
