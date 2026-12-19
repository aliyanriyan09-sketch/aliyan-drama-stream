export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatResumeLabel(episodeNumber: number, currentTime: number): string {
  return `Ep ${episodeNumber} · ${formatTime(currentTime)}`;
}

export function formatCount(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function buildDeepLink(dramaId: string, episodeNumber: number): string {
  const url = new URL(window.location.href);
  url.searchParams.set('drama', dramaId);
  url.searchParams.set('ep', String(episodeNumber));
  return url.toString();
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildTelegramUploadTemplate(
  dramaTitle: string,
  dramaId: string,
  episodeNumber: number,
  episodeTitle: string,
  durationSeconds: number,
  isLocked: boolean
): string {
  return [
    `/upload`,
    `drama_id: ${dramaId}`,
    `drama_title: ${dramaTitle}`,
    `episode_number: ${episodeNumber}`,
    `title: ${episodeTitle}`,
    `duration: ${durationSeconds}`,
    `is_locked: ${isLocked}`,
    `# NOTE: Routed strictly via backend bot -> storage group`,
    `# ADMIN_USER_ID: 7824590578`,
    `# STORAGE_GROUP: -1005823783073`,
  ].join('\n');
}
