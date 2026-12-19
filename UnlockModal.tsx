import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, PlaySquare, Sparkles, Ticket, X } from 'lucide-react';
import type { Drama, Episode } from '../types/drama';

interface UnlockModalProps {
  open: boolean;
  mode: 'ad' | 'pack';
  drama: Drama;
  episode: Episode;
  freePasses: number;
  onCompleteAd: () => void;
  onUsePass: () => void;
  onUnlockPack: () => void;
  onClose: () => void;
}

export function UnlockModal({
  open,
  mode,
  drama,
  episode,
  freePasses,
  onCompleteAd,
  onUsePass,
  onUnlockPack,
  onClose,
}: UnlockModalProps) {
  const [countdown, setCountdown] = useState(5);
  const [adFinished, setAdFinished] = useState(false);

  useEffect(() => {
    if (!open || mode !== 'ad') return;
    setCountdown(5);
    setAdFinished(false);
    const id = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setAdFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, mode, episode.id]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#0E1017] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8]/15 px-3 py-1 text-[11px] font-bold text-[#38BDF8] ring-1 ring-[#38BDF8]/35">
            {mode === 'ad' ? (
              <>
                <PlaySquare className="h-3.5 w-3.5" /> Rewarded Ad
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" /> Unlock Options
              </>
            )}
          </span>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-slate-400 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === 'ad' ? (
          <div className="text-center">
            <div className="relative mx-auto mb-4 flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#141720] via-[#0B1420] to-[#090A0F]">
              {!adFinished ? (
                <>
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#38BDF8]/40 bg-[#38BDF8]/15 font-mono-num text-lg font-extrabold text-[#38BDF8]">
                    {countdown}
                  </div>
                  <p className="text-xs font-semibold text-white">Sponsor preview playing...</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Calls <code className="text-[#38BDF8]">window.onUnlockWithAd()</code>
                  </p>
                </>
              ) : (
                <>
                  <CheckCircle2 className="mb-2 h-11 w-11 text-emerald-400" />
                  <p className="text-sm font-bold text-white">Reward Ready!</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Ep {episode.episode_number} is ready to stream.
                  </p>
                </>
              )}
              <div
                className="absolute bottom-0 left-0 h-1 bg-[#38BDF8] transition-all duration-1000"
                style={{ width: `${((5 - countdown) / 5) * 100}%` }}
              />
            </div>

            <h4 className="font-display text-base font-bold text-white">
              {drama.title} · Ep {episode.episode_number}
            </h4>
            <p className="mt-1 text-xs text-slate-400">
              Unlock persists in localStorage and syncs via Supabase hook.
            </p>

            <button
              disabled={!adFinished}
              onClick={onCompleteAd}
              className="cyan-glow mt-4 w-full rounded-full bg-[#38BDF8] py-2.5 text-sm font-bold text-[#090A0F] transition hover:bg-[#7DD3FC] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 disabled:shadow-none"
            >
              {adFinished ? `Watch Ep ${episode.episode_number} Now` : `Unlocking in ${countdown}s...`}
            </button>
          </div>
        ) : (
          <div>
            <h4 className="font-display text-lg font-bold text-white">Unlock {drama.title}</h4>
            <p className="mt-1 text-xs text-slate-400">
              Choose a quick pass for Ep {episode.episode_number} or unlock the full season preview pack.
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                onClick={onUsePass}
                disabled={freePasses <= 0}
                className="flex w-full items-center justify-between rounded-2xl border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 py-3 text-left transition hover:bg-[#38BDF8]/20 disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#38BDF8]/20 text-[#38BDF8]">
                    <Ticket className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Redeem 1 Free Unlock Pass</p>
                    <p className="text-[11px] text-slate-400">
                      You have <span className="font-mono-num text-[#38BDF8]">{freePasses}</span>{' '}
                      pass{freePasses === 1 ? '' : 'es'} available
                    </p>
                  </div>
                </div>
                <Lock className="h-4 w-4 text-[#38BDF8]" />
              </button>

              <button
                onClick={onUnlockPack}
                className="flex w-full items-center justify-between rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 to-[#141720] px-4 py-3 text-left transition hover:border-amber-400/60"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-white">Full Season Pack (Demo)</p>
                    <p className="text-[11px] text-slate-400">
                      Unlocks all {drama.episodes.length} episodes in this series
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-[#090A0F]">
                  $2.99
                </span>
              </button>
            </div>

            <p className="mt-4 text-center text-[10px] text-slate-500">
              Frontend billing demo — real verification & receipts run on your backend.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
