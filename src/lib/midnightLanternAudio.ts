/**
 * Dual HTMLAudioElement + Official YouTube IFrame Player Controller for Midnight Lantern 26->27.
 * Zero synthetic Web Audio OscillatorNode beeps or artificial noise generators.
 * Supports:
 * - Direct audio files (.mp3, .m4a, iTunes AAC streams, R2 uploads, data: URLs)
 * - Official YouTube / YouTube Music tracks ("yt:VIDEO_ID" or youtube.com / youtu.be URLs)
 * - Custom per-song start time (startTimeSec) with automatic loop-back to startTimeSec
 * - Smooth master volume control (0..1) wired directly to the Scene 02 Turntable Volume Fader
 */

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume0to100: number) => void;
  getVolume: () => number;
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  getPlayerState?: () => number;
  destroy: () => void;
}

interface YTGlobal {
  Player: new (
    element: HTMLElement | string,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('yt:')) {
    const id = trimmed.slice(3).trim();
    return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  }

  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : /^(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(trimmed)
        ? `https://${trimmed}`
        : '';
    if (!withProto) return null;
    const u = new URL(withProto);
    const host = u.hostname.replace(/^(www\.|m\.|music\.)/i, '').toLowerCase();
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0] ?? '';
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com') {
      if (u.pathname === '/watch') {
        const id = u.searchParams.get('v') ?? '';
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
      }
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

let ytApiPromise: Promise<YTGlobal> | null = null;

function loadYouTubeIframeApi(): Promise<YTGlobal> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<YTGlobal>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      if (window.YT) {
        resolve(window.YT);
      }
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export class MidnightLanternAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private sfxEl: HTMLAudioElement | null = null;
  private activeUrl = '';
  private activeStartTimeSec = 0;
  private startTimeDirty = false;
  private isPlaying = false;
  private masterVolume = 0.78;
  private fadeRaf: number | null = null;

  private ytHostEl: HTMLDivElement | null = null;
  private ytPlayer: YTPlayerInstance | null = null;
  private ytReady = false;
  private ytLoadedVideoId = '';
  private pendingYtCommand: { videoId: string; startSec: number; autoplay: boolean } | null = null;

  private boundAudioEnded = () => {
    if (!this.audioEl || !this.isPlaying || extractYouTubeVideoId(this.activeUrl)) return;
    this.seekAudioSafely(this.audioEl, this.activeStartTimeSec);
    this.audioEl.play().catch(() => {});
  };

  public attachAudioElement(el: HTMLAudioElement | null) {
    if (this.audioEl) {
      this.audioEl.removeEventListener('ended', this.boundAudioEnded);
    }
    this.audioEl = el;
    if (el) {
      el.loop = false; // Managed manually so loops respect activeStartTimeSec!
      el.addEventListener('ended', this.boundAudioEnded);
    }
  }

