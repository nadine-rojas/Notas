import type { SavedMusicRecord, SavedVideoRecord } from '../types';

const DB_NAME = 'momo_bujo_assets_v1';
const DB_VERSION = 4;

export type AssetStoreName =
  | 'fonts'
  | 'stickers'
  | 'photos'
  | 'audio'
  | 'backgrounds'
  | 'covers'
  | 'avatars'
  | 'saved_music'
  | 'saved_videos';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const stores: AssetStoreName[] = [
        'fonts',
        'stickers',
        'photos',
        'audio',
        'backgrounds',
        'covers',
        'avatars',
        'saved_music',
        'saved_videos',
      ];
      for (const name of stores) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name);
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function idbSet<T>(store: AssetStoreName, key: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function idbGet<T>(store: AssetStoreName, key: string): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGetAll<T>(store: AssetStoreName): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function idbDelete(store: AssetStoreName, key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveMusicTrack(record: SavedMusicRecord): Promise<void> {
  await idbSet<SavedMusicRecord>('saved_music', record.id, record);
}

export async function getAllMusicTracks(): Promise<SavedMusicRecord[]> {
  return idbGetAll<SavedMusicRecord>('saved_music');
}

export async function updateMusicTrackDuration(id: string, duration: number): Promise<void> {
  if (!Number.isFinite(duration) || duration <= 0) return;
  const existing = await idbGet<SavedMusicRecord>('saved_music', id);
  if (!existing) return;
  await idbSet<SavedMusicRecord>('saved_music', id, { ...existing, duration });
}

export async function deleteMusicTrack(id: string): Promise<void> {
  await idbDelete('saved_music', id);
}

export async function saveVideoAsset(record: SavedVideoRecord): Promise<void> {
  await idbSet<SavedVideoRecord>('saved_videos', record.id, record);
}

export async function getVideoAsset(id: string): Promise<SavedVideoRecord | undefined> {
  return idbGet<SavedVideoRecord>('saved_videos', id);
}

export async function getAllVideoAssets(): Promise<SavedVideoRecord[]> {
  return idbGetAll<SavedVideoRecord>('saved_videos');
}

export async function deleteVideoAsset(id: string): Promise<void> {
  await idbDelete('saved_videos', id);
}

export async function registerUploadedFont(familyName: string, data: ArrayBuffer): Promise<void> {
  if (typeof FontFace === 'undefined') return;
  const face = new FontFace(familyName, data);
  await face.load();
  document.fonts.add(face);
}
