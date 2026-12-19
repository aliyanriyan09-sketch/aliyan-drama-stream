import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Drama, EpisodeUnlock, WatchProgress } from '../types/drama';
import { DramaCard } from './DramaCard';

interface DramaShelfProps {
  title: string;
  subtitle?: string;
  dramas: Drama[];
  progressMap: Record<string, WatchProgress>;
  unlocks: EpisodeUnlock[];
  lowDataMode: boolean;
  onSelect: (dramaId: string, episodeNumber: number) => void;
  ranked?: boolean;
}

export function DramaShelf({
  title,
  subtitle,
  dramas,
  progressMap,
  unlocks,
  lowDataMode,
  onSelect,
  ranked = false,
}: DramaShelfProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (dramas.length === 0) return null;

  const scrollBy = (dir: number) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 360, behavior: 'smooth' });
  };

  return (
    <section className="mx-auto max-w-7xl px-4">
      <div className="mb-3 flex items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
            {title}
          </h2>
          {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
        </div>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            onClick={() => scrollBy(-1)}
            aria-label={`Scroll ${title} left`}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#141720] text-slate-300 transition hover:border-[#38BDF8]/40 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scrollBy(1)}
            aria-label={`Scroll ${title} right`}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#141720] text-slate-300 transition hover:border-[#38BDF8]/40 hover:text-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2"
      >
        {dramas.map((drama, idx) => {
          const unlockedCount = unlocks.filter((u) => u.dramaId === drama.id).length;
          return (
            <div key={drama.id} className="snap-start">
              <DramaCard
                drama={drama}
                progress={progressMap[drama.id]}
                lowDataMode={lowDataMode}
                unlockedCount={unlockedCount}
                rank={ranked ? idx + 1 : undefined}
                onSelect={onSelect}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
