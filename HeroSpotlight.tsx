import { useEffect, useState } from 'react';
import { Bookmark, Check, ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import type { Drama } from '../types/drama';
import { resolvePosterUrl } from '../lib/stream';

interface HeroSpotlightProps {
  dramas: Drama[];
  myList: string[];
  lowDataMode: boolean;
  onWatch: (dramaId: string, episodeNumber: number) => void;
  onToggleMyList: (dramaId: string) => void;
}

export function HeroSpotlight({
  dramas,
  myList,
  lowDataMode,
  onWatch,
  onToggleMyList,
}: HeroSpotlightProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = dramas.length > 0 ? index % dramas.length : 0;
  const current = dramas[safeIndex];

  useEffect(() => {
    if (paused || dramas.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % dramas.length);
    }, 6200);
    return () => window.clearInterval(timer);
  }, [paused, dramas.length]);

  if (!current) return null;

  const isSaved = myList.includes(current.id);
  const mobileImg = resolvePosterUrl(current.poster_url, lowDataMode);
  const desktopImg = resolvePosterUrl(current.banner_url || current.poster_url, lowDataMode);

  const prev = () => setIndex((i) => (i - 1 + dramas.length) % dramas.length);
  const next = () => setIndex((i) => (i + 1) % dramas.length);

  return (
    <section
      className="relative mx-auto max-w-7xl px-4 pt-4"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#141720] shadow-2xl shadow-black/60">
        {/* Adaptive 9:16-feel on mobile, 16:9 widescreen on desktop */}
        <div className="relative aspect-[3/4] max-h-[520px] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
          <img
            src={mobileImg}
            alt={current.title}
            className="h-full w-full object-cover object-top transition-opacity duration-500 sm:hidden"
          />
          <img
            src={desktopImg}
            alt={current.title}
            className="hidden h-full w-full object-cover object-center transition-opacity duration-500 sm:block"
          />

          {/* Cinematic vignette gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/45 to-transparent" />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-[#090A0F]/95 via-[#090A0F]/55 to-transparent sm:block" />

          {/* Spotlight content */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end p-5 sm:inset-y-0 sm:max-w-xl sm:justify-center sm:py-8 sm:pl-16 sm:pr-10 lg:pl-16 lg:pr-12">
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8] ring-1 ring-[#38BDF8]/40">
                Spotlight
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                {current.genre}
              </span>
              {current.is_dubbed && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-md">
                  Dubbed
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="font-mono-num">{current.rating.toFixed(1)}</span>
              </span>
            </div>

            <h2 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              {current.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-300 sm:line-clamp-3 sm:text-sm">
              {current.description}
            </p>

            <div className="mt-3 flex items-center gap-3 text-[11px] font-medium text-slate-400">
              <span className="font-mono-num text-slate-200">
                {current.episodes.length} Episodes
              </span>
              <span className="h-1 w-1 rounded-full bg-slate-600" />
              <span>Ep 1–{current.free_episode_count} Free</span>
              <span className="h-1 w-1 rounded-full bg-slate-600" />
              <span className="font-mono-num">{current.views} views</span>
            </div>

            <div className="mt-4 flex items-center gap-2.5">
              <button
                onClick={() => onWatch(current.id, 1)}
                className="cyan-glow inline-flex items-center justify-center gap-2 rounded-full bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#090A0F] transition hover:bg-[#7DD3FC] active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" />
                Watch Ep 1
              </button>

              <button
                onClick={() => onToggleMyList(current.id)}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                  isSaved
                    ? 'border border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]'
                    : 'glass-pill text-white hover:bg-white/10'
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="h-4 w-4" />
                    In My List
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    + My List
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Desktop prev/next arrows */}
          {dramas.length > 1 && (
            <>
              <button
                onClick={prev}
                aria-label="Previous spotlight"
                className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#090A0F]/60 text-white backdrop-blur-md transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] sm:flex"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={next}
                aria-label="Next spotlight"
                className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-[#090A0F]/60 text-white backdrop-blur-md transition hover:border-[#38BDF8]/50 hover:text-[#38BDF8] sm:flex"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Carousel dots */}
          {dramas.length > 1 && (
            <div className="absolute bottom-3.5 right-4 flex items-center gap-1.5 sm:bottom-5 sm:right-6">
              {dramas.map((d, i) => (
                <button
                  key={d.id}
                  onClick={() => setIndex(i)}
                  aria-label={`Spotlight ${i + 1}: ${d.title}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeIndex ? 'w-6 bg-[#38BDF8]' : 'w-1.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
