import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
  Maximize,
  Minimize,
  SkipForward,
  RotateCcw,
  RotateCw,
  PictureInPicture2,
  RectangleHorizontal,
  Settings,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { VideoItem } from '../types/video';
import { formatTime } from '../utils/format';
import { loadIFrameAPI, YTPlayerInstance } from '../utils/ytApi';

interface VideoPlayerProps {
  video: VideoItem;
  autoplay: boolean;
  onToggleAutoplay: () => void;
  onEndedNext: () => void;
  hasNext: boolean;
  theaterMode: boolean;
  onToggleTheater: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function VideoPlayer({
  video,
  autoplay,
  onToggleAutoplay,
  onEndedNext,
  hasNext,
  theaterMode,
  onToggleTheater,
}: VideoPlayerProps) {
  const isEmbed = video.sourceType === 'youtube' && Boolean(video.youtubeId);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const embedHostRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const onEndedNextRef = useRef(onEndedNext);
  const autoplayRef = useRef(autoplay);
  const hasNextRef = useRef(hasNext);

  onEndedNextRef.current = onEndedNext;
  autoplayRef.current = autoplay;
  hasNextRef.current = hasNext;

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(video.durationSeconds || 0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);
  const [embedReady, setEmbedReady] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const canPiP =
    !isEmbed &&
    typeof document !== 'undefined' &&
    'pictureInPictureEnabled' in document &&
    document.pictureInPictureEnabled;

  // Reset shared player state when switching videos
  useEffect(() => {
    setCurrentTime(0);
    setDuration(video.durationSeconds || 0);
    setBuffered(0);
    setHasError(false);
    setIsBuffering(false);
    setShowSpeedMenu(false);
    setShowControls(true);
    setIsPlaying(false);
    setHasStarted(false);
    setEmbedReady(false);

    if (!isEmbed) {
      const el = videoRef.current;
      if (el) {
        el.currentTime = 0;
        el.playbackRate = playbackRate;
        el.volume = muted ? 0 : volume;
        el.play()
          .then(() => {
            setIsPlaying(true);
            setHasStarted(true);
          })
          .catch(() => {
            setIsPlaying(false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video.id, video.videoUrl, isEmbed, retryCount]);

  // Mount & control IFrame Player API for embedded videos (100% BIUZEK skin)
  useEffect(() => {
    if (!isEmbed || !video.youtubeId) return;
    let cancelled = false;
    let pollId: number | null = null;
    const hostEl = embedHostRef.current;
    if (!hostEl) return;

    // Clear previous mount node cleanly
    hostEl.innerHTML = '';
    const mount = document.createElement('div');
    mount.className = 'h-full w-full';
    hostEl.appendChild(mount);

    setIsBuffering(true);

    loadIFrameAPI()
      .then((YT) => {
        if (cancelled) return;
        const player = new YT.Player(mount, {
          videoId: video.youtubeId!,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const p = event.target;
              ytPlayerRef.current = p;
              setEmbedReady(true);
              setIsBuffering(false);
              p.setVolume(Math.round(volume * 100));
              if (muted) p.mute();
              else p.unMute();
              p.setPlaybackRate(playbackRate);
              const d = p.getDuration();
              if (Number.isFinite(d) && d > 0) setDuration(d);
              p.playVideo();

              pollId = window.setInterval(() => {
                try {
                  const t = p.getCurrentTime();
                  const total = p.getDuration();
                  const frac = p.getVideoLoadedFraction();
                  if (Number.isFinite(t)) setCurrentTime(t);
                  if (Number.isFinite(total) && total > 0) {
                    setDuration(total);
                    if (Number.isFinite(frac)) setBuffered(frac * total);
                  }
                } catch {
                  // Ignore if destroyed
                }
              }, 250);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const s = event.data;
              if (s === YT.PlayerState.PLAYING) {
                setIsPlaying(true);
                setHasStarted(true);
                setIsBuffering(false);
                const total = event.target.getDuration();
                if (Number.isFinite(total) && total > 0) setDuration(total);
              } else if (s === YT.PlayerState.PAUSED) {
                setIsPlaying(false);
                setIsBuffering(false);
              } else if (s === YT.PlayerState.BUFFERING) {
                setIsBuffering(true);
              } else if (s === YT.PlayerState.ENDED) {
                setIsPlaying(false);
                setIsBuffering(false);
                if (autoplayRef.current && hasNextRef.current) {
                  onEndedNextRef.current();
                }
              }
            },
            onError: () => {
              if (cancelled) return;
              setHasError(true);
              setIsBuffering(false);
              setIsPlaying(false);
            },
          },
        });
        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (cancelled) return;
        setHasError(true);
        setIsBuffering(false);
      });

    return () => {
      cancelled = true;
      if (pollId !== null) window.clearInterval(pollId);
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // Ignore teardown errors
        }
        ytPlayerRef.current = null;
      }
      if (hostEl) hostEl.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmbed, video.id, video.youtubeId, retryCount]);

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    setShowControls(true);
    if (isPlaying && !showSpeedMenu) {
      hideTimerRef.current = window.setTimeout(() => {
        setShowControls(false);
      }, 2600);
    }
  }, [isPlaying, showSpeedMenu]);

  useEffect(() => {
    if (!isPlaying || showSpeedMenu) {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      setShowControls(true);
    } else {
      scheduleHideControls();
    }
    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [isPlaying, showSpeedMenu, scheduleHideControls]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(e.target as Node)) {
        setShowSpeedMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    if (hasError) return;
    if (isEmbed) {
      const p = ytPlayerRef.current;
      if (!p || !embedReady) return;
      if (isPlaying) {
        p.pauseVideo();
      } else {
        p.playVideo();
        setHasStarted(true);
      }
      return;
    }
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setHasStarted(true))
        .catch(() => {});
    } else {
      el.pause();
    }
  }, [hasError, isEmbed, embedReady, isPlaying]);

  const seekTo = useCallback(
    (targetSeconds: number) => {
      const clamped = Math.max(0, Math.min(duration || 0, targetSeconds));
      setCurrentTime(clamped);
      if (isEmbed) {
        const p = ytPlayerRef.current;
        if (p && embedReady) p.seekTo(clamped, true);
      } else if (videoRef.current) {
        videoRef.current.currentTime = clamped;
      }
      scheduleHideControls();
    },
    [duration, isEmbed, embedReady, scheduleHideControls]
  );

  const seekBy = useCallback(
    (delta: number) => {
      seekTo(currentTime + delta);
    },
    [currentTime, seekTo]
  );

  const toggleMute = useCallback(() => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (isEmbed) {
      const p = ytPlayerRef.current;
      if (p && embedReady) {
        if (nextMuted) p.mute();
        else {
          p.unMute();
          p.setVolume(Math.round(volume * 100));
        }
      }
    } else if (videoRef.current) {
      videoRef.current.muted = nextMuted;
    }
  }, [muted, isEmbed, embedReady, volume]);

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    const nextMuted = val === 0;
    setMuted(nextMuted);
    if (isEmbed) {
      const p = ytPlayerRef.current;
      if (p && embedReady) {
        p.setVolume(Math.round(val * 100));
        if (nextMuted) p.mute();
        else p.unMute();
      }
    } else if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = nextMuted;
    }
  };

  const handleSpeedChange = (rate: number) => {
    setPlaybackRate(rate);
    if (isEmbed) {
      const p = ytPlayerRef.current;
      if (p && embedReady) p.setPlaybackRate(rate);
    } else if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setShowSpeedMenu(false);
  };

  const toggleFullscreen = useCallback(async () => {
    const node = containerRef.current;
    if (!node) return;
    try {
      if (!document.fullscreenElement) {
        await node.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen unavailable
    }
  }, []);

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !canPiP) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // PiP unavailable
    }
  };

  // Unified keyboard shortcuts for ALL videos
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        onToggleTheater();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, seekBy, toggleMute, toggleFullscreen, onToggleTheater]);

  const handleSeekBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(ratio * duration);
  };

  const handleSeekBarMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverX(ratio * 100);
    setHoverTime(ratio * duration);
  };

  const handleRetry = () => {
    setHasError(false);
    setIsBuffering(true);
    if (isEmbed) {
      setRetryCount((c) => c + 1);
    } else if (videoRef.current) {
      videoRef.current.load();
      videoRef.current.play().catch(() => {});
    }
  };

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPct = duration > 0 ? (buffered / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying && !showSpeedMenu) setShowControls(false);
      }}
      className={`group relative w-full select-none overflow-hidden rounded-xl border border-[#242424] bg-black ${
        isFullscreen ? 'rounded-none border-0 h-screen w-screen' : 'aspect-video'
      } ${theaterMode && !isFullscreen ? 'max-h-[74vh]' : ''}`}
    >
      {/* Underlying video engine: native MP4 or skinless IFrame API */}
      {isEmbed ? (
        <div
          ref={embedHostRef}
          className="pointer-events-none h-full w-full overflow-hidden bg-black [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0"
        />
      ) : (
        <video
          ref={videoRef}
          src={video.videoUrl}
          poster={video.thumbnailUrl || undefined}
          playsInline
          preload="metadata"
          onPlay={() => {
            setIsPlaying(true);
            setHasStarted(true);
            setIsBuffering(false);
          }}
          onPause={() => setIsPlaying(false)}
          onWaiting={() => setIsBuffering(true)}
          onCanPlay={() => setIsBuffering(false)}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) setDuration(d);
          }}
          onTimeUpdate={(e) => {
            const el = e.currentTarget;
            setCurrentTime(el.currentTime);
            if (el.buffered.length > 0) {
              setBuffered(el.buffered.end(el.buffered.length - 1));
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            if (autoplay && hasNext) {
              onEndedNext();
            }
          }}
          onError={() => {
            setHasError(true);
            setIsBuffering(false);
            setIsPlaying(false);
          }}
          className="h-full w-full object-contain bg-black"
        />
      )}

      {/* Clean BIUZEK thumbnail cover before first frame or while embed is paused (hides third-party overlays) */}
      {!hasError && isEmbed && (!hasStarted || !isPlaying) && video.thumbnailUrl && (
        <img
          src={video.thumbnailUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90 transition-opacity duration-200"
        />
      )}

      {/* Unified click/double-click interaction layer */}
      {!hasError && (
        <div
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          aria-hidden="true"
          className="absolute inset-0 z-10 cursor-pointer"
        />
      )}

      {/* Subtle BIUZEK top branding bar (fades smoothly with controls) */}
      {!hasError && (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/30 to-transparent px-4 py-3 transition-opacity duration-200 ${
            showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M4.5 3.6C4.5 2.75 5.42 2.22 6.16 2.65L20.16 10.75C20.9 11.18 20.9 12.24 20.16 12.67L6.16 20.77C5.42 21.2 4.5 20.67 4.5 19.82V3.6Z"
                fill="#2f95f6"
              />
            </svg>
            <span
              className="text-xs font-extrabold tracking-tight text-white/95 shrink-0"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              BIUZEK
            </span>
            <span className="text-white/35" aria-hidden="true">·</span>
            <span className="truncate text-xs font-medium text-white/85">{video.title}</span>
          </div>
        </div>
      )}

      {/* Buffering indicator */}
      {isBuffering && !hasError && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-black/30">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 backdrop-blur-xs">
            <Loader2 className="h-8 w-8 animate-spin text-[#2f95f6]" />
          </div>
        </div>
      )}

      {/* BIUZEK center play button when paused */}
      {!isPlaying && !isBuffering && !hasError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Reproducir video"
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/35"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#2f95f6] text-white shadow-xl transition-transform duration-150 hover:scale-105">
            <Play className="ml-1 h-7 w-7 fill-current" />
          </div>
        </button>
      )}

      {/* Error state */}
      {hasError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#141414] p-6 text-center">
          <AlertCircle className="h-10 w-10 text-red-400" />
          <p className="text-base font-semibold text-white">No se pudo cargar este video</p>
          <p className="max-w-md text-xs text-[#a3a3a3]">
            Verifica tu conexión o ábrelo directamente con el botón de abajo.
          </p>
          <div className="mt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={handleRetry}
              className="rounded-full bg-[#2f95f6] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2382dd]"
            >
              Reintentar
            </button>
            {video.sourceType !== 'local' && (
              <a
                href={video.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2a2a2a] px-4 py-2 text-xs font-medium text-[#e5e5e5] hover:bg-[#383838]"
              >
                Abrir video
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Unified BIUZEK bottom controls bar */}
      {!hasError && (
        <div
          className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-3 pb-2.5 pt-10 transition-opacity duration-200 sm:px-4 ${
            showControls || !isPlaying ? 'opacity-100' : 'pointer-events-none opacity-0'
          }`}
        >
          {/* Seek bar */}
          <div
            onClick={handleSeekBarClick}
            onMouseMove={handleSeekBarMove}
            onMouseLeave={() => setHoverTime(null)}
            role="slider"
            aria-label="Barra de progreso del video"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(currentTime)}
            tabIndex={0}
            className="group/seek relative mb-2 flex h-4 cursor-pointer items-center"
          >
            {hoverTime !== null && (
              <div
                className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/90 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white"
                style={{ left: `${Math.max(4, Math.min(96, hoverX))}%` }}
              >
                {formatTime(hoverTime)}
              </div>
            )}
            <div className="relative h-1 w-full rounded-full bg-white/25 transition-all group-hover/seek:h-1.5">
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-white/40"
                style={{ width: `${Math.min(100, bufferedPct)}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#2f95f6]"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
              <div
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-[#2f95f6] shadow transition-transform group-hover/seek:scale-100"
                style={{ left: `${Math.min(100, progressPct)}%` }}
              />
            </div>
          </div>

          {/* Control buttons row */}
          <div className="flex items-center justify-between gap-2">
            {/* Left controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pausar (Espacio)' : 'Reproducir (Espacio)'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </button>

              {hasNext && (
                <button
                  type="button"
                  onClick={onEndedNext}
                  title="Siguiente video"
                  aria-label="Siguiente video"
                  className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                >
                  <SkipForward className="h-4.5 w-4.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => seekBy(-10)}
                title="Retroceder 10 segundos (J)"
                aria-label="Retroceder 10 segundos"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                title="Adelantar 10 segundos (L)"
                aria-label="Adelantar 10 segundos"
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              {/* Volume */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={toggleMute}
                  title={muted ? 'Activar sonido (M)' : 'Silenciar (M)'}
                  aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-5 w-5" />
                  ) : volume < 0.5 ? (
                    <Volume1 className="h-5 w-5" />
                  ) : (
                    <Volume2 className="h-5 w-5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  aria-label="Volumen"
                  className="video-range hidden h-1 w-16 rounded-full bg-white/30 sm:block"
                  style={{
                    background: `linear-gradient(to right, #2f95f6 ${(muted ? 0 : volume) * 100}%, rgba(255,255,255,0.3) ${(muted ? 0 : volume) * 100}%)`,
                  }}
                />
              </div>

              <span className="ml-1 whitespace-nowrap text-xs font-medium tabular-nums text-white/95">
                {formatTime(currentTime)} <span className="text-white/55">/</span>{' '}
                {duration > 0 ? formatTime(duration) : '--:--'}
              </span>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleAutoplay}
                title={
                  autoplay
                    ? 'Reproducción automática activada'
                    : 'Reproducción automática desactivada'
                }
                aria-label="Alternar reproducción automática"
                className="hidden h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-white/90 transition-colors hover:bg-white/15 md:flex"
              >
                <span
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                    autoplay ? 'bg-[#2f95f6]' : 'bg-white/30'
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                      autoplay ? 'translate-x-3.5' : 'translate-x-0.5'
                    }`}
                  />
                </span>
                <span className="hidden whitespace-nowrap xl:inline">Auto</span>
              </button>

              {/* Playback speed */}
              <div className="relative" ref={speedMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowSpeedMenu((prev) => !prev)}
                  title="Velocidad de reproducción"
                  aria-label="Velocidad de reproducción"
                  className="flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold tabular-nums text-white transition-colors hover:bg-white/15"
                >
                  <Settings className="h-4 w-4" />
                  <span>{playbackRate}x</span>
                </button>
                {showSpeedMenu && (
                  <div className="absolute bottom-11 right-0 w-32 rounded-lg border border-[#333333] bg-[#1a1a1a]/95 py-1 shadow-xl backdrop-blur">
                    <p className="px-3 py-1 text-[11px] font-semibold text-[#9a9a9a]">Velocidad</p>
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => handleSpeedChange(rate)}
                        className={`flex w-full items-center justify-between px-3 py-1.5 text-xs tabular-nums transition-colors ${
                          playbackRate === rate
                            ? 'bg-[#2f95f6]/20 font-semibold text-[#2f95f6]'
                            : 'text-[#e5e5e5] hover:bg-[#2a2a2a]'
                        }`}
                      >
                        <span>{rate === 1 ? 'Normal' : `${rate}x`}</span>
                        {playbackRate === rate && <span>•</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {canPiP && (
                <button
                  type="button"
                  onClick={togglePiP}
                  title="Imagen en imagen"
                  aria-label="Imagen en imagen"
                  className="hidden h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15 sm:flex"
                >
                  <PictureInPicture2 className="h-4.5 w-4.5" />
                </button>
              )}

              {!isFullscreen && (
                <button
                  type="button"
                  onClick={onToggleTheater}
                  title={theaterMode ? 'Vista estándar (T)' : 'Modo cine (T)'}
                  aria-label={theaterMode ? 'Salir del modo cine' : 'Activar modo cine'}
                  className={`hidden h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/15 lg:flex ${
                    theaterMode ? 'text-[#2f95f6]' : 'text-white'
                  }`}
                >
                  <RectangleHorizontal className="h-5 w-5" />
                </button>
              )}

              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Salir de pantalla completa (F)' : 'Pantalla completa (F)'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
              >
                {isFullscreen ? (
                  <Minimize className="h-4.5 w-4.5" />
                ) : (
                  <Maximize className="h-4.5 w-4.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
