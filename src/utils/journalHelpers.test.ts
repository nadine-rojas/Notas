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
  getMonthIndexFromIso,
  applyMonthToIsoDate,
  computeMonthlyMoodSummary,
  validateBackupPayload,
  clampFloatingWidgetPos,
} from './journalHelpers';
import type { AppState, JournalNote, Notebook } from '../types';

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

test('getMonthIndexFromIso and applyMonthToIsoDate sync month tabs accurately without timezone drift', () => {
  assert.equal(getMonthIndexFromIso('2026-11-23'), 10);
  assert.equal(getMonthIndexFromIso('2026-01-01'), 0);
  assert.equal(getMonthIndexFromIso('2026-12-31'), 11);
  assert.equal(getMonthIndexFromIso('invalid'), null);
  assert.equal(applyMonthToIsoDate('2026-01-31', 1), '2026-02-28');
  assert.equal(applyMonthToIsoDate('2026-03-15', 10), '2026-11-15');
});

test('computeMonthlyMoodSummary counts moods for visible month with dailyMoods priority', () => {
  const dailyMoods = {
    '2026-11-01': 'happy',
    '2026-11-02': 'happy',
    '2026-11-03': 'excited',
    '2026-10-20': 'sad', // different month, ignored
  };
  const notes = [
    mockNote({ id: 'n1', date: '2026-11-01', mood: 'stressed' }), // dailyMoods wins
    mockNote({ id: 'n2', date: '2026-11-05', mood: 'calm' }), // counted from note
    mockNote({ id: 'n3', date: '2026-11-06', mood: 'happy' }),
  ];

  const summary = computeMonthlyMoodSummary(2026, 10, dailyMoods, notes);
  assert.equal(summary.totalDays, 5);
  assert.deepEqual(summary.counts, [
    { mood: 'happy', count: 3 },
    { mood: 'excited', count: 1 },
    { mood: 'calm', count: 1 },
  ]);

  const emptySummary = computeMonthlyMoodSummary(2026, 5, dailyMoods, notes);
  assert.equal(emptySummary.totalDays, 0);
  assert.deepEqual(emptySummary.counts, []);
});

test('validateBackupPayload rejects malformed JSON and merges valid backup safely', () => {
  const fallback: AppState = {
    notebooks: [],
    notes: [],
    stickyNotes: [],
    resources: [],
    customTemplates: [],
    quickLists: [],
    customFonts: [],
    customStickerIds: [],
    savedPhotos: [],
    settings: {
      userName: '',
      petName: 'Yuzu',
      musicUrl: '',
      dailyMoods: {},
      avatarUrl: '',
      darkMode: false,
      theme: 'peach-cream',
      unlockedThemes: ['peach-cream'],
      gems: 0,
      streakDays: 0,
      patternHash: null,
      lastCheckInDate: '',
      spellCheckEnabled: false,
      ownedPetItems: [],
      equippedHat: null,
      equippedGlasses: null,
      equippedPlant: null,
      equippedWindow: null,
    },
  };

  assert.equal(validateBackupPayload(null, fallback).valid, false);
  assert.equal(validateBackupPayload({ foo: 'bar' }, fallback).valid, false);
  assert.equal(validateBackupPayload({ notebooks: [], notes: [] }, fallback).valid, false);

  const ok = validateBackupPayload(
    {
      notebooks: [mockNb({ id: 'nb1', title: 'Diario' })],
      notes: [mockNote({ id: 'n1', title: 'Hoy' })],
      settings: { userName: 'Sofi', gems: 42, ownedPetItems: ['hat-beret'], equippedHat: 'hat-beret' },
    },
    fallback
  );
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.state.settings.userName, 'Sofi');
    assert.equal(ok.state.settings.gems, 42);
    assert.deepEqual(ok.state.settings.ownedPetItems, ['hat-beret']);
    assert.equal(ok.state.settings.equippedHat, 'hat-beret');
    assert.equal(ok.state.settings.spellCheckEnabled, false);
  }
});

test('clampFloatingWidgetPos keeps circular music button inside viewport bounds', () => {
  assert.deepEqual(clampFloatingWidgetPos(-20, 999, 52, 52, 390, 844, 12), { x: 12, y: 780 });
  assert.deepEqual(clampFloatingWidgetPos(450, 200, 52, 52, 390, 844, 12), { x: 326, y: 200 });
});


