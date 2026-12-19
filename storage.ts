import type { EpisodeUnlock, StreakState, UserSettings, WatchProgress } from '../types/drama';
const KEYS = { PROGRESS:'ads_progress_v2', UNLOCKS:'ads_unlocks_v2', MY_LIST:'ads_mylist_v2', LIKED_EPS:'ads_liked_eps_v2', STREAK:'ads_streak_v2', SETTINGS:'ads_settings_v2', ADMIN_AUTH:'ads_admin_unlocked_v2', ADMIN_KEY:'ads_admin_key_v2' };
function readJson<T>(key: string, fallback: T): T { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; } }
function writeJson<T>(key: string, value: T): void { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode/quota */ } }
export const loadProgress = (): Record<string, WatchProgress> => readJson(KEYS.PROGRESS, {});
export const saveProgress = (value: Record<string, WatchProgress>) => writeJson(KEYS.PROGRESS, value);
export const loadUnlocks = (): EpisodeUnlock[] => readJson(KEYS.UNLOCKS, []);
export const saveUnlocks = (value: EpisodeUnlock[]) => writeJson(KEYS.UNLOCKS, value);
export const loadMyList = (): string[] => readJson(KEYS.MY_LIST, []);
export const saveMyList = (value: string[]) => writeJson(KEYS.MY_LIST, value);
export const loadLikedEpisodes = (): string[] => readJson(KEYS.LIKED_EPS, []);
export const saveLikedEpisodes = (value: string[]) => writeJson(KEYS.LIKED_EPS, value);
export const DEFAULT_STREAK: StreakState = { currentStreak:0, longestStreak:0, lastCheckInDate:null, freeUnlockPasses:0, totalMinutesWatched:0 };
export const loadStreak = (): StreakState => readJson(KEYS.STREAK, DEFAULT_STREAK);
export const saveStreak = (value: StreakState) => writeJson(KEYS.STREAK, value);
export const DEFAULT_SETTINGS: UserSettings = { lowDataMode:false, autoPlayNext:true, captionsEnabled:true, preferredQuality:'Auto', preferredSpeed:1, simulateStreamError:false, muted:false };
export const loadSettings = (): UserSettings => ({ ...DEFAULT_SETTINGS, ...readJson<Partial<UserSettings>>(KEYS.SETTINGS, {}) });
export const saveSettings = (value: UserSettings) => writeJson(KEYS.SETTINGS, value);
export const loadAdminUnlocked = (): boolean => readJson(KEYS.ADMIN_AUTH, false);
export const saveAdminUnlocked = (value: boolean) => writeJson(KEYS.ADMIN_AUTH, value);
export const loadAdminKey = (): string => readJson(KEYS.ADMIN_KEY, '');
export const saveAdminKey = (value: string) => writeJson(KEYS.ADMIN_KEY, value);
