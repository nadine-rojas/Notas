export type PaperType = 'lined' | 'grid' | 'dot' | 'blank';
export type MoodId = 'happy' | 'excited' | 'calm' | 'tired' | 'sad' | 'stressed';
export type ThemeId = 'peach-cream' | 'lavender' | 'matcha' | 'sakura' | 'y2k-sky';
export type AppView = 'home' | 'editor' | 'calendar' | 'themes' | 'profile';

export interface Notebook {
  id: string;
  title: string;
  coverImage?: string;
  coverImageKey?: string; // IndexedDB key in 'covers' store
  coverColor: string;
  spineColor: string;
  claspColor: string;
  coverCrop?: string;
  isNew?: boolean;
  isLocked?: boolean;
  createdAt: string;
  order: number;
}

export interface PlacedSticker {
  id: string;
  kind: 'emoji' | 'svg' | 'image' | 'phrase';
  src?: string;
  stickerAssetId?: string; // IndexedDB key in 'stickers' store (avoids bloating localStorage with GIF/image bytes)
  isGif?: boolean;
  label: string;
  bg?: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  behindText?: boolean;
}

export interface PolaroidItem {
  id: string;
  imageId: string; // IndexedDB key or data URL fallback
  caption: string;
  dateLabel: string;
  x: number;
  y: number;
  rotation: number;
}

export interface TextBlock {
  id: string;
  text: string;
  x: number;
  y: number;
  bg: string;
}

export interface VoiceClip {
  id: string;
  title: string;
  durationSec: number;
  audioKey: string; // IndexedDB key
  createdAt: string;
}

export interface PageVideo {
  id: string;
  videoKey: string; // IndexedDB key in 'saved_videos'
  title: string;
  caption: string;
  mimeType: string;
  duration?: number;
  size?: number;
  x: number;
  y: number;
  width: number;
  rotation: number;
  behindText?: boolean;
  createdAt: string;
}

export interface SavedVideoRecord {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  duration: number;
  size: number;
  uploadedAt: string;
  blob: Blob;
}

export interface CustomStickerMeta {
  id: string;
  label: string;
  isGif?: boolean;
  mimeType?: string;
}

export type WidgetType = 'focus' | 'reward' | 'music' | 'checklist' | 'weekdays';

export interface PageWidget {
  id: string;
  type: WidgetType;
  x: number;
  y: number;
  data: {
    minutes?: string;
    task?: string;
    reward?: string;
    songTitle?: string;
    artist?: string;
    audioUrl?: string;
    listTitle?: string;
    items?: { id: string; text: string; done: boolean }[];
    selectedDays?: number[]; // 0 = L .. 6 = D
  };
}

export interface JournalNote {
  id: string;
  notebookId: string;
  title: string;
  content: string;
  date: string; // YYYY-MM-DD
  monthIndex: number; // 0..11
  mood?: MoodId;
  paperType: PaperType;
  paperColor: string;
  paperBgKey?: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  isPinned?: boolean;
  isLocked?: boolean;
  stickers: PlacedSticker[];
  polaroids: PolaroidItem[];
  textBlocks: TextBlock[];
  widgets: PageWidget[];
  voiceClips: VoiceClip[];
  videos?: PageVideo[];
  drawingDataUrl?: string;
  templateId?: string;
  updatedAt: string;
}

export interface StickyNote {
  id: string;
  title: string;
  content: string;
  color: string;
  fontFamily: string;
  pinnedOnTop: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  zIndex: number;
}

export interface ResourceLink {
  id: string;
  title: string;
  url: string;
  category: string;
}

export interface CustomTemplate {
  id: string;
  name: string;
  paperType: PaperType;
  paperColor: string;
  fontFamily: string;
  starterContent: string;
  widgets: Omit<PageWidget, 'id'>[];
}

export interface QuickListItem {
  id: string;
  text: string;
  done: boolean;
  category: 'todo' | 'feeling' | 'need';
}

export interface CustomFontMeta {
  id: string;
  familyName: string;
  fileName: string;
}

export interface UserSettings {
  userName: string;
  petName: string;
  musicUrl: string;
  dailyMoods: Record<string, MoodId>; // ISO date -> mood logged directly from mascot or calendar
  avatarUrl: string;
  customAvatarKey?: string;
  darkMode: boolean;
  theme: ThemeId;
  unlockedThemes: ThemeId[];
  gems: number;
  streakDays: number;
  patternHash: string | null; // hashed 3x3 sequence
  lastCheckInDate: string;
  spellCheckEnabled?: boolean;
  ownedPetItems?: string[];
  equippedHat?: string | null;
  equippedGlasses?: string | null;
  equippedPlant?: string | null;
  equippedWindow?: string | null;
}

export interface SavedPhotoMeta {
  id: string;
  caption: string;
  dateLabel: string;
}

export interface SavedMusicMeta {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  duration: number;
  size: number;
  uploadedAt: string;
}

export interface SavedMusicRecord extends SavedMusicMeta {
  blob: Blob;
}

export interface AppState {
  notebooks: Notebook[];
  notes: JournalNote[];
  stickyNotes: StickyNote[];
  resources: ResourceLink[];
  customTemplates: CustomTemplate[];
  quickLists: QuickListItem[];
  customFonts: CustomFontMeta[];
  customStickerIds: CustomStickerMeta[];
  savedPhotos: SavedPhotoMeta[];
  settings: UserSettings;
}
