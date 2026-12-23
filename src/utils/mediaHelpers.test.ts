import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isGifFile,
  isSupportedStickerFile,
  isSupportedVideoFile,
  isGifStickerSource,
  cleanMediaTitle,
  clampVideoWidth,
  formatFileSize,
  isVideoKeyStillReferenced,
} from './mediaHelpers';

test('isGifFile detects GIFs by MIME type or extension', () => {
  assert.equal(isGifFile({ name: 'sparkle.gif', type: '' }), true);
  assert.equal(isGifFile({ name: 'SPARKLE.GIF', type: '' }), true);
  assert.equal(isGifFile({ name: 'blob', type: 'image/gif' }), true);
  assert.equal(isGifFile({ name: 'photo.png', type: 'image/png' }), false);
  assert.equal(isGifFile({ name: 'video.mp4', type: 'video/mp4' }), false);
});

test('isSupportedStickerFile accepts GIF and standard image formats', () => {
  assert.equal(isSupportedStickerFile({ name: 'cat.gif', type: 'image/gif' }), true);
  assert.equal(isSupportedStickerFile({ name: 'star.png', type: '' }), true);
  assert.equal(isSupportedStickerFile({ name: 'heart.webp', type: '' }), true);
  assert.equal(isSupportedStickerFile({ name: 'doodle.svg', type: '' }), true);
  assert.equal(isSupportedStickerFile({ name: 'clip.mp4', type: 'video/mp4' }), false);
  assert.equal(isSupportedStickerFile({ name: 'doc.pdf', type: 'application/pdf' }), false);
});

test('isSupportedVideoFile accepts mp4, webm, mov, and video MIME types', () => {
  assert.equal(isSupportedVideoFile({ name: 'vlog.mp4', type: '' }), true);
  assert.equal(isSupportedVideoFile({ name: 'loop.WEBM', type: '' }), true);
  assert.equal(isSupportedVideoFile({ name: 'iphone.mov', type: '' }), true);
  assert.equal(isSupportedVideoFile({ name: 'clip.bin', type: 'video/quicktime' }), true);
  assert.equal(isSupportedVideoFile({ name: 'cat.gif', type: 'image/gif' }), false);
  assert.equal(isSupportedVideoFile({ name: 'song.mp3', type: 'audio/mpeg' }), false);
});

test('isGifStickerSource checks metadata flags, MIME type, and legacy data URLs', () => {
  assert.equal(isGifStickerSource({ isGif: true }), true);
  assert.equal(isGifStickerSource({ mimeType: 'image/gif' }), true);
  assert.equal(isGifStickerSource({}, 'data:image/gif;base64,R0lGODlh'), true);
  assert.equal(isGifStickerSource({ mimeType: 'image/png' }, 'blob:http://localhost/123'), false);
});

test('cleanMediaTitle removes extensions and enforces fallback and max length', () => {
  assert.equal(cleanMediaTitle('Atardecer_Lofi.mp4'), 'Atardecer_Lofi');
  assert.equal(cleanMediaTitle('mi.clip.mov'), 'mi.clip');
  assert.equal(cleanMediaTitle('.gif', 'Sticker'), 'Sticker');
  assert.equal(cleanMediaTitle('a'.repeat(50), 'Video', 20).length, 20);
});

test('clampVideoWidth clamps safely inside bounds', () => {
  assert.equal(clampVideoWidth(100), 180);
  assert.equal(clampVideoWidth(260), 260);
  assert.equal(clampVideoWidth(999), 480);
  assert.equal(clampVideoWidth(Number.NaN), 260);
});

test('formatFileSize formats KB and MB cleanly', () => {
  assert.equal(formatFileSize(0), '');
  assert.equal(formatFileSize(512), '1 KB');
  assert.equal(formatFileSize(20480), '20 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB');
});

test('isVideoKeyStillReferenced checks other notes accurately', () => {
  const notes = [
    { id: 'n1', videos: [{ videoKey: 'vid-1' }] },
    { id: 'n2', videos: [{ videoKey: 'vid-2' }] },
  ];
  assert.equal(isVideoKeyStillReferenced(notes, 'vid-1', 'n1'), false);
  assert.equal(isVideoKeyStillReferenced(notes, 'vid-1', 'n2'), true);
  assert.equal(isVideoKeyStillReferenced(notes, 'vid-9'), false);
});
