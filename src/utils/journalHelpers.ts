import type { AppState, JournalNote, MoodId, Notebook } from '../types';

/**
 * Deterministic non-cryptographic digest for local 3x3 pattern sequences
 * (avoids storing the raw dot sequence directly in localStorage).
 */
export function hashPatternSequence(sequence: number[]): string {
  const raw = `momo-bujo::${sequence.join('-')}`;
  let h1 = 0xdeadbeef ^ raw.length;
  let h2 = 0x41c6ce57 ^ raw.length;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyPatternSequence(sequence: number[], storedHash: string | null): boolean {
  if (!storedHash || sequence.length < 3) return false;
  return hashPatternSequence(sequence) === storedHash;
}

export function isValidPattern(sequence: number[]): boolean {
  if (sequence.length < 4) return false;
  const unique = new Set(sequence);
  if (unique.size !== sequence.length) return false;
  return sequence.every((n) => Number.isInteger(n) && n >= 0 && n <= 8);
}

export function sanitizeExternalUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function countNotesInNotebook(notes: JournalNote[], notebookId: string): number {
  return notes.filter((n) => n.notebookId === notebookId).length;
}

export function filterNotesByQuery(notes: JournalNote[], query: string, onlyPinned = false): JournalNote[] {
  const q = query.trim().toLowerCase();
  return notes
    .filter((note) => {
      if (onlyPinned && !note.isPinned) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.date.includes(q)
      );
    })
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
      if (pinDiff !== 0) return pinDiff;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function sortNotebooks(
  notebooks: Notebook[],
  notes: JournalNote[],
  mode: 'manual' | 'recent' | 'title' | 'count'
): Notebook[] {
  const copy = [...notebooks];
  if (mode === 'title') {
    return copy.sort((a, b) => a.title.localeCompare(b.title, 'es'));
  }
  if (mode === 'count') {
    return copy.sort((a, b) => countNotesInNotebook(notes, b.id) - countNotesInNotebook(notes, a.id));
  }
  if (mode === 'recent') {
    return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  return copy.sort((a, b) => a.order - b.order);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDateEs(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function calculateStreakUpdate(lastDate: string, today: string, currentStreak: number): { streak: number; gemsBonus: number; checkedIn: boolean } {
  if (lastDate === today) {
    return { streak: currentStreak, gemsBonus: 0, checkedIn: false };
  }
  const prev = new Date(`${lastDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streak: currentStreak + 1, gemsBonus: 5, checkedIn: true };
  }
  return { streak: 1, gemsBonus: 3, checkedIn: true };
}

/**
 * Clamps a draggable item's top-left pixel coordinates against the full live
 * dimensions of the journal sheet (no fixed viewport/height cap).
 */
export function clampSheetPosition(
  rawX: number,
  rawY: number,
  sheetWidth: number,
  sheetHeight: number,
  itemWidth = 0,
  itemHeight = 0,
  padding = 8
): { x: number; y: number } {
  const minX = 4;
  const minY = 4;
  const maxX = Math.max(minX, Math.round(sheetWidth - itemWidth - padding));
  const maxY = Math.max(minY, Math.round(sheetHeight - itemHeight - padding));
  return {
    x: Math.round(Math.max(minX, Math.min(maxX, rawX))),
    y: Math.round(Math.max(minY, Math.min(maxY, rawY))),
  };
}

/**
 * Computes a vertical scroll step when dragging near the top or bottom edge
 * of the viewport (accounting for sticky header and bottom toolbar).
 */
export function computeAutoScrollDelta(
  pointerClientY: number,
  viewportHeight: number,
  topZone = 84,
  bottomZone = 92,
  maxSpeed = 18
): number {
  if (pointerClientY < topZone) {
    const ratio = Math.min(1, (topZone - pointerClientY) / topZone);
    return -Math.max(3, Math.round(ratio * maxSpeed));
  }
  const bottomStart = viewportHeight - bottomZone;
  if (pointerClientY > bottomStart) {
    const ratio = Math.min(1, (pointerClientY - bottomStart) / bottomZone);
    return Math.max(3, Math.round(ratio * maxSpeed));
  }
  return 0;
}

/**
 * Extracts a 0-based month index (0 = ENE .. 11 = DIC) from an ISO YYYY-MM-DD date
 * without timezone drift. Returns null if malformed.
 */
export function getMonthIndexFromIso(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const month = Number(match[2]);
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  return month - 1;
}

/**
 * Updates the month of an ISO date string (YYYY-MM-DD) while clamping the day
 * to the maximum days in the target month (e.g. Jan 31 -> Feb 28).
 */
export function applyMonthToIsoDate(isoDate: string, targetMonthIndex: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match || targetMonthIndex < 0 || targetMonthIndex > 11) return isoDate;
  const year = Number(match[1]);
  const day = Number(match[3]);
  const maxDay = new Date(year, targetMonthIndex + 1, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  return `${year}-${String(targetMonthIndex + 1).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
}

const KNOWN_MOODS: MoodId[] = ['happy', 'excited', 'calm', 'tired', 'sad', 'stressed'];

/**
 * Computes monthly mood statistics for the visible calendar month, matching
 * the exact day priority used by the calendar flowers (dailyMoods first, then note mood).
 */
export function computeMonthlyMoodSummary(
  year: number,
  month: number,
  dailyMoods: Record<string, MoodId | string>,
  notes: JournalNote[]
): { totalDays: number; counts: { mood: MoodId; count: number }[] } {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
  const notesByDate: Record<string, JournalNote[]> = {};
  for (const n of notes) {
    if (n.date && n.date.startsWith(prefix)) {
      if (!notesByDate[n.date]) notesByDate[n.date] = [];
      notesByDate[n.date].push(n);
    }
  }

  const allDates = new Set<string>();
  for (const iso of Object.keys(dailyMoods)) {
    if (iso.startsWith(prefix)) allDates.add(iso);
  }
  for (const iso of Object.keys(notesByDate)) {
    allDates.add(iso);
  }

  const tallies = new Map<MoodId, number>();
  for (const iso of allDates) {
    const rawMood = dailyMoods[iso] ?? notesByDate[iso]?.[0]?.mood;
    const normalized = rawMood === 'sleepy' ? 'tired' : rawMood;
    if (normalized && KNOWN_MOODS.includes(normalized as MoodId)) {
      const m = normalized as MoodId;
      tallies.set(m, (tallies.get(m) ?? 0) + 1);
    }
  }

  const counts = KNOWN_MOODS
    .filter((m) => (tallies.get(m) ?? 0) > 0)
    .map((m) => ({ mood: m, count: tallies.get(m) ?? 0 }))
    .sort((a, b) => b.count - a.count);

  const totalDays = counts.reduce((sum, item) => sum + item.count, 0);
  return { totalDays, counts };
}

/**
 * Validates and normalizes an imported JSON backup file against the app schema.
 */
export function validateBackupPayload(
  raw: unknown,
  fallbackState: AppState
): { valid: true; state: AppState } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'El archivo no contiene un respaldo JSON válido de Momo Bujo.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.notebooks) || !Array.isArray(obj.notes)) {
    return {
      valid: false,
      error: 'Faltan las listas de cuadernos o notas. Asegúrate de elegir un respaldo exportado desde Momo Bujo.',
    };
  }
  if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) {
    return {
      valid: false,
      error: 'El archivo no incluye la configuración del usuario válida.',
    };
  }

  const incomingSettings = obj.settings as Partial<AppState['settings']>;
  const safeArray = <T>(val: unknown, fallback: T[]): T[] => (Array.isArray(val) ? (val as T[]) : fallback);

  const merged: AppState = {
    notebooks: safeArray(obj.notebooks, []),
    notes: safeArray(obj.notes, []),
    stickyNotes: safeArray(obj.stickyNotes, fallbackState.stickyNotes),
    resources: safeArray(obj.resources, fallbackState.resources),
    customTemplates: safeArray(obj.customTemplates, fallbackState.customTemplates),
    quickLists: safeArray(obj.quickLists, fallbackState.quickLists),
    customFonts: safeArray(obj.customFonts, fallbackState.customFonts),
    customStickerIds: safeArray(obj.customStickerIds, fallbackState.customStickerIds),
    savedPhotos: safeArray(obj.savedPhotos, fallbackState.savedPhotos),
    settings: {
      ...fallbackState.settings,
      ...incomingSettings,
      dailyMoods:
        incomingSettings.dailyMoods && typeof incomingSettings.dailyMoods === 'object' && !Array.isArray(incomingSettings.dailyMoods)
          ? incomingSettings.dailyMoods
          : fallbackState.settings.dailyMoods,
      unlockedThemes: safeArray(incomingSettings.unlockedThemes, fallbackState.settings.unlockedThemes),
      ownedPetItems: safeArray(incomingSettings.ownedPetItems, fallbackState.settings.ownedPetItems ?? []),
      gems: Number.isFinite(Number(incomingSettings.gems)) ? Math.max(0, Math.floor(Number(incomingSettings.gems))) : 0,
      streakDays: Number.isFinite(Number(incomingSettings.streakDays))
        ? Math.max(0, Math.floor(Number(incomingSettings.streakDays)))
        : 0,
      spellCheckEnabled: Boolean(incomingSettings.spellCheckEnabled),
    },
  };

  return { valid: true, state: merged };
}

/**
 * Clamps a draggable floating bubble/button safely inside the current viewport.
 */
export function clampFloatingWidgetPos(
  x: number,
  y: number,
  itemW: number,
  itemH: number,
  viewportW: number,
  viewportH: number,
  margin = 12
): { x: number; y: number } {
  const maxX = Math.max(margin, viewportW - itemW - margin);
  const maxY = Math.max(margin, viewportH - itemH - margin);
  return {
    x: Math.round(Math.max(margin, Math.min(maxX, x))),
    y: Math.round(Math.max(margin, Math.min(maxY, y))),
  };
}

