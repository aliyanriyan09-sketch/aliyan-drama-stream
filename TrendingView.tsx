import { useState } from 'react';
import { Flame, Play, Star, TrendingUp } from 'lucide-react';
import type { Category, Drama, WatchProgress } from '../types/drama';
import { formatResumeLabel } from '../lib/format';
import { resolvePosterUrl } from '../lib/stream';

interface TrendingViewProps {
  dramas: Drama[];
  progressMap: Record<string, WatchProgress>;
  lowDataMode: boolean;
  onWatch: (dramaId: string, episodeNumber: number) => void;
}

const FILTERS: Category[] = ['All', 'CEO', 'Revenge', 'Romance', 'Fantasy', 'Thriller'];

export function TrendingView({
  dramas,
  progressMap,
  lowDataMode,
  onWatch,
}: TrendingViewProps) {
  const [filter, setFilter] = useState<Category>('All');

  const ranked = [...dramas]
    .filter((d) => (filter === 'All' ? true : d.genre === filter))
    .sort((a, b) => b.rating - a.rating);

  return (
    <main className="mx-auto max-w-4xl px-4 pb-8 pt-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            <TrendingUp className="h-3.5 w-3.5" />
            Live Charts
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-extrabold text-white">Trending Now</h2>
        </div>
        <span className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-amber-300">
          <Flame className="h-3.5 w-3.5 fill-amber-400" />
          Top {ranked.length}
        </span>
      </div>

      {/* Quick genre pills */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === cat
                ? 'bg-[#38BDF8] text-[#090A0F]'
                : 'border border-white/[0.08] bg-[#141720] text-slate-300 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {ranked.map((drama, idx) => {
          const progress = progressMap[drama.id];
          const resumeEp = progress?.episodeNumber ?? 1;
          return (
            <div
              key={drama.id}
              onClick={() => onWatch(drama.id, resumeEp)}
              className="group flex cursor-pointer items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-[#141720] p-2.5 transition hover:border-[#38BDF8]/40 hover:bg-[#191d29]"
            >
              <div className="font-display flex w-8 shrink-0 flex-col items-center justify-center">
                <span
                  className={`text-xl font-extrabold leading-none ${
                    idx === 0
                      ? 'text-[#38BDF8]'
                      : idx === 1
                      ? 'text-slate-100'
                      : idx === 2
                      ? 'text-amber-300'
                      : 'text-slate-500'
                  }`}
                >
                  {idx + 1}
                </span>
              </div>

              <div className="relative aspect-[9/16] w-16 shrink-0 overflow-hidden rounded-xl bg-[#090A0F]">
                <img
                  src={resolvePosterUrl(drama.poster_url, lowDataMode)}
                  alt={drama.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    {drama.genre}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-300">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <span className="font-mono-num">{drama.rating.toFixed(1)}</span>
                  </span>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {drama.episodes.length} Ep
                  </span>
                </div>

                <h3 className="font-display mt-1 truncate text-sm font-bold text-white group-hover:text-[#38BDF8]">
                  {drama.title}
                </h3>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
                  {drama.description}
                </p>

                <div className="mt-1.5 flex items-center gap-3 text-[10px] font-medium">
                  <span className="font-mono-num text-slate-400">{drama.views} views</span>
                  {progress && progress.currentTime > 1 && (
                    <span className="font-mono-num text-[#38BDF8]">
                      Resume {formatResumeLabel(progress.episodeNumber, progress.currentTime)}
                    </span>
                  )}
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onWatch(drama.id, resumeEp);
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/40 transition group-hover:bg-[#38BDF8] group-hover:text-[#090A0F]"
                aria-label={`Watch ${drama.title}`}
              >
                <Play className="h-4 w-4 translate-x-[1px] fill-current" />
              </button>
            </div>
          );
        })}
      </div>
    </main>
  );
}
