import type { Episode } from '../types/drama';

/**
 * Resolves the primary backend Range-streaming endpoint (/api/stream/:fileId)
 * and provides graceful fallback to episode.stream_url.
 *
 * The backend proxy should respond with HTTP 206 Partial Content for Range requests.
 */
export function getApiStreamUrl(telegramFileId: string): string | null {
  const clean = telegramFileId?.trim();
  if (!clean) return null;
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
  return `${base}/api/stream/${encodeURIComponent(clean)}`;
}

export function getStreamCandidates(episode: Episode, simulateError = false): {
  primary: string | null;
  fallback: string | null;
} {
  if (simulateError) {
    return {
      primary: `/api/stream/unavailable-${encodeURIComponent(episode.id)}`,
      fallback: null,
    };
  }
  const hasRealProxy =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { __USE_BACKEND_STREAM_PROXY__?: boolean }).__USE_BACKEND_STREAM_PROXY__);

  const apiUrl = getApiStreamUrl(episode.telegram_file_id);
  const directUrl = episode.stream_url?.trim() || null;

  // In frontend-only deployments without /api/stream server running,
  // try direct stream_url cleanly first unless backend proxy flag is enabled,
  // while exposing apiUrl for display and Range verification.
  if (hasRealProxy && apiUrl) {
    return { primary: apiUrl, fallback: directUrl };
  }

  return {
    primary: directUrl || apiUrl,
    fallback: apiUrl && apiUrl !== directUrl ? apiUrl : null,
  };
}

/**
 * Probe whether a stream URL responds with HTTP 206 Range support or 200 OK.
 */
export async function probeStreamEndpoint(url: string): Promise<{
  ok: boolean;
  status: number;
  supportsRange: boolean;
}> {
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-1' },
    });
    const contentType = res.headers.get('content-type') || '';
    const isHtmlFallback = contentType.includes('text/html');
    if (isHtmlFallback) {
      return { ok: false, status: res.status, supportsRange: false };
    }
    return {
      ok: res.ok || res.status === 206,
      status: res.status,
      supportsRange: res.status === 206 || res.headers.get('accept-ranges') === 'bytes',
    };
  } catch {
    return { ok: false, status: 0, supportsRange: false };
  }
}

/**
 * Adjusts poster URL parameters when Low-Data Mode is active.
 */
export function resolvePosterUrl(url: string, lowDataMode: boolean): string {
  if (!url) return '';
  if (!lowDataMode) return url;
  // For external URLs supporting width query params, downscale gracefully
  if (/^https?:\/\//.test(url) && !url.includes('w=')) {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}w=360&q=55&auto=format`;
  }
  return url;
}
