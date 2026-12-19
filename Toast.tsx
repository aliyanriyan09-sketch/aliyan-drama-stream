import { CheckCircle2, Info, Sparkles, AlertTriangle } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'info' | 'success' | 'cyan' | 'warning';
}

interface ToastContainerProps {
  toasts: ToastItem[];
}

export function ToastContainer({ toasts }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed left-1/2 top-4 z-[90] flex w-[92vw] max-w-sm -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => {
        const icon =
          t.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : t.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          ) : t.tone === 'cyan' ? (
            <Sparkles className="h-4 w-4 shrink-0 text-[#38BDF8]" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-slate-300" />
          );

        return (
          <div
            key={t.id}
            className="glass-panel flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-medium text-white shadow-2xl shadow-black/50 ring-1 ring-white/10"
          >
            {icon}
            <span className="leading-snug">{t.message}</span>
          </div>
        );
      })}
    </div>
  );
}