  public attachSfxElement(el: HTMLAudioElement | null) {
    this.sfxEl = el;
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  public setVolume(vol0to1: number) {
    const clamped = Math.max(0, Math.min(1, vol0to1));
    this.masterVolume = clamped;
    this.cancelFade();
    if (this.audioEl && !extractYouTubeVideoId(this.activeUrl)) {
      this.audioEl.volume = clamped;
    }
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.setVolume(Math.round(clamped * 100));
      } catch {}
    }
  }

  /**
   * Pre-warms the hidden YouTube IFrame Player if any song in the template uses a YouTube track,
   * allowing synchronous gesture playback on mobile browsers when the user taps "Open Our Story".
   */
  public preloadYouTubeTrack(audioUrl: string, startTimeSec = 0) {
    const videoId = extractYouTubeVideoId(audioUrl);
    if (!videoId || typeof window === 'undefined') return;
    this.ensureYtPlayer(videoId, Math.max(0, startTimeSec), false);
  }

  private ensureYtPlayer(initialVideoId: string, startSec: number, autoplay: boolean) {
    if (typeof document === 'undefined') return;

    if (this.ytPlayer && this.ytReady) {
      if (autoplay) {
        if (this.ytLoadedVideoId !== initialVideoId) {
          this.ytLoadedVideoId = initialVideoId;
          this.ytPlayer.loadVideoById({ videoId: initialVideoId, startSeconds: startSec });
        } else {
          this.ytPlayer.seekTo(startSec, true);
          this.ytPlayer.playVideo();
        }
        this.ytPlayer.setVolume(Math.round(this.masterVolume * 100));
      } else if (this.ytLoadedVideoId !== initialVideoId) {
        this.ytLoadedVideoId = initialVideoId;
        this.ytPlayer.cueVideoById({ videoId: initialVideoId, startSeconds: startSec });
      }
      return;
    }

    this.pendingYtCommand = { videoId: initialVideoId, startSec, autoplay };

    if (this.ytHostEl) return; // Already initializing

    const host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.position = 'fixed';
    host.style.left = '-9999px';
    host.style.bottom = '0';
    host.style.width = '200px';
    host.style.height = '200px';
    host.style.opacity = '0.001';
    host.style.pointerEvents = 'none';
    host.style.overflow = 'hidden';
    host.style.zIndex = '-1';

    const mountTarget = document.createElement('div');
    host.appendChild(mountTarget);
    document.body.appendChild(host);
    this.ytHostEl = host;

    loadYouTubeIframeApi()
      .then((YT) => {
        if (!this.ytHostEl) return;
        const cmd = this.pendingYtCommand ?? {
          videoId: initialVideoId,
          startSec,
          autoplay,
        };
        this.ytLoadedVideoId = cmd.videoId;
        this.ytPlayer = new YT.Player(mountTarget, {
          width: 200,
          height: 200,
          videoId: cmd.videoId,
          playerVars: {
            autoplay: cmd.autoplay ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            start: Math.floor(cmd.startSec),
            origin: window.location.origin,
          },
          events: {
            onReady: (ev) => {
              this.ytReady = true;
              const latest = this.pendingYtCommand;
              this.pendingYtCommand = null;
              ev.target.setVolume(Math.round(this.masterVolume * 100));
              if (latest) {
                this.ytLoadedVideoId = latest.videoId;
                if (latest.autoplay && this.isPlaying) {
                  ev.target.loadVideoById({
                    videoId: latest.videoId,
                    startSeconds: latest.startSec,
                  });
                } else {
                  ev.target.cueVideoById({
                    videoId: latest.videoId,
                    startSeconds: latest.startSec,
                  });
                }
              }
            },
            onStateChange: (ev) => {
              // 0 === YT.PlayerState.ENDED -> loop seamlessly back to activeStartTimeSec
              if (ev.data === 0 && this.isPlaying && extractYouTubeVideoId(this.activeUrl)) {
                try {
                  ev.target.seekTo(this.activeStartTimeSec, true);
                  ev.target.playVideo();
                } catch {}
              }
            },
          },
        });
      })
      .catch(() => {});
  }

  private cancelFade() {
    if (this.fadeRaf !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.fadeRaf);
      this.fadeRaf = null;
    }
  }

  private rampVolume(target: number, durationMs: number, onDone?: () => void) {
    this.cancelFade();
    const el = this.audioEl;
    if (!el || typeof window === 'undefined') {
      onDone?.();
      return;
    }
    const startVol = el.volume;
    const startTime = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / Math.max(16, durationMs));
      const eased = 1 - Math.pow(1 - t, 3);
      el.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased));
      if (t < 1) {
        this.fadeRaf = window.requestAnimationFrame(step);
      } else {
        this.fadeRaf = null;
        onDone?.();
      }
    };
    this.fadeRaf = window.requestAnimationFrame(step);
  }

  private seekAudioSafely(el: HTMLAudioElement, desiredSec: number) {
    const cleanSec = Math.max(0, Number.isFinite(desiredSec) ? desiredSec : 0);
    const applySeek = () => {
      try {
        const dur = el.duration;
        if (Number.isFinite(dur) && dur > 1) {
          el.currentTime = Math.min(cleanSec, Math.max(0, dur - 1.5));
        } else if (cleanSec > 0) {
          el.currentTime = cleanSec;
        } else {
          el.currentTime = 0;
        }
      } catch {}
    };

    if (el.readyState >= 1) {
      applySeek();
    } else {
      const onMeta = () => {
        el.removeEventListener('loadedmetadata', onMeta);
        applySeek();
      };
      el.addEventListener('loadedmetadata', onMeta, { once: true });
    }
  }

  private pauseYt() {
    if (this.ytPlayer && this.ytReady) {
      try {
        this.ytPlayer.pauseVideo();
      } catch {}
    }
  }

  /**
   * Unlocks audio playback on Scene 01 CTA click and fades volume 0 -> masterVolume over 1.4s.
   */
  public unlockAndPlay(audioUrl: string, startTimeSec = 0) {
    const cleanUrl = audioUrl.trim();
    this.activeUrl = cleanUrl;
    this.activeStartTimeSec = Math.max(0, startTimeSec);
    this.startTimeDirty = false;
    this.isPlaying = true;
    if (!cleanUrl) return;

    const ytId = extractYouTubeVideoId(cleanUrl);
    if (ytId) {
      if (this.audioEl && !this.audioEl.paused) {
        this.audioEl.pause();
      }
      this.ensureYtPlayer(ytId, this.activeStartTimeSec, true);
      return;
    }

    this.pauseYt();
    const el = this.audioEl;
    if (!el) return;

    if (el.getAttribute('src') !== cleanUrl) {
      el.src = cleanUrl;
    }
    this.seekAudioSafely(el, this.activeStartTimeSec);
    el.volume = 0;
    el.play()
      .then(() => {
        this.rampVolume(this.masterVolume, 1400);
      })
      .catch(() => {});
  }

  /**
   * Smoothly crossfades to another track when flipping a vinyl disc onto the turntable in Scene 02.
   */
  public switchTrack(audioUrl: string, shouldPlay = true, startTimeSec = 0) {
    const nextUrl = audioUrl.trim();
    const nextStart = Math.max(0, startTimeSec);
    this.activeStartTimeSec = nextStart;
    this.startTimeDirty = false;

    if (!shouldPlay) {
      this.activeUrl = nextUrl;
      this.pause();
      return;
    }

    this.isPlaying = true;
    const ytId = extractYouTubeVideoId(nextUrl);

    if (ytId) {
      const startYt = () => {
        this.activeUrl = nextUrl;
        if (this.audioEl) this.audioEl.pause();
        this.ensureYtPlayer(ytId, nextStart, true);
      };
      if (this.audioEl && !this.audioEl.paused) {
        this.rampVolume(0, 140, startYt);
      } else {
        startYt();
      }
      return;
    }

    this.pauseYt();
    const el = this.audioEl;
    if (!el) return;

    const startNext = () => {
      this.activeUrl = nextUrl;
      if (!nextUrl) {
        el.pause();
        return;
      }
      el.src = nextUrl;
      this.seekAudioSafely(el, nextStart);
      el.volume = 0;
      el.play()
        .then(() => {
          this.rampVolume(this.masterVolume, 180);
        })
        .catch(() => {});
    };

    if (this.activeUrl && !el.paused && !extractYouTubeVideoId(this.activeUrl)) {
      this.rampVolume(0, 140, startNext);
    } else {
      startNext();
    }
  }

  /**
   * Live-syncs a newly edited start-time timestamp (e.g. from the Customize timeline slider/input).
   * If this track is currently playing, immediately seeks playback to the new timestamp.
   * If paused, marks the timestamp dirty so the next play() starts at the updated position.
   */
  public syncStartTime(audioUrl: string, startTimeSec: number) {
    const cleanUrl = audioUrl.trim();
    const cleanSec = Math.max(0, Number.isFinite(startTimeSec) ? startTimeSec : 0);
    this.activeStartTimeSec = cleanSec;

    if (!cleanUrl) return;

    const ytId = extractYouTubeVideoId(cleanUrl);
    if (!this.isPlaying) {
      this.startTimeDirty = true;
      if (ytId && this.pendingYtCommand && this.pendingYtCommand.videoId === ytId) {
        this.pendingYtCommand.startSec = cleanSec;
      }
      return;
    }

    // Only seek live if the edited track matches the active playing track
    if (this.activeUrl !== cleanUrl) {
      this.startTimeDirty = true;
      return;
    }

    this.startTimeDirty = false;

    if (ytId) {
      if (this.ytPlayer && this.ytReady && this.ytLoadedVideoId === ytId) {
        try {
          this.ytPlayer.seekTo(cleanSec, true);
          this.ytPlayer.setVolume(Math.round(this.masterVolume * 100));
          this.ytPlayer.playVideo();
        } catch {}
      } else {
        this.ensureYtPlayer(ytId, cleanSec, true);
      }
      return;
    }

    const el = this.audioEl;
    if (!el) return;
    if (el.getAttribute('src') !== cleanUrl) {
      el.src = cleanUrl;
    }
    this.seekAudioSafely(el, cleanSec);
    if (el.paused) {
      el.volume = this.masterVolume;
      el.play().catch(() => {});
    }
  }

  public play(audioUrl: string, startTimeSec?: number) {
    const cleanUrl = audioUrl.trim();
    const isSameTrack = this.activeUrl === cleanUrl;
    this.activeUrl = cleanUrl;
    if (typeof startTimeSec === 'number') {
      const cleanSec = Math.max(0, startTimeSec);
      if (cleanSec !== this.activeStartTimeSec) {
        this.startTimeDirty = true;
      }
      this.activeStartTimeSec = cleanSec;
    }
    const shouldSeekStart = !isSameTrack || this.startTimeDirty;
    this.startTimeDirty = false;
    this.isPlaying = true;
    if (!cleanUrl) return;

    const ytId = extractYouTubeVideoId(cleanUrl);
    if (ytId) {
      if (this.audioEl && !this.audioEl.paused) this.audioEl.pause();
      if (isSameTrack && this.ytPlayer && this.ytReady && this.ytLoadedVideoId === ytId) {
        if (shouldSeekStart) {
          try {
            this.ytPlayer.seekTo(this.activeStartTimeSec, true);
          } catch {}
        }
        this.ytPlayer.setVolume(Math.round(this.masterVolume * 100));
        this.ytPlayer.playVideo();
      } else {
        this.ensureYtPlayer(ytId, this.activeStartTimeSec, true);
      }
      return;
    }

    this.pauseYt();
    const el = this.audioEl;
    if (!el) return;

    if (el.getAttribute('src') !== cleanUrl) {
      el.src = cleanUrl;
      this.seekAudioSafely(el, this.activeStartTimeSec);
    } else if (shouldSeekStart) {
      this.seekAudioSafely(el, this.activeStartTimeSec);
    }
    el.play()
      .then(() => {
        this.rampVolume(this.masterVolume, 280);
      })
      .catch(() => {});
  }

  public pause() {
    this.isPlaying = false;
    this.pauseYt();
    const el = this.audioEl;
    if (!el || el.paused) return;
    this.rampVolume(0, 180, () => {
      if (!this.isPlaying) {
        el.pause();
      }
    });
  }

  public playFireworkSfx(sfxUrl?: string) {
    if (!sfxUrl || !this.sfxEl) return;
    const el = this.sfxEl;
    if (el.getAttribute('src') !== sfxUrl) {
      el.src = sfxUrl;
    }
    el.currentTime = 0;
    el.volume = Math.min(1, this.masterVolume * 0.45);
    el.play().catch(() => {});
  }

  public destroy() {
    this.isPlaying = false;
    this.cancelFade();
    if (this.audioEl) {
      this.audioEl.removeEventListener('ended', this.boundAudioEnded);
      this.audioEl.pause();
    }
    if (this.sfxEl) {
      this.sfxEl.pause();
    }
    if (this.ytPlayer) {
      try {
        this.ytPlayer.destroy();
      } catch {}
      this.ytPlayer = null;
    }
    if (this.ytHostEl && this.ytHostEl.parentNode) {
      this.ytHostEl.parentNode.removeChild(this.ytHostEl);
      this.ytHostEl = null;
    }
    this.ytReady = false;
  }
}
