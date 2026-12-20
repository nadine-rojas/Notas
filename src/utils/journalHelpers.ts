import type { JournalNote, Notebook } from '../types';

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
