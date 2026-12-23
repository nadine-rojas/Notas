const SUPPORTED_VIDEO_EXTS = ['.mp4', '.webm', '.mov'];
const SUPPORTED_STICKER_EXTS = ['.gif', '.png', '.webp', '.jpg', '.jpeg', '.svg', '.avif'];

/**
 * Returns true if the uploaded file is an animated/static GIF by MIME type or extension.
 */
export function isGifFile(file: { name: string; type: string }): boolean {
  const mime = (file.type || '').trim().toLowerCase();
  if (mime === 'image/gif') return true;
  return file.name.trim().toLowerCase().endsWith('.gif');
}

/**
 * Returns true if the file is a supported sticker image format (including GIF).
 */
export function isSupportedStickerFile(file: { name: string; type: string }): boolean {
  const mime = (file.type || '').trim().toLowerCase();
  if (mime.startsWith('image/')) return true;
  const lower = file.name.trim().toLowerCase();
  return SUPPORTED_STICKER_EXTS.some((ext) => lower.endsWith(ext));
}

/**
 * Returns true if the file is a supported local video format (.mp4, .webm, .mov).
 */
export function isSupportedVideoFile(file: { name: string; type: string }): boolean {
  const mime = (file.type || '').trim().toLowerCase();
  if (mime === 'video/mp4' || mime === 'video/webm' || mime === 'video/quicktime' || mime.startsWith('video/')) {
    return true;
  }
  const lower = file.name.trim().toLowerCase();
  return SUPPORTED_VIDEO_EXTS.some((ext) => lower.endsWith(ext));
}

/**
 * Determines whether a stored sticker metadata/source should show the discreet GIF badge.
 */
export function isGifStickerSource(
  meta: { isGif?: boolean; mimeType?: string },
  resolvedUrl?: string
): boolean {
  if (meta.isGif) return true;
  if ((meta.mimeType || '').toLowerCase() === 'image/gif') return true;
  if (resolvedUrl && /^data:image\/gif[;,]/i.test(resolvedUrl)) return true;
  return false;
}

/**
 * Strips common media file extensions and trims cleanly for sticker/video labels.
 */
export function cleanMediaTitle(fileName: string, fallback = 'Sin título', maxLen = 40): string {
  const trimmed = fileName.trim();
  const stripped = trimmed.replace(/\.[^.]+$/, '').trim();
  const safe = stripped || fallback;
  return safe.length > maxLen ? safe.slice(0, maxLen).trim() : safe;
}

/**
 * Clamps a placed video card's pixel width to keep it readable inside the journal sheet.
 */
export function clampVideoWidth(width: number, min = 180, max = 480): number {
  if (!Number.isFinite(width)) return 260;
  return Math.round(Math.max(min, Math.min(max, width)));
}

/**
 * Formats byte size into a compact human-readable label (KB / MB).
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Returns true if a videoKey is referenced by any note other than excludeNoteId.
 */
export function isVideoKeyStillReferenced(
  notes: { id: string; videos?: { videoKey: string }[] }[],
  videoKey: string,
  excludeNoteId?: string
): boolean {
  return notes.some(
    (note) =>
      note.id !== excludeNoteId &&
      Array.isArray(note.videos) &&
      note.videos.some((v) => v.videoKey === videoKey)
  );
}
