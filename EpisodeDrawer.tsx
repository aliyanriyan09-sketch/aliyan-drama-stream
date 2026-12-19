import { useState } from 'react';
import { Check, Lock, Play, X } from 'lucide-react';
import type { Drama, Episode, WatchProgress } from '../types/drama';
import { formatTime } from '../lib/format';

interface EpisodeDrawerProps {
  open: boolean;
  drama: Drama;
  currentEpisodeNumber: number;
  progress?: WatchProgress;
  isEpisodeUnlocked: (ep: Episode) => boolean;
  onSelectEpisode: (episodeNumber: number) => void;
  onClose: () => void;
}

type EpFilter = 'all' | 'unlocked' | 'locked' | 'watched';

export function EpisodeDrawer({
  open,
  drama,
  currentEpisodeNumber,
  progress,
  isEpisodeUnlocked,
  onSelectEpisode,
  onClose,
}: EpisodeDrawerProps) {
  const [filter, setFilter] = useState<EpFilter>('all');

  if (!open) return null;

  const watchedSet = new Set(progress?.watchedEpisodes ?? []);

  const filtered = drama.episodes.filter((ep) => {
    const unlocked = isEpisodeUnlocked(ep);
    const watched = watchedSet.has(ep.episode_number);
    if (filter === 'unlocked') return unlocked;
    if (filter === 'locked') return !unlocked;
    if (filter === 'watched') return watched;
    return true;
  });

  const filters: Array<{ key: EpFilter; label: string }> = [
    { key: 'all', label: `All (${drama.episodes.length})` },
    {
      key: 'unlocked',
      label: `Unlocked (${drama.episodes.filter((e) => isEpisodeUnlocked(e)).length})`,
    },
    {
      key: 'locked',
      label: `Locked (${drama.episodes.filter((e) => !isEpisodeUnlocked(e)).length})`,
    },
    { key: 'watched', label: `Watched (${watchedSet.size})` },
  ];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-slide-up flex max-h-[80vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#0E1017] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 pb-3 pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              Episode Mini-Map
            </p>
            <h3 className="font-display truncate text-base font-bold text-white">{drama.title}</h3>
            <p className="text-xs text-slate-400">
              Ep 1–{drama.free_episode_count} free · {drama.episodes.length} total episodes
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Close episodes"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filters */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.06] px-5 py-2.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                filter === f.key
                  ? 'bg-[#38BDF8] text-[#090A0F]'
                  : 'bg-[#141720] text-slate-300 ring-1 ring-white/[0.08] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Episode grid */}
        <div className="grid grid-cols-4 gap-2 overflow-y-auto p-5 sm:grid-cols-5">
          {filtered.map((ep) => {
            const active = ep.episode_number === currentEpisodeNumber;
            const unlocked = isEpisodeUnlocked(ep);
            const watched = watchedSet.has(ep.episode_number);
            const isResumeTarget = progress?.episodeNumber === ep.episode_number && progress.currentTime > 1;

            return (
              <button
                key={ep.id}
                onClick={() => {
                  onSelectEpisode(ep.episode_number);
                  onClose();
                }}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border p-1.5 transition active:scale-95 ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8]/20 text-white shadow-lg shadow-[#38BDF8]/20'
                    : unlocked
                    ? 'border-white/[0.08] bg-[#141720] text-slate-200 hover:border-[#38BDF8]/40'
                    : 'border-white/[0.06] bg-[#11131B] text-slate-500 hover:border-amber-400/40'
                }`}
              >
                <span className="font-mono-num text-sm font-bold">{ep.episode_number}</span>
                <span className="font-mono-num mt-0.5 text-[9px] opacity-75">
                  {formatTime(ep.duration)}
                </span>

                {/* Corner status indicator */}
                {active ? (
                  <Play className="absolute right-1.5 top-1.5 h-2.5 w-2.5 fill-[#38BDF8] text-[#38BDF8]" />
                ) : !unlocked ? (
                  <Lock className="absolute right-1.5 top-1.5 h-2.5 w-2.5 text-amber-400" />
                ) : watched ? (
                  <Check className="absolute right-1.5 top-1.5 h-3 w-3 text-emerald-400" />
                ) : null}

                {isResumeTarget && !active && (
                  <span className="absolute bottom-1 h-1 w-4 rounded-full bg-[#38BDF8]" />
                )}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="px-5 py-10 text-center text-xs text-slate-400">
            No episodes match this filter yet.
          </div>
        )}

        {/* Current episode synopsis footer */}
        <div className="border-t border-white/[0.08] bg-[#141720]/70 px-5 py-3 text-xs text-slate-300">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">
              Legend
            </span>
            <div className="flex items-center gap-3 text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Check className="h-3 w-3 text-emerald-400" /> Watched
              </span>
              <span className="flex items-center gap-1">
                <Lock className="h-3 w-3 text-amber-400" /> Locked
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" /> Playing
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
