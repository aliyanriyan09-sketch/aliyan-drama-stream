import { Lock, Play, Sparkles, Star } from 'lucide-react';
import type { Drama, WatchProgress } from '../types/drama';
import { formatResumeLabel } from '../lib/format';
import { resolvePosterUrl } from '../lib/stream';

interface DramaCardProps {
  drama: Drama;
  progress?: WatchProgress;
  lowDataMode: boolean;
  unlockedCount?: number;
  rank?: number;
  onSelect: (dramaId: string, episodeNumber: number) => void;
  compact?: boolean;
}

export function DramaCard({
  drama,
  progress,
  lowDataMode,
  unlockedCount = 0,
  rank,
  onSelect,
  compact = false,
}: DramaCardProps) {
  const lockedEps = drama.episodes.filter(
    (e) => e.is_locked && e.episode_number > drama.free_episode_count
  ).length;
  const remainingLocked = Math.max(0, lockedEps - unlockedCount);
  const resumeEp = progress?.episodeNumber ?? 1;
  const epPct =
    progress && progress.duration > 0
      ? Math.min(100, Math.max(5, Math.round((progress.currentTime / progress.duration) * 100)))
      : 0;

  return (
    <button
      onClick={() => onSelect(drama.id, resumeEp)}
      className={`group flex shrink-0 flex-col text-left focus:outline-none ${
        compact ? 'w-[138px] sm:w-[158px]' : 'w-[152px] sm:w-[178px] lg:w-[192px]'
      }`}
    >
      <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141720] shadow-lg shadow-black/40 transition-all duration-300 group-hover:-translate-y-1 group-hover:border-[#38BDF8]/45 group-hover:shadow-[#38BDF8]/10">
        <img
          src={resolvePosterUrl(drama.poster_url, lowDataMode)}
          alt={drama.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Subtle gradient bottom overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/20 to-transparent" />

        {/* Top badges */}
        <div className="absolute inset-x-2 top-2 flex items-start justify-between gap-1">
          {rank !== undefined ? (
            <span className="font-display flex h-6 min-w-6 items-center justify-center rounded-lg bg-[#38BDF8] px-1.5 text-xs font-extrabold text-[#090A0F] shadow-md">
              #{rank}
            </span>
          ) : drama.is_dubbed ? (
            <span className="rounded-md bg-[#090A0F]/75 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-200 ring-1 ring-white/15 backdrop-blur-md">
              Dub
            </span>
          ) : (
            <span />
          )}

          {remainingLocked > 0 ? (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-[#090A0F]/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#38BDF8] ring-1 ring-[#38BDF8]/35 backdrop-blur-md">
              <Lock className="h-2.5 w-2.5" />
              VIP/Ad
            </span>
          ) : (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-300 ring-1 ring-emerald-400/30 backdrop-blur-md">
              <Sparkles className="h-2.5 w-2.5" />
              Free
            </span>
          )}
        </div>

        {/* Hover play pill */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#38BDF8]/90 text-[#090A0F] shadow-lg shadow-[#38BDF8]/30">
            <Play className="h-5 w-5 translate-x-[1px] fill-current" />
          </span>
        </div>

        {/* Bottom card meta inside poster */}
        <div className="absolute inset-x-2.5 bottom-2.5">
          {progress && progress.currentTime > 1 && (
            <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-[#090A0F]/80 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8] ring-1 ring-[#38BDF8]/35 backdrop-blur-md">
              <Play className="h-2.5 w-2.5 fill-current" />
              <span className="font-mono-num">
                {formatResumeLabel(progress.episodeNumber, progress.currentTime)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[10px] font-medium text-slate-200">
            <span className="inline-flex items-center gap-0.5 text-amber-300">
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
              <span className="font-mono-num">{drama.rating.toFixed(1)}</span>
            </span>
            <span className="font-mono-num text-slate-300">{drama.episodes.length} Ep</span>
          </div>
        </div>

        {/* Progress bar at bottom edge */}
        {epPct > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/15">
            <div
              className="h-full bg-[#38BDF8] shadow-[0_0_8px_#38BDF8]"
              style={{ width: `${epPct}%` }}
            />
          </div>
        )}
      </div>

      <h3 className="mt-2 line-clamp-1 text-xs font-bold text-white transition group-hover:text-[#38BDF8] sm:text-[13px]">
        {drama.title}
      </h3>
      <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
        {drama.genre} · {drama.views} views
      </p>
    </button>
  );
}
