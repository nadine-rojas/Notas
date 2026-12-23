import { DEFAULT_AVATAR } from '../data/stickers';
import { AppState } from '../types';

export const STORAGE_KEY = 'momo_bujo_state_v2';

/**
 * Clean, empty initial state — zero preloaded notebooks, fake notes,
 * or fabricated stats so every user starts fresh.
 */
export function createSeedState(): AppState {
  return {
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
      avatarUrl: DEFAULT_AVATAR,
      customAvatarKey: undefined,
      darkMode: false,
      theme: 'peach-cream',
      unlockedThemes: ['peach-cream', 'sakura'],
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
}

export function loadPersistedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const seed = createSeedState();
    return {
      ...seed,
      ...parsed,
      settings: {
        ...seed.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createSeedState();
  }
}

export function savePersistedState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota safely without crashing the editor
  }
}
