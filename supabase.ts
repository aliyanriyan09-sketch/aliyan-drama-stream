import type { Drama, DramaComment, Episode, EpisodeUnlock, StreakState, WatchProgress } from '../types/drama';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const isSupabaseConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const isApiConfigured = () => Boolean(API_BASE_URL);
const userId = () => { const key = 'ads_user_id'; const current = localStorage.getItem(key); if (current) return current; const next = crypto.randomUUID(); localStorage.setItem(key, next); return next; };
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers: { 'Content-Type':'application/json', 'X-User-ID':userId(), ...(init?.headers || {}) } });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.status === 204 ? undefined as T : await res.json() as T;
}
export async function fetchCatalogFromSupabase(): Promise<Drama[] | null> { if (!isApiConfigured()) return []; try { return await request<Drama[]>('/api/catalog'); } catch { return null; } }
export async function syncWatchProgress(progress: WatchProgress): Promise<'synced'|'fallback'> { try { await request('/api/user/progress', { method:'POST', body:JSON.stringify(progress) }); return 'synced'; } catch { return 'fallback'; } }
export async function syncUnlock(unlock: EpisodeUnlock): Promise<'synced'|'fallback'> { try { await request('/api/unlock/ad', { method:'POST', body:JSON.stringify({ dramaId:unlock.dramaId, episodeNumber:unlock.episodeNumber, method:unlock.method }) }); return 'synced'; } catch { return 'fallback'; } }
export async function syncMyList(dramaIds: string[]): Promise<'synced'|'fallback'> { try { await request('/api/user/state', { method:'POST', body:JSON.stringify({ myList:dramaIds }) }); return 'synced'; } catch { return 'fallback'; } }
export async function syncComment(comment: DramaComment): Promise<'synced'|'fallback'> { try { await request(`/api/episodes/${encodeURIComponent(comment.dramaId)}-${comment.episodeNumber}/comments`, { method:'POST', body:JSON.stringify({ author:comment.author, text:comment.text }) }); return 'synced'; } catch { return 'fallback'; } }
export async function syncStreak(streak: StreakState): Promise<'synced'|'fallback'> { try { await request('/api/user/state', { method:'POST', body:JSON.stringify({ streak }) }); return 'synced'; } catch { return 'fallback'; } }
export async function fetchUserState(): Promise<{ progress: Record<string, WatchProgress>; unlocks: EpisodeUnlock[]; comments: DramaComment[]; myList: string[]; streak: StreakState } | null> { try { return await request('/api/user/state'); } catch { return null; } }
export async function fetchComments(episodeId: string): Promise<DramaComment[]> { try { return await request(`/api/episodes/${encodeURIComponent(episodeId)}/comments`); } catch { return []; } }
export const SUPABASE_SQL_PREVIEW = '';
export async function adminCreateOrUpdateDrama(drama: Drama, key: string): Promise<Drama> { return request<Drama>('/api/admin/dramas', { method:'POST', headers:{'X-Admin-Key':key}, body:JSON.stringify(drama) }); }
export async function adminDeleteDrama(id: string, key: string): Promise<void> { await request(`/api/admin/dramas/${encodeURIComponent(id)}`, { method:'DELETE', headers:{'X-Admin-Key':key} }); }
export async function adminCreateOrUpdateEpisode(dramaId: string, episode: Episode, key: string): Promise<Episode> { return request<Episode>(`/api/admin/dramas/${encodeURIComponent(dramaId)}/episodes`, { method:'POST', headers:{'X-Admin-Key':key}, body:JSON.stringify(episode) }); }
export async function adminDeleteEpisode(id: string, key: string): Promise<void> { await request(`/api/admin/episodes/${encodeURIComponent(id)}`, { method:'DELETE', headers:{'X-Admin-Key':key} }); }
export async function verifyAdminKey(key: string): Promise<boolean> { try { await request('/api/admin/verify', { headers:{'X-Admin-Key':key} }); return true; } catch { return false; } }
