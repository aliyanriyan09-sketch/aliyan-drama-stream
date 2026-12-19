import { Bookmark, Clock, Play, Trash2 } from 'lucide-react';
import type { Drama, EpisodeUnlock, WatchProgress } from '../types/drama';
import { formatResumeLabel } from '../lib/format';
import { resolvePosterUrl } from '../lib/stream';
import { DramaCard } from './DramaCard';

interface MyListViewProps {
  dramas: Drama[];
  myList: string[];
  progressMap: Record<string, WatchProgress>;
  unlocks: EpisodeUnlock[];
  lowDataMode: boolean;
  onWatch: (dramaId: string, episodeNumber: number) => void;
  onRemoveFromList: (dramaId: string) => void;
  onClearProgress: (dramaId: string) => void;
}

export function MyListView({
  dramas,
  myList,
  progressMap,
  unlocks,
  lowDataMode,
  onWatch,
  onRemoveFromList,
  onClearProgress,
}: MyListViewProps) {
  const savedDramas = myList
    .map((id) => dramas.find((d) => d.id === id))
    .filter((d): d is Drama => Boolean(d));

  const queueItems = Object.values(progressMap)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((progress) => {
      const drama = dramas.find((d) => d.id === progress.dramaId);
      return drama ? { drama, progress } : null;
    })
    .filter((item): item is { drama: Drama; progress: WatchProgress } => Boolean(item));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 pb-8 pt-4">
      {/* Up Next / Continue Watching Queue */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              <Clock className="h-3.5 w-3.5" />
              Smart Resume
            </div>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-white">
              Up Next Queue
            </h2>
          </div>
          <span className="font-mono-num text-xs text-slate-400">
            {queueItems.length} active
          </span>
        </div>

        {queueItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#141720]/50 p-6 text-center text-xs text-slate-400">
            Start watching any series to build your smart resume queue.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {queueItems.map(({ drama, progress }) => {
              const pct =
                progress.duration > 0
                  ? Math.min(100, Math.max(4, Math.round((progress.currentTime / progress.duration) * 100)))
                  : 0;
              return (
                <div
                  key={drama.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#141720] p-2.5 transition hover:border-[#38BDF8]/35"
                >
                  <button
                    onClick={() => onWatch(drama.id, progress.episodeNumber)}
                    className="relative aspect-[9/16] w-14 shrink-0 overflow-hidden rounded-xl bg-[#090A0F]"
                  >
                    <img
                      src={resolvePosterUrl(drama.poster_url, lowDataMode)}
                      alt={drama.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Play className="h-4 w-4 fill-white text-white" />
                    </span>
                  </button>

                  <div className="min-w-0 flex-1">
                    <h3 className="font-display truncate text-sm font-bold text-white">
                      {drama.title}
                    </h3>
                    <p className="font-mono-num mt-0.5 text-[11px] font-semibold text-[#38BDF8]">
                      {formatResumeLabel(progress.episodeNumber, progress.currentTime)}
                    </p>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-[#38BDF8]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {progress.watchedEpisodes.length} of {drama.episodes.length} episodes watched
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <button
                      onClick={() => onWatch(drama.id, progress.episodeNumber)}
                      className="rounded-full bg-[#38BDF8] px-3 py-1.5 text-[11px] font-bold text-[#090A0F] hover:bg-[#7DD3FC]"
                    >
                      Resume
                    </button>
                    <button
                      onClick={() => onClearProgress(drama.id)}
                      className="text-slate-500 transition hover:text-rose-400"
                      aria-label={`Remove ${drama.title} from resume queue`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved List */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              <Bookmark className="h-3.5 w-3.5" />
              Saved Dramas
            </div>
            <h2 className="font-display mt-0.5 text-xl font-extrabold text-white">My List</h2>
          </div>
          <span className="font-mono-num text-xs text-slate-400">{savedDramas.length} titles</span>
        </div>

        {savedDramas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#141720]/50 p-8 text-center text-xs text-slate-400">
            Your list is empty. Tap <span className="font-semibold text-white">+ My List</span> on
            any drama to bookmark it here.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {savedDramas.map((drama) => (
              <div key={drama.id} className="relative">
                <DramaCard
                  drama={drama}
                  progress={progressMap[drama.id]}
                  lowDataMode={lowDataMode}
                  unlockedCount={unlocks.filter((u) => u.dramaId === drama.id).length}
                  onSelect={onWatch}
                  compact
                />
                <button
                  onClick={() => onRemoveFromList(drama.id)}
                  className="absolute right-2 top-9 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-slate-300 ring-1 ring-white/15 backdrop-blur-md transition hover:text-rose-400"
                  aria-label={`Remove ${drama.title}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
