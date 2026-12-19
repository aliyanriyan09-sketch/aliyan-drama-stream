import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Category,
  Drama,
  DramaComment,
  Episode,
  EpisodeUnlock,
  StreakState,
  SyncLogEntry,
  TabKey,
  UnlockAdPayload,
  UserSettings,
  WatchProgress,
} from './types/drama';
import {
  loadAdminUnlocked,
  loadLikedEpisodes,
  loadMyList,
  loadProgress,
  loadSettings,
  loadStreak,
  loadUnlocks,
  loadAdminKey,
  saveAdminKey,
  saveAdminUnlocked,
  saveLikedEpisodes,
  saveMyList,
  saveProgress,
  saveSettings,
  saveStreak,
  saveUnlocks,
} from './lib/storage';
import {
  fetchCatalogFromSupabase,
  fetchUserState,
  isApiConfigured,
  syncComment,
  syncMyList,
  syncStreak,
  syncUnlock,
  syncWatchProgress,
  adminCreateOrUpdateDrama,
  adminDeleteDrama,
  adminCreateOrUpdateEpisode,
  adminDeleteEpisode,
} from './lib/supabase';
import { todayIso } from './lib/format';
import { TopBar } from './components/TopBar';
import { HeroSpotlight } from './components/HeroSpotlight';
import { DramaShelf } from './components/DramaShelf';
import { DramaCard } from './components/DramaCard';
import { BottomNav } from './components/BottomNav';
import { Footer } from './components/Footer';
import { VerticalPlayer } from './components/VerticalPlayer';
import { TrendingView } from './components/TrendingView';
import { MyListView } from './components/MyListView';
import { ProfileView } from './components/ProfileView';
import { AdminView } from './components/AdminView';
import { ToastContainer, type ToastItem } from './components/Toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [dramas, setDramas] = useState<Drama[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, WatchProgress>>(() =>
    loadProgress()
  );
  const [unlocks, setUnlocks] = useState<EpisodeUnlock[]>(() => loadUnlocks());
  const [myList, setMyList] = useState<string[]>(() => loadMyList());
  const [likedEps, setLikedEps] = useState<string[]>(() => loadLikedEpisodes());
  const [comments, setComments] = useState<DramaComment[]>([]);
  const [streak, setStreak] = useState<StreakState>(() => loadStreak());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => loadAdminUnlocked());
  const [adminApiKey, setAdminApiKey] = useState<string>(() => loadAdminKey());

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [playerTarget, setPlayerTarget] = useState<{
    dramaId: string;
    episodeNumber: number;
  } | null>(null);

  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(() =>
    isApiConfigured()
  );
  const [syncLog, setSyncLog] = useState<SyncLogEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia?.('(display-mode: standalone)').matches
      : false
  );
  const toastIdRef = useRef(0);

  const addToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  const pushSyncLog = useCallback((action: string, status: SyncLogEntry['status']) => {
    setSyncLog((prev) => [
      { id: `${Date.now()}-${Math.random()}`, action, status, timestamp: Date.now() },
      ...prev.slice(0, 14),
    ]);
  }, []);

  // Register offline-friendly service worker
  useEffect(() => {
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load the live catalog. An empty API response is a valid empty state.
  useEffect(() => {
    let active = true;
    fetchCatalogFromSupabase().then((remote) => {
      if (!active) return;
      if (remote && remote.length > 0) {
        setDramas(remote);
        setSupabaseConnected(true);
        pushSyncLog('Catalog loaded from Supabase', 'synced');
      } else {
        setSupabaseConnected(isApiConfigured());
      }
    });
    return () => {
      active = false;
    };
  }, [pushSyncLog]);

  useEffect(() => {
    let active = true;
    fetchUserState().then((remote) => {
      if (!active || !remote) return;
      setProgressMap(remote.progress || {});
      setUnlocks(remote.unlocks || []);
      setComments(remote.comments || []);
      setMyList(remote.myList || []);
      setStreak(remote.streak || loadStreak());
    });
    return () => { active = false; };
  }, []);

  // Deep-link support (?drama=<id>&ep=<number>) + Android launcher ?tab= shortcuts
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam === 'trending' || tabParam === 'mylist' || tabParam === 'profile') {
      setActiveTab(tabParam);
    }
    const dramaId = params.get('drama');
    const epParam = Number(params.get('ep') || '1');
    if (dramaId && dramas.some((d) => d.id === dramaId)) {
      setPlayerTarget({ dramaId, episodeNumber: Number.isFinite(epParam) && epParam > 0 ? epParam : 1 });
    }
  }, [dramas]);

  // Android Chrome install prompt capture (WebAPK / Add to Home screen)
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
      addToast('Installed on your Android home screen!', 'success');
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [addToast]);

  // Android hardware Back button / edge gesture closes fullscreen player cleanly
  useEffect(() => {
    const onPopState = () => {
      setPlayerTarget(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Persist URL query params while player is open
  useEffect(() => {
    const url = new URL(window.location.href);
    if (playerTarget) {
      url.searchParams.set('drama', playerTarget.dramaId);
      url.searchParams.set('ep', String(playerTarget.episodeNumber));
    } else {
      url.searchParams.delete('drama');
      url.searchParams.delete('ep');
    }
    window.history.replaceState(window.history.state, '', url.toString());
  }, [playerTarget]);

  const handleInstallAndroid = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const recordUnlock = useCallback(
    async (
      dramaId: string,
      episodeNumber: number,
      method: EpisodeUnlock['method']
    ) => {
      const entry: EpisodeUnlock = {
        dramaId,
        episodeNumber,
        method,
        unlockedAt: Date.now(),
      };
      setUnlocks((prev) => {
        if (prev.some((u) => u.dramaId === dramaId && u.episodeNumber === episodeNumber)) {
          return prev;
        }
        const next = [...prev, entry];
        saveUnlocks(next);
        return next;
      });
      const status = await syncUnlock(entry);
      pushSyncLog(`Unlock ${dramaId} Ep ${episodeNumber} (${method})`, status);
    },
    [pushSyncLog]
  );

  // Expose window.onUnlockWithAd({ dramaId, episodeNumber }) for external ad network / backend integration
  useEffect(() => {
    const existingExternal = window.onUnlockWithAd;
    const handler = async (payload: UnlockAdPayload) => {
      if (!payload?.dramaId || !payload?.episodeNumber) return false;
      await recordUnlock(payload.dramaId, payload.episodeNumber, 'ad');
      addToast(`Episode ${payload.episodeNumber} unlocked!`, 'success');
      return true;
    };
    if (!existingExternal) {
      window.onUnlockWithAd = handler;
    }
    return () => {
      if (window.onUnlockWithAd === handler) {
        delete window.onUnlockWithAd;
      }
    };
  }, [recordUnlock, addToast]);

  const isEpisodeUnlocked = useCallback(
    (drama: Drama, ep: Episode) => {
      if (!ep.is_locked) return true;
      if (ep.episode_number <= drama.free_episode_count) return true;
      return unlocks.some(
        (u) => u.dramaId === drama.id && u.episodeNumber === ep.episode_number
      );
    },
    [unlocks]
  );

  const handleOpenPlayer = (dramaId: string, episodeNumber: number) => {
    if (!playerTarget) {
      window.history.pushState({ playerOpen: true }, '', window.location.href);
    }
    setPlayerTarget({ dramaId, episodeNumber });
  };

  const handleSaveProgress = useCallback(
    (
      dramaId: string,
      episodeNumber: number,
      currentTime: number,
      duration: number,
      completed = false
    ) => {
      setProgressMap((prev) => {
        const existing = prev[dramaId];
        const watched = new Set(existing?.watchedEpisodes ?? []);
        if (completed || (duration > 0 && currentTime / duration > 0.85)) {
          watched.add(episodeNumber);
        }
        const entry: WatchProgress = {
          dramaId,
          episodeNumber,
          currentTime,
          duration,
          updatedAt: Date.now(),
          watchedEpisodes: Array.from(watched).sort((a, b) => a - b),
        };
        const next = { ...prev, [dramaId]: entry };
        saveProgress(next);
        syncWatchProgress(entry).then((st) => {
          if (completed) pushSyncLog(`Completed ${dramaId} Ep ${episodeNumber}`, st);
        });
        return next;
      });

      if (completed) {
        setStreak((prev) => {
          const updated: StreakState = {
            ...prev,
            totalMinutesWatched: prev.totalMinutesWatched + Math.max(1, Math.round(duration / 60)),
          };
          saveStreak(updated);
          return updated;
        });
      }
    },
    [pushSyncLog]
  );

  const handleToggleMyList = useCallback(
    (dramaId: string) => {
      setMyList((prev) => {
        const exists = prev.includes(dramaId);
        const next = exists ? prev.filter((id) => id !== dramaId) : [dramaId, ...prev];
        saveMyList(next);
        syncMyList(next).then((st) => pushSyncLog('Updated My List', st));
        addToast(exists ? 'Removed from My List' : 'Added to My List', exists ? 'info' : 'cyan');
        return next;
      });
    },
    [addToast, pushSyncLog]
  );

  const handleToggleLike = useCallback((dramaId: string, epNum: number) => {
    const key = `${dramaId}:${epNum}`;
    setLikedEps((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      saveLikedEpisodes(next);
      return next;
    });
  }, []);

  const handleAddComment = useCallback(
    (dramaId: string, epNum: number, text: string) => {
      const colors = ['#38BDF8', '#818CF8', '#FB7185', '#2DD4BF', '#FBBF24'];
      const newComment: DramaComment = {
        id: `c-${Date.now()}`,
        dramaId,
        episodeNumber: epNum,
        author: 'You',
        avatarColor: colors[Math.floor(Math.random() * colors.length)],
        text,
        likes: 0,
        likedByMe: false,
        createdAt: 'Just now',
      };
      setComments((prev) => {
        const next = [newComment, ...prev];
        return next;
      });
      syncComment(newComment).then((st) => pushSyncLog(`Posted comment on Ep ${epNum}`, st));
    },
    [pushSyncLog]
  );

  const handleToggleCommentLike = useCallback((commentId: string) => {
    setComments((prev) => {
      const next = prev.map((c) => {
        if (c.id !== commentId) return c;
        const liked = !c.likedByMe;
        return { ...c, likedByMe: liked, likes: Math.max(0, c.likes + (liked ? 1 : -1)) };
      });
      return next;
    });
  }, []);

  const handleClaimDailyPass = useCallback(() => {
    const today = todayIso();
    if (streak.lastCheckInDate === today) return;
    const next: StreakState = {
      ...streak,
      currentStreak: streak.currentStreak + 1,
      longestStreak: Math.max(streak.longestStreak, streak.currentStreak + 1),
      lastCheckInDate: today,
      freeUnlockPasses: streak.freeUnlockPasses + 1,
    };
    setStreak(next);
    saveStreak(next);
    syncStreak(next).then((st) => pushSyncLog('Claimed daily streak pass', st));
    addToast('+1 Free Unlock Pass claimed!', 'success');
  }, [streak, addToast, pushSyncLog]);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleUseFreePass = useCallback(
    (dramaId: string, epNum: number) => {
      if (streak.freeUnlockPasses <= 0) {
        addToast('No free passes left — claim daily check-in or watch an ad', 'warning');
        return;
      }
      const nextStreak: StreakState = {
        ...streak,
        freeUnlockPasses: streak.freeUnlockPasses - 1,
      };
      setStreak(nextStreak);
      saveStreak(nextStreak);
      recordUnlock(dramaId, epNum, 'pass');
      addToast(`Redeemed 1 pass · Ep ${epNum} unlocked!`, 'success');
    },
    [streak, recordUnlock, addToast]
  );

  const handleUnlockPack = useCallback(
    (drama: Drama) => {
      for (const ep of drama.episodes) {
        if (!isEpisodeUnlocked(drama, ep)) {
          recordUnlock(drama.id, ep.episode_number, 'pack');
        }
      }
      addToast(`Full season unlocked for ${drama.title}!`, 'success');
    },
    [isEpisodeUnlocked, recordUnlock, addToast]
  );

  const handleClearProgress = (dramaId: string) => {
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[dramaId];
      saveProgress(next);
      return next;
    });
    addToast('Removed from resume queue', 'info');
  };

  // Admin CRUD handlers
  const handleSaveDrama = async (saved: Drama, key?: string) => {
    if (key) { try { saved = await adminCreateOrUpdateDrama(saved, key); } catch { addToast('Admin API rejected the drama save', 'warning'); return; } }
    setDramas((prev) => {
      const exists = prev.some((d) => d.id === saved.id);
      const next = exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev];
      return next;
    });
  };

  const handleDeleteDrama = async (dramaId: string, key?: string) => {
    if (key) { try { await adminDeleteDrama(dramaId, key); } catch { addToast('Admin API rejected the drama deletion', 'warning'); return; } }
    setDramas((prev) => {
      const next = prev.filter((d) => d.id !== dramaId);
      return next;
    });
    addToast('Drama deleted', 'info');
  };

  const handleSaveEpisode = async (dramaId: string, ep: Episode, key?: string) => {
    if (key) { try { ep = await adminCreateOrUpdateEpisode(dramaId, ep, key); } catch { addToast('Admin API rejected the episode save', 'warning'); return; } }
    setDramas((prev) => {
      const next = prev.map((d) => {
        if (d.id !== dramaId) return d;
        const exists = d.episodes.some((e) => e.id === ep.id);
        const eps = exists
          ? d.episodes.map((e) => (e.id === ep.id ? ep : e))
          : [...d.episodes, ep];
        return { ...d, episodes: eps.sort((a, b) => a.episode_number - b.episode_number) };
      });
      return next;
    });
  };

  const handleDeleteEpisode = async (dramaId: string, epId: string, key?: string) => {
    if (key) { try { await adminDeleteEpisode(epId, key); } catch { addToast('Admin API rejected the episode deletion', 'warning'); return; } }
    setDramas((prev) => {
      const next = prev.map((d) => {
        if (d.id !== dramaId) return d;
        return { ...d, episodes: d.episodes.filter((e) => e.id !== epId) };
      });
      return next;
    });
    addToast('Episode removed', 'info');
  };

  const handleResetSeed = () => {
    setDramas([]);
    addToast('Catalog is managed by the backend; no seed data exists.', 'info');
  };

  // Filtered discovery lists
  const filteredDramas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dramas.filter((d) => {
      const matchesCat =
        activeCategory === 'All'
          ? true
          : activeCategory === 'Dubbed'
          ? Boolean(d.is_dubbed)
          : d.genre === activeCategory;
      const matchesQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.genre.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [dramas, activeCategory, searchQuery]);

  const spotlightDramas = useMemo(
    () => dramas.filter((d) => d.is_featured).slice(0, 4),
    [dramas]
  );

  const continueWatching = useMemo(() => {
    const latest = Object.values(progressMap).sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (!latest) return null;
    const drama = dramas.find((d) => d.id === latest.dramaId);
    return drama ? { drama, progress: latest } : null;
  }, [progressMap, dramas]);

  const isFiltering = activeCategory !== 'All' || searchQuery.trim().length > 0;
  const activePlayerDrama = playerTarget
    ? dramas.find((d) => d.id === playerTarget.dramaId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#F8FAFC]">
      <ToastContainer toasts={toasts} />

      <TopBar
        activeCategory={activeCategory}
        onCategoryChange={(cat) => {
          setActiveCategory(cat);
          if (activeTab !== 'home') setActiveTab('home');
        }}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          if (q && activeTab !== 'home') setActiveTab('home');
        }}
        continueWatching={continueWatching}
        onResume={handleOpenPlayer}
        streak={streak}
        lowDataMode={settings.lowDataMode}
        isOffline={isOffline}
        onOpenProfile={() => setActiveTab('profile')}
        showCategories={activeTab === 'home'}
      />

      {activeTab === 'home' && (
        <main className="space-y-8 pb-6">
          {dramas.length === 0 ? (
            <section className="mx-auto max-w-xl px-4 pt-16 text-center">
              <div className="rounded-3xl border border-dashed border-white/10 bg-[#141720]/60 px-6 py-16">
                <h2 className="font-display text-xl font-bold text-white">No dramas published yet</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Your catalog is empty. An administrator can publish the first drama and episodes from the secure studio console.
                </p>
              </div>
            </section>
          ) : !isFiltering ? (
            <>
              <HeroSpotlight
                dramas={spotlightDramas.length > 0 ? spotlightDramas : dramas.slice(0, 3)}
                myList={myList}
                lowDataMode={settings.lowDataMode}
                onWatch={handleOpenPlayer}
                onToggleMyList={handleToggleMyList}
              />

              <DramaShelf
                title="Trending Now"
                subtitle="Most binged vertical series today"
                dramas={dramas.filter((d) => d.is_trending)}
                progressMap={progressMap}
                unlocks={unlocks}
                lowDataMode={settings.lowDataMode}
                onSelect={handleOpenPlayer}
                ranked
              />

              <DramaShelf
                title="New Drops"
                subtitle="Fresh cliffhangers added this week"
                dramas={dramas.filter((d) => d.is_new_drop)}
                progressMap={progressMap}
                unlocks={unlocks}
                lowDataMode={settings.lowDataMode}
                onSelect={handleOpenPlayer}
              />

              <DramaShelf
                title="Binge in 5 Mins"
                subtitle="Tight fast-paced arcs made for quick breaks"
                dramas={dramas.filter((d) => d.is_binge_5 || d.episodes.length <= 6)}
                progressMap={progressMap}
                unlocks={unlocks}
                lowDataMode={settings.lowDataMode}
                onSelect={handleOpenPlayer}
              />

              <DramaShelf
                title="Editor’s Picks"
                subtitle="Obsidian high-contrast visual showcases"
                dramas={dramas.filter((d) => d.is_editors_pick)}
                progressMap={progressMap}
                unlocks={unlocks}
                lowDataMode={settings.lowDataMode}
                onSelect={handleOpenPlayer}
              />
            </>
          ) : (
            <section className="mx-auto max-w-7xl px-4 pt-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">
                  {searchQuery ? `Results for “${searchQuery}”` : activeCategory}
                </h2>
                <span className="font-mono-num text-xs text-slate-400">
                  {filteredDramas.length} series
                </span>
              </div>

              {filteredDramas.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/10 bg-[#141720]/60 py-16 text-center">
                  <p className="text-sm font-semibold text-white">No matching dramas found</p>
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('All');
                    }}
                    className="mt-3 rounded-full bg-[#38BDF8] px-4 py-1.5 text-xs font-bold text-[#090A0F]"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredDramas.map((drama) => (
                    <DramaCard
                      key={drama.id}
                      drama={drama}
                      progress={progressMap[drama.id]}
                      lowDataMode={settings.lowDataMode}
                      unlockedCount={unlocks.filter((u) => u.dramaId === drama.id).length}
                      onSelect={handleOpenPlayer}
                      compact
                    />
                  ))}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {activeTab === 'trending' && (
        <TrendingView
          dramas={dramas}
          progressMap={progressMap}
          lowDataMode={settings.lowDataMode}
          onWatch={handleOpenPlayer}
        />
      )}

      {activeTab === 'mylist' && (
        <MyListView
          dramas={dramas}
          myList={myList}
          progressMap={progressMap}
          unlocks={unlocks}
          lowDataMode={settings.lowDataMode}
          onWatch={handleOpenPlayer}
          onRemoveFromList={handleToggleMyList}
          onClearProgress={handleClearProgress}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView
          streak={streak}
          settings={settings}
          unlockedCount={unlocks.length}
          savedCount={myList.length}
          supabaseConnected={supabaseConnected}
          isOffline={isOffline}
          syncLog={syncLog}
          canInstallAndroid={Boolean(installPrompt)}
          isStandalone={isStandalone}
          onInstallAndroid={handleInstallAndroid}
          onClaimDailyPass={handleClaimDailyPass}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {activeTab === 'admin' && (
        <AdminView
          dramas={dramas}
          unlocked={adminUnlocked}
          onSetUnlocked={(val) => {
            setAdminUnlocked(val);
            saveAdminUnlocked(val);
            if (val) saveAdminKey(adminApiKey);
          }}
          adminApiKey={adminApiKey}
          onSetAdminApiKey={(key) => { setAdminApiKey(key); saveAdminKey(key); }}
          onSaveDrama={handleSaveDrama}
          onDeleteDrama={handleDeleteDrama}
          onSaveEpisode={handleSaveEpisode}
          onDeleteEpisode={handleDeleteEpisode}
          onResetSeed={handleResetSeed}
          onToast={addToast}
        />
      )}

      <Footer supabaseConnected={supabaseConnected} isOffline={isOffline} />

      <BottomNav
        activeTab={activeTab}
        onChange={setActiveTab}
        myListCount={myList.length}
      />

      {activePlayerDrama && playerTarget && (
        <VerticalPlayer
          drama={activePlayerDrama}
          episodeNumber={playerTarget.episodeNumber}
          progress={progressMap[activePlayerDrama.id]}
          isLiked={likedEps.includes(`${activePlayerDrama.id}:${playerTarget.episodeNumber}`)}
          isInMyList={myList.includes(activePlayerDrama.id)}
          comments={comments}
          settings={settings}
          freePasses={streak.freeUnlockPasses}
          supabaseConnected={supabaseConnected}
          isEpisodeUnlocked={(ep) => isEpisodeUnlocked(activePlayerDrama, ep)}
          onEpisodeChange={(epNum) =>
            setPlayerTarget({ dramaId: activePlayerDrama.id, episodeNumber: epNum })
          }
          onBack={() => {
            if (window.history.state?.playerOpen) {
              window.history.back();
            } else {
              setPlayerTarget(null);
            }
          }}
          onToggleLike={(epNum) => handleToggleLike(activePlayerDrama.id, epNum)}
          onToggleMyList={() => handleToggleMyList(activePlayerDrama.id)}
          onSaveProgress={(epNum, time, dur, completed) =>
            handleSaveProgress(activePlayerDrama.id, epNum, time, dur, completed)
          }
          onUpdateSettings={handleUpdateSettings}
          onUnlockWithAd={async (epNum) => {
            if (window.onUnlockWithAd) {
              await window.onUnlockWithAd({ dramaId: activePlayerDrama.id, episodeNumber: epNum });
            } else {
              await recordUnlock(activePlayerDrama.id, epNum, 'ad');
              addToast(`Episode ${epNum} unlocked!`, 'success');
            }
          }}
          onUsePass={(epNum) => handleUseFreePass(activePlayerDrama.id, epNum)}
          onUnlockPack={() => handleUnlockPack(activePlayerDrama)}
          onAddComment={(epNum, text) => handleAddComment(activePlayerDrama.id, epNum, text)}
          onToggleCommentLike={handleToggleCommentLike}
          onToast={addToast}
        />
      )}
    </div>
  );
}

export default App;
