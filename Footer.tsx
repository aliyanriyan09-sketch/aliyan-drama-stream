import { Database, ShieldCheck, Wifi, WifiOff } from 'lucide-react';

interface FooterProps {
  supabaseConnected: boolean;
  isOffline: boolean;
}

export function Footer({ supabaseConnected, isOffline }: FooterProps) {
  return (
    <footer className="mx-auto mt-10 max-w-7xl border-t border-white/[0.06] px-4 pb-28 pt-6 text-center">
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-display font-bold text-white">Aliyan Drama Stream</span>
          <span className="text-slate-600">·</span>
          <span>Short-form 9:16 Vertical Cinema</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-1 ring-1 ring-white/[0.07]">
            <Database className="h-3 w-3 text-[#38BDF8]" />
            {supabaseConnected ? 'Supabase Live' : 'API Not Configured'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-1 ring-1 ring-white/[0.07]">
            {isOffline ? (
              <>
                <WifiOff className="h-3 w-3 text-amber-400" />
                Offline Shell
              </>
            ) : (
              <>
                <Wifi className="h-3 w-3 text-emerald-400" />
                PWA Ready
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-1 ring-1 ring-white/[0.07]">
            <ShieldCheck className="h-3 w-3 text-[#38BDF8]" />
            /api/stream Range Ready
          </span>
        </div>
      </div>

      <p className="mt-5 text-xs font-medium tracking-wide text-slate-400">
        Built by{' '}
        <span className="font-display font-bold text-[#38BDF8]">Aliyan X Hacker</span>
      </p>
    </footer>
  );
}
