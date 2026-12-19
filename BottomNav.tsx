import { Bookmark, Flame, Home, Shield, User } from 'lucide-react';
import type { TabKey } from '../types/drama';

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
  myListCount: number;
}

export function BottomNav({ activeTab, onChange, myListCount }: BottomNavProps) {
  const items: Array<{ key: TabKey; label: string; icon: typeof Home; subtle?: boolean }> = [
    { key: 'home', label: 'Home', icon: Home },
    { key: 'trending', label: 'Trending', icon: Flame },
    { key: 'mylist', label: 'My List', icon: Bookmark },
    { key: 'profile', label: 'Profile', icon: User },
    { key: 'admin', label: 'Admin', icon: Shield, subtle: true },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#090A0F]/95 backdrop-blur-2xl safe-pb">
      <div className="mx-auto flex max-w-lg items-center justify-around px-1.5 pt-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => {
                if (navigator.vibrate) navigator.vibrate(8);
                onChange(item.key);
              }}
              className={`relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1 transition active:scale-95 ${
                active
                  ? 'text-[#38BDF8]'
                  : item.subtle
                  ? 'text-slate-500 hover:text-slate-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <div
                className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#38BDF8]/15' : ''
                }`}
              >
                <Icon
                  className={`transition-transform ${active ? 'scale-105' : ''} ${
                    item.subtle ? 'h-4 w-4' : 'h-5 w-5'
                  }`}
                />
                {item.key === 'mylist' && myListCount > 0 && (
                  <span className="font-mono-num absolute right-1.5 top-0 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#38BDF8] px-1 text-[9px] font-bold text-[#090A0F]">
                    {myListCount > 9 ? '9+' : myListCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-semibold tracking-tight ${
                  item.subtle ? 'opacity-80' : ''
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
