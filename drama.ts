export type Category =
  | 'All'
  | 'Romance'
  | 'Revenge'
  | 'CEO'
  | 'Fantasy'
  | 'Thriller'
  | 'Dubbed';

export type TabKey = 'home' | 'trending' | 'mylist' | 'profile' | 'admin';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5 | 2;
export type VideoQuality = 'Auto' | '1080p' | '720p' | '480p';

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface Episode {
  id: string;
  drama_id: string;
  episode_number: number;
  title: string;
  duration: number; // seconds
  telegram_file_id: string;
  stream_url: string;
  is_locked: boolean;
  likes_count: number;
  views_label?: string;
  captions?: CaptionCue[];
}

export interface Drama {
  id: string;
  title: string;
  poster_url: string;
  banner_url?: string;
  genre: Exclude<Category, 'All' | 'Dubbed'>;
  tags: string[];
  description: string;
  rating: number;
  year: number;
  views: string;
  free_episode_count: number;
  is_featured?: boolean;
  is_trending?: boolean;
  is_new_drop?: boolean;
  is_binge_5?: boolean;
  is_editors_pick?: boolean;
  is_dubbed?: boolean;
  episodes: Episode[];
}

export interface WatchProgress {
  dramaId: string;
  episodeNumber: number;
  currentTime: number;
  duration: number;
  updatedAt: number;
  watchedEpisodes: number[];
}

export interface EpisodeUnlock {
  dramaId: string;
  episodeNumber: number;
  method: 'ad' | 'pass' | 'pack' | 'external';
  unlockedAt: number;
}

export interface DramaComment {
  id: string;
  dramaId: string;
  episodeNumber: number;
  author: string;
  avatarColor: string;
  text: string;
  likes: number;
  likedByMe?: boolean;
  createdAt: string;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastCheckInDate: string | null; // YYYY-MM-DD
  freeUnlockPasses: number;
  totalMinutesWatched: number;
}

export interface UserSettings {
  lowDataMode: boolean;
  autoPlayNext: boolean;
  captionsEnabled: boolean;
  preferredQuality: VideoQuality;
  preferredSpeed: PlaybackSpeed;
  simulateStreamError: boolean;
  muted: boolean;
}

export interface UnlockAdPayload {
  dramaId: string;
  episodeNumber: number;
}

export interface SyncLogEntry {
  id: string;
  action: string;
  status: 'local' | 'synced' | 'fallback';
  timestamp: number;
}

declare global {
  interface Window {
    onUnlockWithAd?: (payload: UnlockAdPayload) => Promise<boolean> | boolean | void;
    __ALIYAN_SUPABASE_CONFIG__?: {
      SUPABASE_URL: string;
      SUPABASE_ANON_KEY: string;
    };
  }
}
