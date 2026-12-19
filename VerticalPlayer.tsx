import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Captions,
  Check,
  ChevronDown,
  ChevronUp,
  FastForward,
  Heart,
  Layers,
  Lock,
  MessageCircle,
  Pause,
  Play,
  PlaySquare,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  Drama,
  DramaComment,
  Episode,
  PlaybackSpeed,
  UserSettings,
  VideoQuality,
  WatchProgress,
} from '../types/drama';
import { buildDeepLink, copyToClipboard, formatCount, formatTime } from '../lib/format';
import { getApiStreamUrl, getStreamCandidates } from '../lib/stream';
import { EpisodeDrawer } from './EpisodeDrawer';
import { CommentsDrawer } from './CommentsDrawer';
import { UnlockModal } from './UnlockModal';

const SPEEDS: PlaybackSpeed[] = [0.75, 1, 1.25, 1.5, 2];
const QUALITIES: VideoQuality[] = ['Auto', '1080p', '720p', '480p'];

interface VerticalPlayerProps {
  drama: Drama;
  episodeNumber: number;
  progress?: WatchProgress;
  isLiked: boolean;
  isInMyList: boolean;
  comments: DramaComment[];
  settings: UserSettings;
  freePasses: number;
  supabaseConnected: boolean;
  isEpisodeUnlocked: (ep: Episode) => boolean;
  onEpisodeChange: (epNum: number) => void;
  onBack: () => void;
  onToggleLike: (epNum: number) => void;
  onToggleMyList: () => void;
  onSaveProgress: (epNum: number, currentTime: number, duration: number, completed?: boolean) => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onUnlockWithAd: (epNum: number) => Promise<void> | void;
  onUsePass: (epNum: number) => void;
  onUnlockPack: () => void;
  onAddComment: (epNum: number, text: string) => void;
  onToggleCommentLike: (commentId: string) => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'cyan' | 'warning') => void;
}

