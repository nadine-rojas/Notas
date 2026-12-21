import type { SavedMusicMeta } from '../types';

const AUDIO_EXT_REGEX = /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i;
const SUPPORTED_EXT_REGEX = /\.(mp3|wav|ogg|m4a)$/i;

/**
 * Strips known audio file extensions (e.g. .mp3, .wav, .ogg, .m4a)
 * and trims surrounding whitespace for clean playlist display.
 */
export function cleanTrackTitle(fileName: string): string {
  const withoutExt = fileName.trim().replace(AUDIO_EXT_REGEX, '').trim();
  return withoutExt || 'Sin título';
}

/**
 * Checks whether a selected file is a supported audio format.
 */
export function isSupportedAudioFile(file: { name: string; type?: string }): boolean {
  if (SUPPORTED_EXT_REGEX.test(file.name.trim())) return true;
  if (file.type && file.type.toLowerCase().startsWith('audio/')) return true;
  return false;
}

/**
 * Formats seconds into mm:ss, returning '0:00' for invalid or non-positive values.
 */
export function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Formats an ISO upload timestamp into a compact Spanish date label.
 */
export function formatUploadDateEs(isoString: string): string {
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

/**
 * Sorts saved tracks consistently in playlist order (oldest uploaded first,
 * breaking ties deterministically by id).
 */
export function sortTracksChronologically<T extends Pick<SavedMusicMeta, 'id' | 'uploadedAt'>>(
  tracks: T[]
): T[] {
  return [...tracks].sort((a, b) => {
    const cmp = a.uploadedAt.localeCompare(b.uploadedAt);
    if (cmp !== 0) return cmp;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Wraps track index for continuous Previous / Next playlist playback.
 */
export function resolveNextTrackIndex(
  currentIdx: number,
  length: number,
  direction: 'next' | 'prev'
): number {
  if (length <= 0) return -1;
  if (currentIdx < 0 || currentIdx >= length) return 0;
  const delta = direction === 'next' ? 1 : -1;
  return (currentIdx + delta + length) % length;
}

/**
 * Computes the next library array and active track id after deleting a song.
 */
export function resolveTrackStateAfterDelete<T extends { id: string }>(
  tracks: T[],
  currentTrackId: string | null,
  deletedId: string
): { nextTracks: T[]; nextCurrentId: string | null; wasCurrentDeleted: boolean } {
  const deletedIdx = tracks.findIndex((t) => t.id === deletedId);
  if (deletedIdx === -1) {
    return { nextTracks: tracks, nextCurrentId: currentTrackId, wasCurrentDeleted: false };
  }
  const nextTracks = tracks.filter((t) => t.id !== deletedId);
  const wasCurrentDeleted = currentTrackId === deletedId;
  if (!wasCurrentDeleted) {
    return { nextTracks, nextCurrentId: currentTrackId, wasCurrentDeleted: false };
  }
  if (nextTracks.length === 0) {
    return { nextTracks, nextCurrentId: null, wasCurrentDeleted: true };
  }
  const fallbackIdx = Math.min(deletedIdx, nextTracks.length - 1);
  return {
    nextTracks,
    nextCurrentId: nextTracks[fallbackIdx].id,
    wasCurrentDeleted: true,
  };
}
