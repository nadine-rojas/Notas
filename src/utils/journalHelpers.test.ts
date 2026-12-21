import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPatternSequence,
  verifyPatternSequence,
  isValidPattern,
  sanitizeExternalUrl,
  filterNotesByQuery,
  sortNotebooks,
  calculateStreakUpdate,
  countNotesInNotebook,
  clampSheetPosition,
  computeAutoScrollDelta,
} from './journalHelpers';
import type { JournalNote, Notebook } from '../types';

const mockNote = (overrides: Partial<JournalNote>): JournalNote => ({
  id: 'n1',
  notebookId: 'nb1',
  title: 'Mi nota',
  content: 'Un día lindo con matcha',
  date: '2026-12-20',
  monthIndex: 11,
  paperType: 'lined',
  paperColor: '#fffdf7',
  fontFamily: 'Quicksand',
  fontSize: 16,
  textColor: '#4a3933',
  stickers: [],
  polaroids: [],
  textBlocks: [],
  widgets: [],
  voiceClips: [],
  updatedAt: '2026-12-20T10:00:00.000Z',
  ...overrides,
});

const mockNb = (overrides: Partial<Notebook>): Notebook => ({
  id: 'nb1',
  title: 'Alpha',
  coverColor: '#fff',
  spineColor: '#eee',
  claspColor: '#ddd',
  createdAt: '2026-12-01T00:00:00.000Z',
  order: 0,
  ...overrides,
});

test('pattern lock validates and verifies sequences reliably', () => {
  assert.equal(isValidPattern([0, 1, 2]), false); // too short
  assert.equal(isValidPattern([0, 1, 1, 2]), false); // duplicate dot
  assert.equal(isValidPattern([0, 1, 4, 7]), true);

  const hash = hashPatternSequence([0, 1, 4, 7]);
  assert.equal(verifyPatternSequence([0, 1, 4, 7], hash), true);
  assert.equal(verifyPatternSequence([0, 3, 4, 7], hash), false);
  assert.equal(verifyPatternSequence([0, 1, 4, 7], null), false);
});

test('sanitizeExternalUrl accepts http/https and rejects javascript URLs', () => {
  assert.equal(sanitizeExternalUrl('pinterest.com/bujo'), 'https://pinterest.com/bujo');
  assert.equal(sanitizeExternalUrl('https://youtube.com'), 'https://youtube.com/');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('   '), null);
});

test('filterNotesByQuery puts pinned notes first and matches title or content', () => {
  const notes = [
    mockNote({ id: '1', title: 'Café', content: 'Matcha latte', isPinned: false, updatedAt: '2026-12-20T12:00:00Z' }),
    mockNote({ id: '2', title: 'Ideas', content: 'Stickers matcha', isPinned: true, updatedAt: '2026-12-19T08:00:00Z' }),
    mockNote({ id: '3', title: 'Otro', content: 'Lluvia', isPinned: false, updatedAt: '2026-12-20T11:00:00Z' }),
  ];

  const matched = filterNotesByQuery(notes, 'matcha');
  assert.deepEqual(matched.map((n) => n.id), ['2', '1']);
  const pinnedOnly = filterNotesByQuery(notes, '', true);
  assert.deepEqual(pinnedOnly.map((n) => n.id), ['2']);
});

test('sortNotebooks sorts by title and note count', () => {
  const notebooks = [
    mockNb({ id: 'a', title: 'Zeta', order: 0 }),
    mockNb({ id: 'b', title: 'Beta', order: 1 }),
  ];
  const notes = [
    mockNote({ id: 'n1', notebookId: 'b' }),
    mockNote({ id: 'n2', notebookId: 'b' }),
    mockNote({ id: 'n3', notebookId: 'a' }),
  ];
  assert.equal(countNotesInNotebook(notes, 'b'), 2);
  assert.deepEqual(sortNotebooks(notebooks, notes, 'title').map((n) => n.id), ['b', 'a']);
  assert.deepEqual(sortNotebooks(notebooks, notes, 'count').map((n) => n.id), ['b', 'a']);
});

test('calculateStreakUpdate rewards consecutive days and prevents duplicate daily bonus', () => {
  assert.deepEqual(calculateStreakUpdate('2026-12-20', '2026-12-20', 4), {
    streak: 4,
    gemsBonus: 0,
    checkedIn: false,
  });
  assert.deepEqual(calculateStreakUpdate('2026-12-19', '2026-12-20', 4), {
    streak: 5,
    gemsBonus: 5,
    checkedIn: true,
  });
  assert.deepEqual(calculateStreakUpdate('2026-12-10', '2026-12-20', 4), {
    streak: 1,
    gemsBonus: 3,
    checkedIn: true,
  });
});

test('clampSheetPosition allows dragging to the full live height of a tall journal sheet', () => {
  // Tall 2600px sheet, 780px wide, 60x60 sticker
  assert.deepEqual(clampSheetPosition(320, 2100, 780, 2600, 60, 60, 8), {
    x: 320,
    y: 2100,
  });
  // Clamps neatly at bottom-right edge of the tall sheet
  assert.deepEqual(clampSheetPosition(900, 3000, 780, 2600, 60, 60, 8), {
    x: 712,
    y: 2532,
  });
  // Clamps neatly at top-left edge
  assert.deepEqual(clampSheetPosition(-40, -15, 780, 2600, 60, 60, 8), {
    x: 4,
    y: 4,
  });
});

test('computeAutoScrollDelta scrolls smoothly near top and bottom viewport edges', () => {
  assert.equal(computeAutoScrollDelta(450, 900), 0);
  assert.ok(computeAutoScrollDelta(20, 900) < 0);
  assert.ok(computeAutoScrollDelta(880, 900) > 0);
});

