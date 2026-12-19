import { useState } from 'react';
import { Heart, Send, Sparkles, X } from 'lucide-react';
import type { DramaComment } from '../types/drama';

interface CommentsDrawerProps {
  open: boolean;
  dramaTitle: string;
  episodeNumber: number;
  comments: DramaComment[];
  supabaseConnected: boolean;
  onAddComment: (text: string) => void;
  onToggleCommentLike: (commentId: string) => void;
  onClose: () => void;
}

const REACTIONS = ['🔥', '😭', '😍', '⚡', '👏', '💔'];

export function CommentsDrawer({
  open,
  dramaTitle,
  episodeNumber,
  comments,
  supabaseConnected,
  onAddComment,
  onToggleCommentLike,
  onClose,
}: CommentsDrawerProps) {
  const [text, setText] = useState('');
  const [bursts, setBursts] = useState<Array<{ id: number; emoji: string; left: number }>>([]);

  if (!open) return null;

  const triggerReaction = (emoji: string) => {
    const id = Date.now() + Math.random();
    const left = 18 + Math.random() * 64;
    setBursts((prev) => [...prev, { id, emoji, left }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1450);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onAddComment(trimmed);
    setText('');
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="animate-slide-up relative flex h-[74vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#0E1017] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating reaction emojis */}
        <div className="pointer-events-none absolute inset-x-0 bottom-20 top-12 overflow-hidden">
          {bursts.map((b) => (
            <span
              key={b.id}
              className="animate-float-reaction absolute bottom-0 text-3xl drop-shadow-lg"
              style={{ left: `${b.left}%` }}
            >
              {b.emoji}
            </span>
          ))}
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 pb-3 pt-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-sm font-bold text-white">
                Comments · Ep {episodeNumber}
              </h3>
              <span className="font-mono-num rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {comments.length}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
              <span className="truncate max-w-[170px]">{dramaTitle}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-[#38BDF8]">
                <Sparkles className="h-2.5 w-2.5" />
                {supabaseConnected ? 'Supabase Sync' : 'API Offline'}
              </span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-slate-300 transition hover:bg-white/15 hover:text-white"
            aria-label="Close comments"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick reactions bar */}
        <div className="flex items-center justify-between gap-1 border-b border-white/[0.06] bg-[#141720]/50 px-4 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            React
          </span>
          <div className="flex items-center gap-1.5">
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => triggerReaction(emoji)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.05] text-base transition hover:scale-110 hover:bg-[#38BDF8]/20 active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        {/* Comment list */}
        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {comments.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No comments yet on Episode {episodeNumber}. Drop the first reaction!
            </div>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex gap-3">
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#090A0F]"
                  style={{ backgroundColor: c.avatarColor }}
                >
                  {c.author.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-200">{c.author}</span>
                    <span className="text-[10px] text-slate-500">{c.createdAt}</span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">{c.text}</p>
                  <button
                    onClick={() => onToggleCommentLike(c.id)}
                    className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium transition ${
                      c.likedByMe ? 'text-rose-400' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Heart className={`h-3 w-3 ${c.likedByMe ? 'fill-current' : ''}`} />
                    <span className="font-mono-num">{c.likes}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 border-t border-white/[0.08] bg-[#090A0F] px-4 py-3 safe-pb"
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your plot-twist reaction..."
            className="flex-1 rounded-full border border-white/10 bg-[#141720] px-4 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-[#38BDF8]/60"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-[#090A0F] transition hover:bg-[#7DD3FC] disabled:opacity-40"
            aria-label="Send comment"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