export function VerticalPlayer({
  drama,
  episodeNumber,
  progress,
  isLiked,
  isInMyList,
  comments,
  settings,
  freePasses,
  supabaseConnected,
  isEpisodeUnlocked,
  onEpisodeChange,
  onBack,
  onToggleLike,
  onToggleMyList,
  onSaveProgress,
  onUpdateSettings,
  onUnlockWithAd,
  onUsePass,
  onUnlockPack,
  onAddComment,
  onToggleCommentLike,
  onToast,
}: VerticalPlayerProps) {
  const episodeIndex = Math.max(
    0,
    drama.episodes.findIndex((e) => e.episode_number === episodeNumber)
  );
  const episode = drama.episodes[episodeIndex] ?? drama.episodes[0];
  const nextEpisode = drama.episodes[episodeIndex + 1] ?? null;
  const prevEpisode = drama.episodes[episodeIndex - 1] ?? null;
  const unlocked = isEpisodeUnlocked(episode);

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTapRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressActiveRef = useRef<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const wheelLockRef = useRef<number>(0);
  const progressThrottleRef = useRef<number>(0);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(episode.duration || 60);
  const [buffering, setBuffering] = useState(false);
  const [streamError, setStreamError] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [preloadReady, setPreloadReady] = useState(false);

  const [synopsisOpen, setSynopsisOpen] = useState(false);
  const [episodeDrawerOpen, setEpisodeDrawerOpen] = useState(false);
  const [commentsDrawerOpen, setCommentsDrawerOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [unlockModal, setUnlockModal] = useState<'ad' | 'pack' | null>(null);

  const [isHolding2x, setIsHolding2x] = useState(false);
  const [tapFlash, setTapFlash] = useState<'play' | 'pause' | null>(null);
  const [hearts, setHearts] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);
  const [swipeDir, setSwipeDir] = useState<'up' | 'down' | null>(null);

  const candidates = useMemo(
    () => getStreamCandidates(episode, settings.simulateStreamError),
    [episode, settings.simulateStreamError]
  );

  const activeStreamUrl = useMemo(() => {
    if (!unlocked) return null;
    if (usingFallback && candidates.fallback) return candidates.fallback;
    return candidates.primary;
  }, [unlocked, usingFallback, candidates]);

  const apiEndpointLabel = getApiStreamUrl(episode.telegram_file_id);

  // Reset per-episode UI states
  useEffect(() => {
    setStreamError(false);
    setUsingFallback(false);
    setBuffering(false);
    setAutoNextCountdown(null);
    setPreloadReady(false);
    setCurrentTime(0);
    setDuration(episode.duration || 60);
    setIsPlaying(unlocked);
  }, [episode.id, unlocked, retryCount]);

  // Apply playback speed & muted state
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = isHolding2x ? 2 : settings.preferredSpeed;
    v.muted = settings.muted;
  }, [isHolding2x, settings.preferredSpeed, settings.muted, activeStreamUrl]);

  // Resume timestamp when metadata loads
  const handleLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    if (Number.isFinite(v.duration) && v.duration > 0) {
      setDuration(v.duration);
    }
    if (
      progress &&
      progress.episodeNumber === episode.episode_number &&
      progress.currentTime > 1 &&
      progress.currentTime < (v.duration || episode.duration) - 2
    ) {
      try {
        v.currentTime = progress.currentTime;
        setCurrentTime(progress.currentTime);
      } catch {
        // Ignore seek error before ready
      }
    }
    if (isPlaying) {
      v.play().catch(() => {
        // Autoplay policy fallback: mute and retry once
        v.muted = true;
        onUpdateSettings({ muted: true });
        v.play().catch(() => setIsPlaying(false));
      });
    }
  };

  // Next episode preload indicator (disabled in Low-Data Mode)
  useEffect(() => {
    if (!nextEpisode || settings.lowDataMode || !unlocked) {
      setPreloadReady(false);
      return;
    }
    const timer = window.setTimeout(() => setPreloadReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, [nextEpisode, settings.lowDataMode, unlocked, episode.id]);

  // Auto-next countdown timer
  useEffect(() => {
    if (autoNextCountdown === null) return;
    if (autoNextCountdown <= 0) {
      setAutoNextCountdown(null);
      if (nextEpisode) {
        triggerEpisodeJump(nextEpisode.episode_number, 'up');
      }
      return;
    }
    const t = window.setTimeout(() => {
      setAutoNextCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(t);
  });

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        episodeDrawerOpen ||
        commentsDrawerOpen ||
        unlockModal
      ) {
        return;
      }
      if (e.key === 'ArrowDown' && nextEpisode) {
        e.preventDefault();
        triggerEpisodeJump(nextEpisode.episode_number, 'up');
      } else if (e.key === 'ArrowUp' && prevEpisode) {
        e.preventDefault();
        triggerEpisodeJump(prevEpisode.episode_number, 'down');
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        onUpdateSettings({ muted: !settings.muted });
      } else if (e.key === 'Escape') {
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const triggerEpisodeJump = useCallback(
    (targetEp: number, dir: 'up' | 'down') => {
      if (navigator.vibrate) navigator.vibrate(10);
      setSwipeDir(dir);
      onEpisodeChange(targetEp);
      window.setTimeout(() => setSwipeDir(null), 260);
    },
    [onEpisodeChange]
  );

  // Android Media Session API (lock-screen & notification shade controls)
  useEffect(() => {
    if (!('mediaSession' in navigator) || !unlocked) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `Ep ${episode.episode_number}: ${episode.title}`,
        artist: drama.title,
        album: 'Aliyan Drama Stream',
        artwork: [
          { src: drama.poster_url, sizes: '512x512', type: 'image/png' },
        ],
      });
      navigator.mediaSession.setActionHandler('play', () => {
        videoRef.current?.play().catch(() => {});
        setIsPlaying(true);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        videoRef.current?.pause();
        setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler('previoustrack', prevEpisode ? () => {
        triggerEpisodeJump(prevEpisode.episode_number, 'down');
      } : null);
      navigator.mediaSession.setActionHandler('nexttrack', nextEpisode ? () => {
        triggerEpisodeJump(nextEpisode.episode_number, 'up');
      } : null);
    } catch {
      // MediaSession not supported in this context
    }
    return () => {
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.setActionHandler('play', null);
          navigator.mediaSession.setActionHandler('pause', null);
          navigator.mediaSession.setActionHandler('previoustrack', null);
          navigator.mediaSession.setActionHandler('nexttrack', null);
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [drama, episode, unlocked, prevEpisode, nextEpisode, triggerEpisodeJump]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !unlocked || streamError) return;
    if (v.paused) {
      v.play().catch(() => {});
      setIsPlaying(true);
      setTapFlash('play');
    } else {
      v.pause();
      setIsPlaying(false);
      setTapFlash('pause');
    }
    window.setTimeout(() => setTapFlash(null), 550);
  };

  const spawnHeart = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const x = rect ? clientX - rect.left : 180;
    const y = rect ? clientY - rect.top : 300;
    const id = Date.now() + Math.random();
    setHearts((prev) => [...prev, { id, x, y }]);
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((h) => h.id !== id));
    }, 850);
  };

  const handleVideoTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (longPressActiveRef.current) {
      longPressActiveRef.current = false;
      return;
    }
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (navigator.vibrate) navigator.vibrate([12, 24, 12]);
      spawnHeart(e.clientX, e.clientY);
      if (!isLiked) onToggleLike(episode.episode_number);
    } else {
      singleTapTimerRef.current = window.setTimeout(() => {
        togglePlay();
      }, 240);
    }
    lastTapRef.current = now;
  };

  const startLongPress = () => {
    if (!unlocked || streamError) return;
    longPressActiveRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressActiveRef.current = true;
      if (navigator.vibrate) navigator.vibrate(15);
      setIsHolding2x(true);
    }, 360);
  };

  const endLongPress = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (isHolding2x) {
      setIsHolding2x(false);
    }
  };

  // Touch vertical & horizontal swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (episodeDrawerOpen || commentsDrawerOpen || unlockModal) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, t: Date.now() };
    startLongPress();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = Math.abs(e.touches[0].clientX - touchStartRef.current.x);
    const dy = Math.abs(e.touches[0].clientY - touchStartRef.current.y);
    if (dx > 12 || dy > 12) {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    endLongPress();
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (absY > 65 && absY > absX * 1.3) {
      if (dy < 0 && nextEpisode) {
        triggerEpisodeJump(nextEpisode.episode_number, 'up');
      } else if (dy > 0 && prevEpisode) {
        triggerEpisodeJump(prevEpisode.episode_number, 'down');
      }
    } else if (absX > 75 && absX > absY * 1.3) {
      if (dx < 0) {
        setEpisodeDrawerOpen(true);
      } else if (prevEpisode) {
        triggerEpisodeJump(prevEpisode.episode_number, 'down');
      }
    }
  };

  // Mouse wheel vertical swipe
  const handleWheel = (e: React.WheelEvent) => {
    if (episodeDrawerOpen || commentsDrawerOpen || unlockModal || speedMenuOpen) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 580) return;
    if (Math.abs(e.deltaY) < 38) return;

    wheelLockRef.current = now;
    if (e.deltaY > 0 && nextEpisode) {
      triggerEpisodeJump(nextEpisode.episode_number, 'up');
    } else if (e.deltaY < 0 && prevEpisode) {
      triggerEpisodeJump(prevEpisode.episode_number, 'down');
    }
  };

  const handleVideoError = () => {
    if (!usingFallback && candidates.fallback) {
      setUsingFallback(true);
      onToast('Primary stream unavailable — switching to fallback', 'warning');
      return;
    }
    setStreamError(true);
    setIsPlaying(false);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    setCurrentTime(v.currentTime);
    const now = Date.now();
    if (now - progressThrottleRef.current > 2200) {
      progressThrottleRef.current = now;
      onSaveProgress(episode.episode_number, v.currentTime, v.duration || duration);
    }
  };

  const handleEnded = () => {
    onSaveProgress(episode.episode_number, duration, duration, true);
    if (settings.autoPlayNext && nextEpisode) {
      setAutoNextCountdown(4);
    } else {
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
    onSaveProgress(episode.episode_number, nextTime, duration);
  };

  const handleShare = async () => {
    const link = buildDeepLink(drama.id, episode.episode_number);
    const copied = await copyToClipboard(link);
    if (copied) {
      onToast(`Deep link copied · Ep ${episode.episode_number}`, 'cyan');
    } else {
      onToast(link, 'info');
    }
  };

  // Current active caption cue (cycles cleanly over video duration)
  const activeCaption = useMemo(() => {
    if (!settings.captionsEnabled || !episode.captions?.length) return null;
    const modTime = currentTime % 13;
    return episode.captions.find((c) => modTime >= c.start && modTime < c.end)?.text ?? null;
  }, [settings.captionsEnabled, episode.captions, currentTime]);

  const epComments = comments.filter(
    (c) => c.dramaId === drama.id && c.episodeNumber === episode.episode_number
  );

  const displayedLikes = episode.likes_count + (isLiked ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0F]"
      onWheel={handleWheel}
    >
      {/* Ambient blurred backdrop on widescreen desktop */}
      <img
        src={drama.poster_url}
        alt=""
        className="pointer-events-none fixed inset-0 hidden h-full w-full scale-110 object-cover opacity-25 blur-3xl sm:block"
      />
      <div className="pointer-events-none fixed inset-0 hidden bg-[#090A0F]/65 sm:block" />

      {/* Desktop quick navigation arrows */}
      <div className="fixed right-8 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
        <button
          disabled={!prevEpisode}
          onClick={() => prevEpisode && triggerEpisodeJump(prevEpisode.episode_number, 'down')}
          className="glass-panel flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] disabled:opacity-30"
          aria-label="Previous episode"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <button
          disabled={!nextEpisode}
          onClick={() => nextEpisode && triggerEpisodeJump(nextEpisode.episode_number, 'up')}
          className="glass-panel flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] disabled:opacity-30"
          aria-label="Next episode"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* 9:16 Vertical Stage */}
      <div
        ref={containerRef}
        className={`relative z-10 h-[100dvh] w-full touch-none overflow-hidden bg-[#090A0F] shadow-2xl shadow-black sm:aspect-[9/16] sm:h-[94dvh] sm:w-auto sm:rounded-3xl sm:border sm:border-white/10 transition-transform duration-200 ${
          swipeDir === 'up' ? '-translate-y-3' : swipeDir === 'down' ? 'translate-y-3' : ''
        }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Top bar inside player */}
        <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between bg-gradient-to-b from-[#090A0F]/90 via-[#090A0F]/45 to-transparent px-4 pb-6 pt-3 safe-pt">
          <button
            onClick={onBack}
            className="glass-pill flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-white transition hover:border-[#38BDF8]/50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Back</span>
          </button>

          <div className="flex items-center gap-2">
            {isHolding2x && (
              <span className="cyan-glow inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-3 py-1 text-[11px] font-extrabold text-[#090A0F]">
                <FastForward className="h-3 w-3 fill-current" /> 2× Speed
              </span>
            )}

            <button
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
              className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:border-[#38BDF8]/50"
              aria-label={settings.muted ? 'Unmute' : 'Mute'}
            >
              {settings.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setSpeedMenuOpen((o) => !o)}
                className="glass-pill flex h-9 items-center gap-1 rounded-full px-3 text-[11px] font-bold text-white transition hover:border-[#38BDF8]/50"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="font-mono-num">{settings.preferredSpeed}x</span>
              </button>

              {speedMenuOpen && (
                <div className="glass-panel absolute right-0 top-11 z-40 w-48 rounded-2xl p-3 shadow-2xl">
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Playback Speed
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          onUpdateSettings({ preferredSpeed: s });
                          setSpeedMenuOpen(false);
                        }}
                        className={`rounded-lg py-1 font-mono-num text-[11px] font-semibold transition ${
                          settings.preferredSpeed === s
                            ? 'bg-[#38BDF8] text-[#090A0F]'
                            : 'bg-white/[0.06] text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>

                  <p className="mb-1.5 mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quality
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {QUALITIES.map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          onUpdateSettings({ preferredQuality: q });
                          setSpeedMenuOpen(false);
                          onToast(`Stream quality set to ${q}`, 'info');
                        }}
                        className={`rounded-lg py-1 text-[11px] font-semibold transition ${
                          settings.preferredQuality === q
                            ? 'bg-[#38BDF8] text-[#090A0F]'
                            : 'bg-white/[0.06] text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => {
                      onUpdateSettings({ autoPlayNext: !settings.autoPlayNext });
                    }}
                    className="mt-3 flex w-full items-center justify-between rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-medium text-slate-200"
                  >
                    <span>Auto-Next</span>
                    <span
                      className={
                        settings.autoPlayNext ? 'text-[#38BDF8] font-bold' : 'text-slate-500'
                      }
                    >
                      {settings.autoPlayNext ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Core video / locked / error surface */}
        {!unlocked ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center pb-24 pl-4 pr-[72px] pt-16 text-center">
            <img
              src={drama.poster_url}
              alt={drama.title}
              className="absolute inset-0 h-full w-full scale-105 object-cover opacity-35 blur-md"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/75 to-[#090A0F]/60" />

            <div className="glass-panel relative z-10 w-full max-w-[270px] rounded-3xl p-5 shadow-2xl">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#38BDF8]/15 ring-1 ring-[#38BDF8]/40">
                <Lock className="h-6 w-6 text-[#38BDF8]" />
              </div>
              <span className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#38BDF8]">
                Episode {episode.episode_number} Locked
              </span>
              <h3 className="font-display mt-1 text-base font-bold text-white">{episode.title}</h3>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                Free preview covers Ep 1–{drama.free_episode_count}. Watch a quick ad or redeem a
                pass to keep binging.
              </p>

              <button
                onClick={() => setUnlockModal('ad')}
                className="cyan-glow mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#38BDF8] py-2.5 text-xs font-bold text-[#090A0F] transition hover:bg-[#7DD3FC]"
              >
                <PlaySquare className="h-4 w-4" />
                Watch Ad to Unlock
              </button>

              <button
                onClick={() => setUnlockModal('pack')}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] py-2 text-[11px] font-semibold text-white transition hover:border-amber-400/50 hover:text-amber-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Unlock Pack {freePasses > 0 ? `(${freePasses} free)` : ''}
              </button>
            </div>
          </div>
        ) : streamError ? (
          <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <img
              src={drama.poster_url}
              alt={drama.title}
              className="absolute inset-0 h-full w-full object-cover opacity-20 blur-md"
            />
            <div className="glass-panel relative z-10 w-full max-w-xs rounded-3xl p-6">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 ring-1 ring-amber-400/40">
                <AlertTriangle className="h-6 w-6 text-amber-400" />
              </div>
              <h3 className="font-display text-base font-bold text-white">Stream Unavailable</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                Could not reach Range-enabled endpoint{' '}
                <code className="font-mono text-[10px] text-[#38BDF8]">
                  {apiEndpointLabel || '/api/stream/:fileId'}
                </code>{' '}
                (HTTP 206). Check connectivity or retry.
              </p>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  onClick={() => {
                    setStreamError(false);
                    setRetryCount((r) => r + 1);
                  }}
                  className="cyan-glow inline-flex items-center justify-center gap-2 rounded-full bg-[#38BDF8] py-2.5 text-xs font-bold text-[#090A0F] hover:bg-[#7DD3FC]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry Stream
                </button>
                {settings.simulateStreamError && (
                  <button
                    onClick={() => onUpdateSettings({ simulateStreamError: false })}
                    className="rounded-full border border-white/15 bg-white/[0.06] py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Disable Simulated Outage
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              key={`${episode.id}-${retryCount}-${usingFallback}`}
              src={activeStreamUrl ?? undefined}
              poster={drama.poster_url}
              playsInline
              preload={settings.lowDataMode ? 'none' : 'metadata'}
              muted={settings.muted}
              onLoadedMetadata={handleLoadedMetadata}
              onTimeUpdate={handleTimeUpdate}
              onWaiting={() => setBuffering(true)}
              onPlaying={() => {
                setBuffering(false);
                setIsPlaying(true);
              }}
              onEnded={handleEnded}
              onError={handleVideoError}
              className="h-full w-full object-cover"
            />

            {/* Hidden preloader for next episode (disabled when Low-Data Mode is active) */}
            {nextEpisode && isEpisodeUnlocked(nextEpisode) && !settings.lowDataMode && (
              <link
                rel="prefetch"
                as="video"
                href={getStreamCandidates(nextEpisode).primary || undefined}
              />
            )}

            {/* Gesture capture surface */}
            <div
              className="absolute inset-0 z-10"
              onClick={handleVideoTap}
              onMouseDown={startLongPress}
              onMouseUp={endLongPress}
              onMouseLeave={endLongPress}
            />

            {/* Buffering spinner */}
            {buffering && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/20 border-t-[#38BDF8]" />
              </div>
            )}

            {/* Single tap play/pause transient icon */}
            {tapFlash && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md">
                  {tapFlash === 'play' ? (
                    <Play className="h-8 w-8 translate-x-[2px] fill-current" />
                  ) : (
                    <Pause className="h-8 w-8 fill-current" />
                  )}
                </div>
              </div>
            )}

            {/* Double tap floating hearts */}
            {hearts.map((h) => (
              <Heart
                key={h.id}
                className="animate-float-heart pointer-events-none absolute z-30 h-20 w-20 fill-[#38BDF8] text-[#38BDF8] drop-shadow-[0_0_24px_rgba(56,189,248,0.8)]"
                style={{ left: h.x, top: h.y }}
              />
            ))}

            {/* Synced captions overlay */}
            {activeCaption && (
              <div className="pointer-events-none absolute left-4 right-[72px] bottom-[212px] z-20 text-left">
                <span className="inline-block rounded-xl border border-white/10 bg-[#090A0F]/80 px-3 py-1.5 text-xs font-semibold leading-snug text-white shadow-lg backdrop-blur-md">
                  {activeCaption}
                </span>
              </div>
            )}

            {/* Auto-next countdown banner */}
            {autoNextCountdown !== null && nextEpisode && (
              <div className="glass-panel absolute left-4 right-4 bottom-[212px] z-30 flex items-center justify-between gap-3 rounded-2xl p-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
                    Up Next in {autoNextCountdown}s
                  </p>
                  <p className="truncate text-xs font-semibold text-white">
                    Ep {nextEpisode.episode_number}: {nextEpisode.title}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={() => setAutoNextCountdown(null)}
                    className="rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/20"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setAutoNextCountdown(null);
                      triggerEpisodeJump(nextEpisode.episode_number, 'up');
                    }}
                    className="rounded-full bg-[#38BDF8] px-3 py-1.5 text-[11px] font-bold text-[#090A0F]"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Right Action Rail */}
        <div className="absolute bottom-28 right-3 z-30 flex flex-col items-center gap-4">
          <button
            onClick={() => onToggleLike(episode.episode_number)}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Like episode"
          >
            <span
              className={`glass-pill flex h-11 w-11 items-center justify-center rounded-full ${
                isLiked ? 'border-rose-400/50 bg-rose-500/20 text-rose-400' : ''
              }`}
            >
              <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
            </span>
            <span className="font-mono-num text-[10px] font-bold drop-shadow">
              {formatCount(displayedLikes)}
            </span>
          </button>

          <button
            onClick={() => setEpisodeDrawerOpen(true)}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Episodes list"
          >
            <span className="glass-pill flex h-11 w-11 items-center justify-center rounded-full">
              <Layers className="h-5 w-5 text-[#38BDF8]" />
            </span>
            <span className="font-mono-num text-[10px] font-bold drop-shadow">
              {drama.episodes.length} Ep
            </span>
          </button>

          <button
            onClick={() => setCommentsDrawerOpen(true)}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Comments"
          >
            <span className="glass-pill flex h-11 w-11 items-center justify-center rounded-full">
              <MessageCircle className="h-5 w-5" />
            </span>
            <span className="font-mono-num text-[10px] font-bold drop-shadow">
              {epComments.length}
            </span>
          </button>

          <button
            onClick={onToggleMyList}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Bookmark to My List"
          >
            <span
              className={`glass-pill flex h-11 w-11 items-center justify-center rounded-full ${
                isInMyList ? 'border-[#38BDF8]/50 bg-[#38BDF8]/20 text-[#38BDF8]' : ''
              }`}
            >
              <Bookmark className={`h-5 w-5 ${isInMyList ? 'fill-current' : ''}`} />
            </span>
            <span className="text-[10px] font-bold drop-shadow">
              {isInMyList ? 'Saved' : 'List'}
            </span>
          </button>

          <button
            onClick={handleShare}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Share deep link"
          >
            <span className="glass-pill flex h-11 w-11 items-center justify-center rounded-full">
              <Share2 className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-bold drop-shadow">Share</span>
          </button>

          <button
            onClick={() => {
              onUpdateSettings({ captionsEnabled: !settings.captionsEnabled });
              onToast(settings.captionsEnabled ? 'Captions off' : 'Captions on (CC)', 'info');
            }}
            className="flex flex-col items-center gap-1 text-white transition active:scale-90"
            aria-label="Toggle captions"
          >
            <span
              className={`glass-pill flex h-10 w-10 items-center justify-center rounded-full ${
                settings.captionsEnabled ? 'border-[#38BDF8]/50 text-[#38BDF8]' : 'text-slate-400'
              }`}
            >
              <Captions className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-bold drop-shadow">CC</span>
          </button>
        </div>

        {/* Bottom metadata + scrubber overlay */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/80 to-transparent px-4 pb-4 pt-16 safe-pb">
          <div className="pointer-events-auto max-w-[78%]">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setEpisodeDrawerOpen(true)}
                className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/20 px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-[#38BDF8] ring-1 ring-[#38BDF8]/40"
              >
                EP {episode.episode_number} / {drama.episodes.length}
              </button>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-200">
                {drama.genre}
              </span>
              {usingFallback && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  Fallback
                </span>
              )}
            </div>

            <h2 className="font-display text-base font-bold leading-tight text-white drop-shadow">
              {drama.title}
            </h2>
            <p className="text-xs font-medium text-slate-300">{episode.title}</p>

            <button
              onClick={() => setSynopsisOpen((o) => !o)}
              className="mt-1 text-left text-[11px] leading-relaxed text-slate-400 transition hover:text-slate-200"
            >
              <span className={synopsisOpen ? '' : 'line-clamp-2'}>{drama.description}</span>
              <span className="ml-1 font-semibold text-[#38BDF8]">
                {synopsisOpen ? 'Less' : 'More'}
              </span>
            </button>
          </div>

          {/* Interactive Scrubber */}
          <div className="pointer-events-auto mt-3">
            <input
              type="range"
              min={0}
              max={Math.max(1, duration)}
              step={0.2}
              value={Math.min(currentTime, duration)}
              onChange={handleSeek}
              disabled={!unlocked || streamError}
              className="scrubber h-1.5 w-full cursor-pointer rounded-full bg-white/20"
              style={{
                background: `linear-gradient(to right, #38BDF8 ${
                  duration > 0 ? (currentTime / duration) * 100 : 0
                }%, rgba(255,255,255,0.2) ${
                  duration > 0 ? (currentTime / duration) * 100 : 0
                }%)`,
              }}
              aria-label="Seek episode timeline"
            />
            <div className="mt-1 flex items-center justify-between text-[10px] font-medium text-slate-400">
              <span className="font-mono-num">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>

              {unlocked && nextEpisode && (
                <span className="inline-flex items-center gap-1 text-[10px]">
                  {settings.lowDataMode ? (
                    <span className="text-slate-500">Preload off (Low-Data)</span>
                  ) : preloadReady ? (
                    <span className="text-emerald-400 flex items-center gap-0.5">
                      <Check className="h-3 w-3" /> Ep {nextEpisode.episode_number} preloaded
                    </span>
                  ) : (
                    <span className="text-[#38BDF8]">Preloading Ep {nextEpisode.episode_number}...</span>
                  )}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Episode Mini-Map Drawer */}
      <EpisodeDrawer
        open={episodeDrawerOpen}
        drama={drama}
        currentEpisodeNumber={episode.episode_number}
        progress={progress}
        isEpisodeUnlocked={isEpisodeUnlocked}
        onSelectEpisode={(n) => onEpisodeChange(n)}
        onClose={() => setEpisodeDrawerOpen(false)}
      />

      {/* Comments & Reactions Drawer */}
      <CommentsDrawer
        open={commentsDrawerOpen}
        dramaTitle={drama.title}
        episodeNumber={episode.episode_number}
        comments={epComments}
        supabaseConnected={supabaseConnected}
        onAddComment={(text) => onAddComment(episode.episode_number, text)}
        onToggleCommentLike={onToggleCommentLike}
        onClose={() => setCommentsDrawerOpen(false)}
      />

      {/* Rewarded Ad / Unlock Pack Modal */}
      <UnlockModal
        open={unlockModal !== null}
        mode={unlockModal ?? 'ad'}
        drama={drama}
        episode={episode}
        freePasses={freePasses}
        onCompleteAd={async () => {
          await onUnlockWithAd(episode.episode_number);
          setUnlockModal(null);
        }}
        onUsePass={() => {
          onUsePass(episode.episode_number);
          setUnlockModal(null);
        }}
        onUnlockPack={() => {
          onUnlockPack();
          setUnlockModal(null);
        }}
        onClose={() => setUnlockModal(null)}
      />
    </div>
  );
}
