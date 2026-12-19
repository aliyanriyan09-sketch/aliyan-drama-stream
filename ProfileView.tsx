import {
  AlertTriangle,
  Captions,
  CheckCircle2,
  Database,
  Download,
  Flame,
  Gauge,
  Gift,
  Play,
  Smartphone,
  Ticket,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { StreakState, SyncLogEntry, UserSettings } from '../types/drama';
import { todayIso } from '../lib/format';
import { SUPABASE_URL } from '../lib/supabase';

interface ProfileViewProps {
  streak: StreakState;
  settings: UserSettings;
  unlockedCount: number;
  savedCount: number;
  supabaseConnected: boolean;
  isOffline: boolean;
  syncLog: SyncLogEntry[];
  canInstallAndroid: boolean;
  isStandalone: boolean;
  onInstallAndroid: () => void;
  onClaimDailyPass: () => void;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
}

export function ProfileView({
  streak,
  settings,
  unlockedCount,
  savedCount,
  supabaseConnected,
  isOffline,
  syncLog,
  canInstallAndroid,
  isStandalone,
  onInstallAndroid,
  onClaimDailyPass,
  onUpdateSettings,
}: ProfileViewProps) {
  const claimedToday = streak.lastCheckInDate === todayIso();
  const weekDays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 pb-8 pt-4">
      {/* Header profile card */}
      <section className="glass-panel rounded-3xl p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#38BDF8] to-[#0284C7] font-display text-2xl font-extrabold text-[#090A0F] shadow-lg shadow-[#38BDF8]/25">
            A
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-white">Aliyan Streamer</h2>
            <p className="text-xs text-slate-400">
              {supabaseConnected ? 'Connected via Supabase Sync' : 'Local-first guest profile'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-amber-300 ring-1 ring-amber-400/30">
                <Flame className="h-3 w-3 fill-amber-400" />
                {streak.currentStreak} day streak
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[#38BDF8] ring-1 ring-[#38BDF8]/30">
                <Ticket className="h-3 w-3" />
                {streak.freeUnlockPasses} unlock pass{streak.freeUnlockPasses === 1 ? '' : 'es'}
              </span>
            </div>
          </div>
        </div>

        {/* Stat pills */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-white/[0.06] bg-[#090A0F]/60 p-3 text-center">
            <p className="font-mono-num text-lg font-extrabold text-white">
              {streak.totalMinutesWatched}m
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Watched
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#090A0F]/60 p-3 text-center">
            <p className="font-mono-num text-lg font-extrabold text-[#38BDF8]">{unlockedCount}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Unlocked
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.06] bg-[#090A0F]/60 p-3 text-center">
            <p className="font-mono-num text-lg font-extrabold text-white">{savedCount}</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Saved
            </p>
          </div>
        </div>
      </section>

      {/* Daily Streak Check-in Widget */}
      <section className="rounded-3xl border border-[#38BDF8]/25 bg-gradient-to-br from-[#38BDF8]/10 via-[#141720] to-[#0E1017] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
              <Gift className="h-3.5 w-3.5" />
              Daily Check-In
            </div>
            <h3 className="font-display mt-0.5 text-base font-bold text-white">
              Keep your streak alive
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Claim +1 free episode unlock pass every day you watch.
            </p>
          </div>
          <button
            disabled={claimedToday}
            onClick={onClaimDailyPass}
            className="shrink-0 rounded-full bg-[#38BDF8] px-4 py-2 text-xs font-bold text-[#090A0F] transition hover:bg-[#7DD3FC] disabled:bg-emerald-500/20 disabled:text-emerald-300 disabled:ring-1 disabled:ring-emerald-400/30"
          >
            {claimedToday ? (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" /> Claimed
              </span>
            ) : (
              'Claim +1 Pass'
            )}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-2">
          {weekDays.map((label, i) => {
            const active = i < Math.min(7, streak.currentStreak);
            return (
              <div
                key={`${label}-${i}`}
                className={`flex flex-col items-center justify-center rounded-xl border py-2 text-xs font-bold ${
                  active
                    ? 'border-[#38BDF8]/50 bg-[#38BDF8]/20 text-[#38BDF8]'
                    : 'border-white/[0.06] bg-[#090A0F]/60 text-slate-500'
                }`}
              >
                <span className="text-[10px] opacity-75">{label}</span>
                <Flame className={`mt-1 h-3.5 w-3.5 ${active ? 'fill-amber-400 text-amber-400' : ''}`} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Android App Install Card */}
      {!isStandalone && (
        <section className="flex items-center justify-between gap-3 rounded-3xl border border-white/[0.08] bg-[#141720] p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#38BDF8]/15 text-[#38BDF8] ring-1 ring-[#38BDF8]/30">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-sm font-bold text-white">Install on Android</h3>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                {canInstallAndroid
                  ? 'Add to your home screen for fullscreen playback, quick shortcuts & offline shell.'
                  : 'Open Chrome menu (⋮) → “Install app” or “Add to Home screen” for fullscreen Android mode.'}
              </p>
            </div>
          </div>
          {canInstallAndroid && (
            <button
              onClick={onInstallAndroid}
              className="cyan-glow inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#38BDF8] px-3.5 py-2 text-xs font-bold text-[#090A0F] transition hover:bg-[#7DD3FC]"
            >
              <Download className="h-3.5 w-3.5" />
              Install
            </button>
          )}
        </section>
      )}

      {/* Playback & Data Settings */}
      <section className="rounded-3xl border border-white/[0.07] bg-[#141720] p-5">
        <h3 className="font-display mb-3 text-sm font-bold uppercase tracking-wider text-slate-300">
          Playback & Offline Settings
        </h3>

        <div className="divide-y divide-white/[0.06]">
          <SettingRow
            icon={<Zap className="h-4 w-4 text-[#38BDF8]" />}
            title="Low-Data Mode"
            description="Reduces poster resolution and disables next-episode auto-preload."
            checked={settings.lowDataMode}
            onToggle={() =>
              onUpdateSettings({
                lowDataMode: !settings.lowDataMode,
                preferredQuality: !settings.lowDataMode ? '480p' : 'Auto',
              })
            }
          />
          <SettingRow
            icon={<Play className="h-4 w-4 text-emerald-400" />}
            title="Auto-Play Next Episode"
            description="Shows a 4-second Up Next countdown when an episode finishes."
            checked={settings.autoPlayNext}
            onToggle={() => onUpdateSettings({ autoPlayNext: !settings.autoPlayNext })}
          />
          <SettingRow
            icon={<Captions className="h-4 w-4 text-indigo-300" />}
            title="Captions (CC)"
            description="Display styled dialogue subtitles in the vertical player."
            checked={settings.captionsEnabled}
            onToggle={() => onUpdateSettings({ captionsEnabled: !settings.captionsEnabled })}
          />
          <SettingRow
            icon={<AlertTriangle className="h-4 w-4 text-amber-400" />}
            title="Simulate Stream Unavailable"
            description="Test the /api/stream/:fileId HTTP 206 retry state inside the player."
            checked={settings.simulateStreamError}
            onToggle={() =>
              onUpdateSettings({ simulateStreamError: !settings.simulateStreamError })
            }
          />
        </div>
      </section>

      {/* Technical Wiring Status */}
      <section className="rounded-3xl border border-white/[0.07] bg-[#141720] p-5">
        <h3 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-300">
          <Database className="h-4 w-4 text-[#38BDF8]" />
          Backend & Sync Status
        </h3>

        <div className="space-y-2 text-xs text-slate-400">
          <div className="flex items-center justify-between rounded-xl bg-[#090A0F]/60 px-3 py-2">
            <span className="flex items-center gap-2">
              {isOffline ? (
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              )}
              Offline App Shell (SW)
            </span>
            <span className="font-semibold text-white">{isOffline ? 'Offline' : 'Active'}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#090A0F]/60 px-3 py-2">
            <span className="flex items-center gap-2">
              <Gauge className="h-3.5 w-3.5 text-[#38BDF8]" />
              Supabase Endpoint
            </span>
            <span className="max-w-[170px] truncate font-mono text-[10px] text-slate-300">
              {supabaseConnected ? SUPABASE_URL : 'API not configured'}
            </span>
          </div>
        </div>

        {syncLog.length > 0 && (
          <div className="mt-3 space-y-1.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Recent Sync Hook Activity
            </p>
            {syncLog.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-slate-300">{entry.action}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                    entry.status === 'synced'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-white/[0.08] text-slate-400'
                  }`}
                >
                  {entry.status === 'synced' ? 'Synced' : 'Local'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

interface SettingRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function SettingRow({ icon, title, description, checked, onToggle }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.05]">
          {icon}
        </span>
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-[11px] leading-snug text-slate-400">{description}</p>
        </div>
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
          checked ? 'bg-[#38BDF8]' : 'bg-white/15'
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
