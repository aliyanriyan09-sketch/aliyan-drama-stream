import { useState, useRef, useEffect } from 'react';
import { Flame, Play, Search, Ticket, WifiOff, X, Zap } from 'lucide-react';
import type { Category, Drama, StreakState, WatchProgress } from '../types/drama';
import { formatResumeLabel } from '../lib/format';

export const CATEGORIES: Category[] = [
  'All',
  'Romance',
  'Revenge',
  'CEO',
  'Fantasy',
  'Thriller',
  'Dubbed',
];

interface TopBarProps {
  activeCategory: Category;
  onCategoryChange: (cat: Category) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  continueWatching?: {
    drama: Drama;
    progress: WatchProgress;
  } | null;
  onResume: (dramaId: string, episodeNumber: number) => void;
  streak: StreakState;
  lowDataMode: boolean;
  isOffline: boolean;
  onOpenProfile: () => void;
  showCategories?: boolean;
}

export function TopBar({
  activeCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  continueWatching,
  onResume,
  streak,
  lowDataMode,
  isOffline,
  onOpenProfile,
  showCategories = true,
}: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  const progressPct =
    continueWatching && continueWatching.progress.duration > 0
      ? Math.min(
          100,
          Math.max(
            4,
            Math.round(
              (continueWatching.progress.currentTime / continueWatching.progress.duration) * 100
            )
          )
        )
      : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#090A0F]/85 backdrop-blur-xl safe-pt">
      <div className="mx-auto max-w-7xl px-4 pb-3 pt-2">
        {/* Top row: brand + search + streak pill */}
        <div className="flex items-center justify-between gap-2.5">
          {!searchOpen ? (
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#38BDF8]/25 to-[#0EA5E9]/10 ring-1 ring-[#38BDF8]/40">
                <Play className="h-4 w-4 translate-x-[1px] fill-[#38BDF8] text-[#38BDF8]" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display truncate text-sm font-bold tracking-tight text-white sm:text-base">
                  Aliyan <span className="text-[#38BDF8]">Drama</span>
                </h1>
                <p className="hidden text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400 sm:block">
                  Stream · Vertical Shorts
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 items-center gap-2 rounded-full border border-[#38BDF8]/40 bg-[#141720] px-3.5 py-2">
              <Search className="h-4 w-4 shrink-0 text-[#38BDF8]" />
              <input
                ref={inputRef}
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search dramas, tropes, genres..."
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => onSearchChange('')}
                  className="text-slate-400 transition hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            {isOffline && (
              <span className="hidden items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30 sm:inline-flex">
                <WifiOff className="h-3 w-3" />
                Offline
              </span>
            )}
            {lowDataMode && (
              <span className="hidden items-center gap-1 rounded-full bg-[#38BDF8]/10 px-2.5 py-1 text-[11px] font-semibold text-[#38BDF8] ring-1 ring-[#38BDF8]/30 md:inline-flex">
                <Zap className="h-3 w-3" />
                Low-Data
              </span>
            )}

            {/* Streak & passes compact widget */}
            <button
              onClick={onOpenProfile}
              className="glass-pill flex items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#38BDF8]/40 hover:text-white"
              title="Daily watch streak & free unlock passes"
            >
              <span className="flex items-center gap-1 text-amber-300">
                <Flame className="h-3.5 w-3.5 fill-amber-400/80" />
                <span className="font-mono-num">{streak.currentStreak}d</span>
              </span>
              <span className="h-3 w-px bg-white/15" />
              <span className="flex items-center gap-1 text-[#38BDF8]">
                <Ticket className="h-3.5 w-3.5" />
                <span className="font-mono-num">{streak.freeUnlockPasses}</span>
              </span>
            </button>

            <button
              onClick={() => {
                if (searchOpen) {
                  setSearchOpen(false);
                } else {
                  setSearchOpen(true);
                }
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#141720] text-slate-300 transition hover:border-[#38BDF8]/40 hover:text-white"
              aria-label={searchOpen ? 'Close search' : 'Search dramas'}
            >
              {searchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Continue Watching pill + category chips */}
        {showCategories && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {continueWatching && (
              <button
                onClick={() =>
                  onResume(continueWatching.drama.id, continueWatching.progress.episodeNumber)
                }
                className="group relative flex shrink-0 items-center gap-2 overflow-hidden rounded-full border border-[#38BDF8]/40 bg-gradient-to-r from-[#38BDF8]/15 to-[#141720] pl-2 pr-3.5 py-1.5 text-left transition hover:border-[#38BDF8]/70"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#38BDF8] text-[#090A0F]">
                  <Play className="h-2.5 w-2.5 translate-x-[0.5px] fill-current" />
                </span>
                <span className="flex flex-col leading-none">
                  <span className="max-w-[110px] truncate text-[11px] font-semibold text-white">
                    {continueWatching.drama.title}
                  </span>
                  <span className="font-mono-num mt-0.5 text-[10px] text-[#38BDF8]">
                    {formatResumeLabel(
                      continueWatching.progress.episodeNumber,
                      continueWatching.progress.currentTime
                    )}
                  </span>
                </span>
                <span
                  className="absolute bottom-0 left-0 h-[2px] bg-[#38BDF8] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </button>
            )}

            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => onCategoryChange(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#38BDF8] text-[#090A0F] shadow-md shadow-[#38BDF8]/25'
                      : 'border border-white/[0.08] bg-[#141720]/80 text-slate-300 hover:border-white/20 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
