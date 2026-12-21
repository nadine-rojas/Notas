import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanTrackTitle,
  isSupportedAudioFile,
  formatAudioTime,
  sortTracksChronologically,
  resolveNextTrackIndex,
  resolveTrackStateAfterDelete,
} from './musicHelpers';

test('cleanTrackTitle strips audio extensions cleanly', () => {
  assert.equal(cleanTrackTitle('Lofi Rain.mp3'), 'Lofi Rain');
  assert.equal(cleanTrackTitle('Cafeteria_Bossa.WAV'), 'Cafeteria_Bossa');
  assert.equal(cleanTrackTitle('noche.estrellada.m4a'), 'noche.estrellada');
  assert.equal(cleanTrackTitle('ambiente.ogg'), 'ambiente');
  assert.equal(cleanTrackTitle('  mi cancion  .MP3  '), 'mi cancion');
  assert.equal(cleanTrackTitle('.mp3'), 'Sin título');
});

test('isSupportedAudioFile validates extensions and audio MIME types', () => {
  assert.equal(isSupportedAudioFile({ name: 'song.mp3', type: '' }), true);
  assert.equal(isSupportedAudioFile({ name: 'song.WAV', type: '' }), true);
  assert.equal(isSupportedAudioFile({ name: 'song.ogg', type: '' }), true);
  assert.equal(isSupportedAudioFile({ name: 'song.m4a', type: '' }), true);
  assert.equal(isSupportedAudioFile({ name: 'track.unknown', type: 'audio/mpeg' }), true);
  assert.equal(isSupportedAudioFile({ name: 'notes.pdf', type: 'application/pdf' }), false);
  assert.equal(isSupportedAudioFile({ name: 'photo.png', type: 'image/png' }), false);
});

test('formatAudioTime handles valid, zero, negative, and NaN durations', () => {
  assert.equal(formatAudioTime(0), '0:00');
  assert.equal(formatAudioTime(-5), '0:00');
  assert.equal(formatAudioTime(Number.NaN), '0:00');
  assert.equal(formatAudioTime(Number.POSITIVE_INFINITY), '0:00');
  assert.equal(formatAudioTime(9.8), '0:09');
  assert.equal(formatAudioTime(125), '2:05');
});

test('sortTracksChronologically orders playlist reliably by upload timestamp then id', () => {
  const sorted = sortTracksChronologically([
    { id: 'c', uploadedAt: '2026-12-21T10:00:02.000Z' },
    { id: 'b', uploadedAt: '2026-12-21T10:00:01.000Z' },
    { id: 'a', uploadedAt: '2026-12-21T10:00:01.000Z' },
  ]);
  assert.deepEqual(sorted.map((t) => t.id), ['a', 'b', 'c']);
});

test('resolveNextTrackIndex wraps continuously in both directions', () => {
  assert.equal(resolveNextTrackIndex(0, 0, 'next'), -1);
  assert.equal(resolveNextTrackIndex(0, 3, 'next'), 1);
  assert.equal(resolveNextTrackIndex(2, 3, 'next'), 0);
  assert.equal(resolveNextTrackIndex(0, 3, 'prev'), 2);
  assert.equal(resolveNextTrackIndex(2, 3, 'prev'), 1);
  assert.equal(resolveNextTrackIndex(-1, 3, 'next'), 0);
});

test('resolveTrackStateAfterDelete updates active selection cleanly', () => {
  const items = [{ id: '1' }, { id: '2' }, { id: '3' }];

  // Deleting a non-current track preserves active track
  assert.deepEqual(resolveTrackStateAfterDelete(items, '2', '3'), {
    nextTracks: [{ id: '1' }, { id: '2' }],
    nextCurrentId: '2',
    wasCurrentDeleted: false,
  });

  // Deleting current middle track moves to same index (next track)
  assert.deepEqual(resolveTrackStateAfterDelete(items, '2', '2'), {
    nextTracks: [{ id: '1' }, { id: '3' }],
    nextCurrentId: '3',
    wasCurrentDeleted: true,
  });

  // Deleting the last track while active steps back
  assert.deepEqual(resolveTrackStateAfterDelete(items, '3', '3'), {
    nextTracks: [{ id: '1' }, { id: '2' }],
    nextCurrentId: '2',
    wasCurrentDeleted: true,
  });

  // Deleting the only remaining track clears active selection
  assert.deepEqual(resolveTrackStateAfterDelete([{ id: '1' }], '1', '1'), {
    nextTracks: [],
    nextCurrentId: null,
    wasCurrentDeleted: true,
  });
});
