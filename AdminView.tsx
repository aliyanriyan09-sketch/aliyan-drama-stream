import { useState } from 'react';
import {
  Copy,
  Edit3,
  Film,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { Drama, Episode } from '../types/drama';
import { buildTelegramUploadTemplate, copyToClipboard, formatTime } from '../lib/format';
import { verifyAdminKey } from '../lib/supabase';


interface AdminViewProps {
  dramas: Drama[];
  unlocked: boolean;
  onSetUnlocked: (val: boolean) => void;
  adminApiKey: string;
  onSetAdminApiKey: (key: string) => void;
  onSaveDrama: (drama: Drama, key?: string) => void;
  onDeleteDrama: (dramaId: string, key?: string) => void;
  onSaveEpisode: (dramaId: string, ep: Episode, key?: string) => void;
  onDeleteEpisode: (dramaId: string, epId: string, key?: string) => void;
  onResetSeed: () => void;
  onToast: (message: string, tone?: 'info' | 'success' | 'cyan' | 'warning') => void;
}

const GENRES: Array<Drama['genre']> = ['CEO', 'Revenge', 'Romance', 'Fantasy', 'Thriller'];

export function AdminView({
  dramas,
  unlocked,
  onSetUnlocked,
  adminApiKey,
  onSetAdminApiKey,
  onSaveDrama,
  onDeleteDrama,
  onSaveEpisode,
  onDeleteEpisode,
  onResetSeed,
  onToast,
}: AdminViewProps) {
  const [passkey, setPasskey] = useState('');
  const [selectedDramaId, setSelectedDramaId] = useState<string>(dramas[0]?.id ?? '');
  const [editingDrama, setEditingDrama] = useState<Partial<Drama> | null>(null);
  const [editingEpisode, setEditingEpisode] = useState<Partial<Episode> | null>(null);

  const selectedDrama = dramas.find((d) => d.id === selectedDramaId) ?? dramas[0] ?? null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = passkey.trim();
    if (!key || !(await verifyAdminKey(key))) { onToast('Invalid admin API key', 'warning'); return; }
    onSetAdminApiKey(key);
    onSetUnlocked(true);
    setPasskey('');
    onToast('Secure admin console unlocked', 'success');
  };

  if (!unlocked) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center px-4 py-12">
        <div className="glass-panel w-full rounded-3xl p-6 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#38BDF8]/15 ring-1 ring-[#38BDF8]/40">
            <Shield className="h-7 w-7 text-[#38BDF8]" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">Studio Admin Gate</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Lightweight UI passkey gate for managing catalog metadata. Real authentication and
            Telegram verification run strictly on the backend.
          </p>

          <form onSubmit={handleUnlock} className="mt-5 space-y-3">
            <input
              type="password"
              value={passkey}
              onChange={(e) => setPasskey(e.target.value)}
              placeholder="Paste backend admin API key"
              className="w-full rounded-2xl border border-white/10 bg-[#090A0F] px-4 py-3 text-center font-mono text-sm tracking-widest text-white placeholder-slate-500 outline-none focus:border-[#38BDF8]/60"
            />
            <button
              type="submit"
              className="cyan-glow w-full rounded-full bg-[#38BDF8] py-2.5 text-sm font-bold text-[#090A0F] transition hover:bg-[#7DD3FC]"
            >
              Unlock Console
            </button>
          </form>

          <p className="mt-4 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-slate-400">
            The key is checked by <code className="font-mono text-[#38BDF8]">/api/admin/verify</code> and is never sent to Supabase.
          </p>
        </div>
      </main>
    );
  }

  const startNewDrama = () => {
    setEditingDrama({
      id: `drama-${Date.now()}`,
      title: '',
      poster_url: '',
      genre: 'CEO',
      tags: ['New'],
      description: '',
      rating: 9.0,
      year: 2026,
      views: '0',
      free_episode_count: 3,
      is_new_drop: true,
      is_dubbed: false,
      episodes: [],
    });
  };

  const handleSaveDramaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDrama?.title?.trim()) {
      onToast('Drama title is required', 'warning');
      return;
    }
    const existing = dramas.find((d) => d.id === editingDrama.id);
    const saved: Drama = {
      id: editingDrama.id || `drama-${Date.now()}`,
      title: editingDrama.title.trim(),
      poster_url: editingDrama.poster_url?.trim() || '',
      banner_url: editingDrama.banner_url?.trim() || existing?.banner_url,
      genre: editingDrama.genre || 'CEO',
      tags: existing?.tags ?? ['Original'],
      description: editingDrama.description?.trim() || '',
      rating: Number(editingDrama.rating) || 9.0,
      year: Number(editingDrama.year) || 2026,
      views: editingDrama.views || '0',
      free_episode_count: Math.max(0, Number(editingDrama.free_episode_count) || 3),
      is_featured: Boolean(editingDrama.is_featured),
      is_trending: existing?.is_trending ?? true,
      is_new_drop: existing?.is_new_drop ?? true,
      is_dubbed: Boolean(editingDrama.is_dubbed),
      episodes: existing?.episodes ?? [],
    };
    onSaveDrama(saved, adminApiKey);
    setSelectedDramaId(saved.id);
    setEditingDrama(null);
    onToast(`Saved "${saved.title}"`, 'success');
  };

  const startNewEpisode = () => {
    if (!selectedDrama) return;
    const nextNum =
      selectedDrama.episodes.reduce((max, e) => Math.max(max, e.episode_number), 0) + 1;
    setEditingEpisode({
      id: `${selectedDrama.id}-ep-${nextNum}-${Date.now()}`,
      drama_id: selectedDrama.id,
      episode_number: nextNum,
      title: `Episode ${nextNum}`,
      duration: 75,
      telegram_file_id: '',
      stream_url: '',
      is_locked: nextNum > selectedDrama.free_episode_count,
      likes_count: 100,
    });
  };

  const handleSaveEpisodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrama || !editingEpisode) return;
    const ep: Episode = {
      id: editingEpisode.id || `${selectedDrama.id}-ep-${Date.now()}`,
      drama_id: selectedDrama.id,
      episode_number: Math.max(1, Number(editingEpisode.episode_number) || 1),
      title: editingEpisode.title?.trim() || `Episode ${editingEpisode.episode_number || 1}`,
      duration: Math.max(10, Number(editingEpisode.duration) || 75),
      telegram_file_id: editingEpisode.telegram_file_id?.trim() || '',
      stream_url: editingEpisode.stream_url?.trim() || '',
      is_locked: Boolean(editingEpisode.is_locked),
      likes_count: Number(editingEpisode.likes_count) || 0,
    };
    onSaveEpisode(selectedDrama.id, ep, adminApiKey);
    setEditingEpisode(null);
    onToast(`Saved Episode ${ep.episode_number}`, 'success');
  };

  const handleCopyBotFormat = async (ep: Episode) => {
    if (!selectedDrama) return;
    const text = buildTelegramUploadTemplate(
      selectedDrama.title,
      selectedDrama.id,
      ep.episode_number,
      ep.title,
      ep.duration,
      ep.is_locked
    );
    const ok = await copyToClipboard(text);
    onToast(ok ? 'Bot upload format copied for Telegram' : 'Failed to copy format', 'cyan');
  };

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 pb-10 pt-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            <Shield className="h-3.5 w-3.5" />
            Catalog Console
          </div>
          <h2 className="font-display text-2xl font-extrabold text-white">Aliyan Studio Admin</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={startNewDrama}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#090A0F] hover:bg-[#7DD3FC]"
          >
            <Plus className="h-4 w-4" /> New Drama
          </button>
          <button
            onClick={onResetSeed}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#141720] px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Empty Catalog
          </button>
          <button
            onClick={() => onSetUnlocked(false)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#141720] px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock
          </button>
        </div>
      </div>

      {/* Security Notice Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#38BDF8]/25 bg-[#38BDF8]/[0.07] p-3.5 text-xs text-slate-300">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
        <p className="leading-relaxed">
          <strong className="text-white">Backend-Only Telegram Storage:</strong> Bot tokens are{' '}
          <span className="font-semibold text-amber-300">never</span> embedded in the frontend.
          Upload authorization for <code className="font-mono text-[#38BDF8]">ADMIN_USER_ID: 7824590578</code>{' '}
          and storage group <code className="font-mono text-[#38BDF8]">-1005823783073</code> are
          enforced strictly on your backend API.
        </p>
      </div>

      {/* Two-column layout: Dramas list + Episode Manager */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Drama Catalog List */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#141720] p-4 lg:col-span-5">
          <h3 className="font-display mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Dramas ({dramas.length})
          </h3>
          <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
            {dramas.map((d) => {
              const active = selectedDrama?.id === d.id;
              return (
                <div
                  key={d.id}
                  onClick={() => setSelectedDramaId(d.id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-2.5 transition ${
                    active
                      ? 'border-[#38BDF8]/60 bg-[#38BDF8]/10'
                      : 'border-white/[0.05] bg-[#090A0F]/60 hover:border-white/20'
                  }`}
                >
                  <img
                    src={d.poster_url}
                    alt={d.title}
                    className="aspect-[9/16] w-10 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{d.title}</p>
                    <p className="text-[10px] text-slate-400">
                      {d.genre} · {d.episodes.length} Ep · Ep 1–{d.free_episode_count} Free
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingDrama(d);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-[#38BDF8]"
                      aria-label={`Edit ${d.title}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteDrama(d.id, adminApiKey);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      aria-label={`Delete ${d.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Episode CRUD & Copy Bot Upload Format */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#141720] p-4 lg:col-span-7">
          {selectedDrama ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    {selectedDrama.title}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Manage episodes, Telegram file IDs, and stream fallbacks
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      const nextEp =
                        selectedDrama.episodes.reduce((m, e) => Math.max(m, e.episode_number), 0) +
                        1;
                      const ok = await copyToClipboard(
                        buildTelegramUploadTemplate(
                          selectedDrama.title,
                          selectedDrama.id,
                          nextEp,
                          `Episode ${nextEp}`,
                          80,
                          nextEp > selectedDrama.free_episode_count
                        )
                      );
                      onToast(
                        ok ? 'Bot upload template copied to clipboard' : 'Copy unavailable',
                        'cyan'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1.5 text-[11px] font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/20"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Bot Upload Format
                  </button>
                  <button
                    onClick={startNewEpisode}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Ep
                  </button>
                </div>
              </div>

              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {selectedDrama.episodes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-xs text-slate-400">
                    No episodes yet. Click <strong className="text-white">Add Ep</strong> to add
                    the first episode.
                  </div>
                ) : (
                  selectedDrama.episodes.map((ep) => (
                    <div
                      key={ep.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#090A0F]/60 px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="font-mono-num flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-xs font-bold text-[#38BDF8]">
                          {ep.episode_number}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-xs font-bold text-white">{ep.title}</p>
                            {ep.is_locked && (
                              <Lock className="h-3 w-3 shrink-0 text-amber-400" />
                            )}
                          </div>
                          <p className="font-mono-num truncate text-[10px] text-slate-500">
                            {formatTime(ep.duration)} ·{' '}
                            {ep.telegram_file_id
                              ? `/api/stream/${ep.telegram_file_id.slice(0, 14)}...`
                              : ep.stream_url}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopyBotFormat(ep)}
                          title="Copy Telegram Bot Upload Format"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#38BDF8]/15 hover:text-[#38BDF8]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingEpisode(ep)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                          aria-label={`Edit Episode ${ep.episode_number}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteEpisode(selectedDrama.id, ep.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                          aria-label={`Delete Episode ${ep.episode_number}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center text-xs text-slate-400">
              <Film className="mb-2 h-8 w-8 text-slate-600" />
              Select or create a drama to manage episodes.
            </div>
          )}
        </section>
      </div>

      {/* Drama Editor Modal */}
      {editingDrama && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setEditingDrama(null)}
        >
          <form
            onSubmit={handleSaveDramaSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-3xl border border-white/10 bg-[#0E1017] p-5 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold text-white">
              {dramas.some((d) => d.id === editingDrama.id) ? 'Edit Drama' : 'Create New Drama'}
            </h3>

            <Field label="Title">
              <input
                required
                value={editingDrama.title ?? ''}
                onChange={(e) => setEditingDrama({ ...editingDrama, title: e.target.value })}
                className="input-dark"
                placeholder="e.g. Shattered Crown CEO"
              />
            </Field>

            <Field label="Poster URL">
              <input
                value={editingDrama.poster_url ?? ''}
                onChange={(e) => setEditingDrama({ ...editingDrama, poster_url: e.target.value })}
                className="input-dark"
                placeholder="Paste uploaded poster URL"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Genre">
                <select
                  value={editingDrama.genre ?? 'CEO'}
                  onChange={(e) =>
                    setEditingDrama({ ...editingDrama, genre: e.target.value as Drama['genre'] })
                  }
                  className="input-dark"
                >
                  {GENRES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Free Ep Count">
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={editingDrama.free_episode_count ?? 3}
                  onChange={(e) =>
                    setEditingDrama({
                      ...editingDrama,
                      free_episode_count: Number(e.target.value),
                    })
                  }
                  className="input-dark"
                />
              </Field>
            </div>

            <Field label="Description">
              <textarea
                rows={3}
                value={editingDrama.description ?? ''}
                onChange={(e) => setEditingDrama({ ...editingDrama, description: e.target.value })}
                className="input-dark resize-none"
                placeholder="Short high-hook synopsis..."
              />
            </Field>

            <div className="flex items-center gap-4 pt-1 text-xs text-slate-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingDrama.is_featured)}
                  onChange={(e) =>
                    setEditingDrama({ ...editingDrama, is_featured: e.target.checked })
                  }
                  className="accent-[#38BDF8]"
                />
                Hero Spotlight
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingDrama.is_dubbed)}
                  onChange={(e) =>
                    setEditingDrama({ ...editingDrama, is_dubbed: e.target.checked })
                  }
                  className="accent-[#38BDF8]"
                />
                Dubbed
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingDrama(null)}
                className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#38BDF8] px-5 py-2 text-xs font-bold text-[#090A0F]"
              >
                Save Drama
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Episode Editor Modal */}
      {editingEpisode && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setEditingEpisode(null)}
        >
          <form
            onSubmit={handleSaveEpisodeSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-3xl border border-white/10 bg-[#0E1017] p-5 shadow-2xl"
          >
            <h3 className="font-display text-base font-bold text-white">Episode Editor</h3>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Episode #">
                <input
                  type="number"
                  min={1}
                  required
                  value={editingEpisode.episode_number ?? 1}
                  onChange={(e) =>
                    setEditingEpisode({
                      ...editingEpisode,
                      episode_number: Number(e.target.value),
                    })
                  }
                  className="input-dark"
                />
              </Field>
              <Field label="Duration (sec)">
                <input
                  type="number"
                  min={10}
                  required
                  value={editingEpisode.duration ?? 75}
                  onChange={(e) =>
                    setEditingEpisode({ ...editingEpisode, duration: Number(e.target.value) })
                  }
                  className="input-dark"
                />
              </Field>
            </div>

            <Field label="Title">
              <input
                required
                value={editingEpisode.title ?? ''}
                onChange={(e) => setEditingEpisode({ ...editingEpisode, title: e.target.value })}
                className="input-dark"
              />
            </Field>

            <Field label="Telegram file_id (proxied via /api/stream/:fileId)">
              <input
                value={editingEpisode.telegram_file_id ?? ''}
                onChange={(e) =>
                  setEditingEpisode({ ...editingEpisode, telegram_file_id: e.target.value })
                }
                className="input-dark font-mono text-xs"
                placeholder="BAACAgUAAxkBAAI..."
              />
            </Field>

            <Field label="Fallback stream_url">
              <input
                value={editingEpisode.stream_url ?? ''}
                onChange={(e) =>
                  setEditingEpisode({ ...editingEpisode, stream_url: e.target.value })
                }
                className="input-dark font-mono text-xs"
                placeholder="Optional direct stream URL"
              />
            </Field>

            <label className="flex items-center gap-2 pt-1 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(editingEpisode.is_locked)}
                onChange={(e) =>
                  setEditingEpisode({ ...editingEpisode, is_locked: e.target.checked })
                }
                className="accent-[#38BDF8]"
              />
              Lock behind Ad / VIP Unlock
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingEpisode(null)}
                className="rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#38BDF8] px-5 py-2 text-xs font-bold text-[#090A0F]"
              >
                Save Episode
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold text-slate-400">{label}</span>
      {children}
    </label>
  );
}
