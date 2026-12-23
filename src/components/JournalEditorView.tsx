import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Pin,
  Lock,
  Unlock,
  Trash2,
  FileImage,
  FileDown,
  RotateCcw,
  Plus,
  Image as ImageIcon,
  Type,
  PenTool,
  Palette,
  Mic,
  Square,
  PanelLeft,
  PanelRight,
  Upload,
  Link2,
  ExternalLink,
  X,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Eraser,
  BookOpen,
  Sparkles,
  LayoutTemplate,
  FolderHeart,
  StickyNote as StickyIcon,
  Sun,
  Moon,
  MoreVertical,
  Music,
  SendToBack,
  BringToFront,
  Film,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  AppState,
  CustomFontMeta,
  CustomStickerMeta,
  CustomTemplate,
  JournalNote,
  MoodId,
  Notebook,
  PageVideo,
  PaperType,
  PlacedSticker,
  PolaroidItem,
  ResourceLink,
  SavedPhotoMeta,
  SavedVideoRecord,
  WidgetType,
} from '../types';
import {
  BUILTIN_FONTS,
  BUILTIN_TEMPLATES,
  CUSTOM_STICKERS,
  MONTHS_ES,
  MOOD_OPTIONS,
  normalizeMoodId,
} from '../data/stickers';
import {
  deleteVideoAsset,
  getVideoAsset,
  idbDelete,
  idbGet,
  idbSet,
  registerUploadedFont,
  saveVideoAsset,
} from '../utils/indexedDb';
import {
  applyMonthToIsoDate,
  clampSheetPosition,
  computeAutoScrollDelta,
  formatShortDateEs,
  getMonthIndexFromIso,
  sanitizeExternalUrl,
} from '../utils/journalHelpers';
import {
  clampVideoWidth,
  cleanMediaTitle,
  formatFileSize,
  isGifFile,
  isGifStickerSource,
  isSupportedStickerFile,
  isSupportedVideoFile,
  isVideoKeyStillReferenced,
} from '../utils/mediaHelpers';
import { CitrusMascot } from './CitrusMascot';
import { StickerVisual } from './StickerVisual';
import { ColorWheelPicker } from './ColorWheelPicker';
import { EditorWidgetCard } from './EditorWidgetCard';

interface JournalEditorViewProps {
  state: AppState;
  notebook: Notebook;
  notebookNotes: JournalNote[];
  activeNote: JournalNote;
  onBack: () => void;
  onSelectNote: (noteId: string) => void;
  onCreatePage: () => void;
  onUpdateNote: (noteId: string, patch: Partial<JournalNote>) => void;
  onDeleteNote: (noteId: string) => void;
  onAddCustomFont: (meta: CustomFontMeta) => void;
  onAddCustomStickers: (items: CustomStickerMeta[]) => void;
  onAddPhotoMeta: (meta: SavedPhotoMeta) => void;
  onSaveTemplate: (tpl: CustomTemplate) => void;
  onAddResource: (res: ResourceLink) => void;
  onDeleteResource: (id: string) => void;
  onCycleTheme: () => void;
  onOpenPhotoBooth: () => void;
  onOpenSticky: () => void;
  onOpenMusic: () => void;
  onRequestPatternSetup: () => void;
  onToggleDarkMode: () => void;
}

type LeftTab = 'style' | 'templates' | 'resources';
type RightTab = 'stickers' | 'widgets';

export const JournalEditorView: React.FC<JournalEditorViewProps> = ({
  state,
  notebook,
  notebookNotes,
  activeNote,
  onBack,
  onSelectNote,
  onCreatePage,
  onUpdateNote,
  onDeleteNote,
  onAddCustomFont,
  onAddCustomStickers,
  onAddPhotoMeta,
  onSaveTemplate,
  onAddResource,
  onDeleteResource,
  onCycleTheme,
  onOpenPhotoBooth,
  onOpenSticky,
  onOpenMusic,
  onRequestPatternSetup,
  onToggleDarkMode,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const drawingActiveRef = useRef(false);
  const activeNoteRef = useRef(activeNote);
  activeNoteRef.current = activeNote;
  const onUpdateNoteRef = useRef(onUpdateNote);
  onUpdateNoteRef.current = onUpdateNote;

  const lastPointerRef = useRef<{ clientX: number; clientY: number }>({ clientX: 0, clientY: 0 });
  const autoScrollRafRef = useRef<number | null>(null);
  const dragRef = useRef<{
    type: 'sticker' | 'polaroid' | 'textblock' | 'widget' | 'video';
    id: string;
    grabOffsetX: number;
    grabOffsetY: number;
    itemWidth: number;
    itemHeight: number;
  } | null>(null);

  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [swapPanels, setSwapPanels] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>('style');
  const [rightTab, setRightTab] = useState<RightTab>('stickers');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<null | 'style' | 'templates' | 'stickers' | 'resources' | 'widgets'>(null);

  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [drawMode, setDrawMode] = useState(false);
  const [brushColor, setBrushColor] = useState('#d97a96');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);

  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordStartRef = useRef<number>(0);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [voiceError, setVoiceError] = useState('');

  const [paperBgUrl, setPaperBgUrl] = useState<string | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [customStickerUrls, setCustomStickerUrls] = useState<Record<string, string>>({});
  const [customStickerGifs, setCustomStickerGifs] = useState<Record<string, boolean>>({});
  const [videoUrls, setVideoUrls] = useState<Record<string, string>>({});
  const [videoLoadingKeys, setVideoLoadingKeys] = useState<Record<string, boolean>>({});
  const stickerBlobCacheRef = useRef<Map<string, string>>(new Map());
  const videoBlobCacheRef = useRef<Map<string, string>>(new Map());

  const [newResTitle, setNewResTitle] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [resError, setResError] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [exportStatus, setExportStatus] = useState('');

  const pageIndex = Math.max(0, notebookNotes.findIndex((n) => n.id === activeNote.id));

  // Auto-expand the main journal textarea without internal scrollbars or viewport jumps
  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const prevScrollY = window.scrollY;
    el.style.height = 'auto';
    el.style.height = `${Math.max(280, el.scrollHeight)}px`;
    if (window.scrollY !== prevScrollY) {
      window.scrollTo({ top: prevScrollY });
    }
  }, []);

  useLayoutEffect(() => {
    resizeTextarea();
  }, [activeNote.id, activeNote.content, activeNote.fontSize, activeNote.fontFamily, resizeTextarea]);

  useEffect(() => {
    const onResize = () => resizeTextarea();
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) {
      document.fonts.ready.then(resizeTextarea).catch(() => {});
    }
    return () => window.removeEventListener('resize', onResize);
  }, [resizeTextarea]);

  // Clear sticker/video selection when switching note pages
  useEffect(() => {
    setSelectedStickerId(null);
    setSelectedVideoId(null);
  }, [activeNote.id]);

  // Revoke any created blob object URLs on unmount to avoid memory leaks
  useEffect(() => {
    const stickerCache = stickerBlobCacheRef.current;
    const videoCache = videoBlobCacheRef.current;
    return () => {
      stickerCache.forEach((url) => URL.revokeObjectURL(url));
      stickerCache.clear();
      videoCache.forEach((url) => URL.revokeObjectURL(url));
      videoCache.clear();
    };
  }, []);

  // Delete currently selected sticker helper (persisted immediately via onUpdateNote)
  const deleteSticker = useCallback(
    (stickerId: string) => {
      onUpdateNote(activeNote.id, {
        stickers: activeNote.stickers.filter((x) => x.id !== stickerId),
      });
      setSelectedStickerId((cur) => (cur === stickerId ? null : cur));
    },
    [activeNote.id, activeNote.stickers, onUpdateNote]
  );

  // Delete currently selected video card (and remove IndexedDB blob if no other note references it)
  const deleteVideo = useCallback(
    (video: PageVideo) => {
      const nextVideos = (activeNote.videos ?? []).filter((x) => x.id !== video.id);
      onUpdateNote(activeNote.id, { videos: nextVideos });
      setSelectedVideoId((cur) => (cur === video.id ? null : cur));

      const stillOnThisNote = nextVideos.some((x) => x.videoKey === video.videoKey);
      const stillOnOtherNote = isVideoKeyStillReferenced(state.notes, video.videoKey, activeNote.id);
      if (!stillOnThisNote && !stillOnOtherNote) {
        const cached = videoBlobCacheRef.current.get(video.videoKey);
        if (cached) {
          URL.revokeObjectURL(cached);
          videoBlobCacheRef.current.delete(video.videoKey);
        }
        setVideoUrls((prev) => {
          const copy = { ...prev };
          delete copy[video.videoKey];
          return copy;
        });
        deleteVideoAsset(video.videoKey).catch(() => {});
      }
    },
    [activeNote.id, activeNote.videos, onUpdateNote, state.notes]
  );

  // Support Delete / Suprimir / Backspace keyboard deletion for selected sticker or video
  useEffect(() => {
    if (!selectedStickerId && !selectedVideoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditingText) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (selectedStickerId) {
          deleteSticker(selectedStickerId);
        } else if (selectedVideoId) {
          const targetVid = (activeNote.videos ?? []).find((v) => v.id === selectedVideoId);
          if (targetVid) deleteVideo(targetVid);
        }
      } else if (e.key === 'Escape') {
        setSelectedStickerId(null);
        setSelectedVideoId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStickerId, selectedVideoId, deleteSticker, deleteVideo, activeNote.videos]);

  // Load IndexedDB assets (custom bg, polaroids, audio, videos)
  useEffect(() => {
    let alive = true;
    const loadAssets = async () => {
      if (activeNote.paperBgKey) {
        const bg = await idbGet<string>('backgrounds', activeNote.paperBgKey);
        if (alive) setPaperBgUrl(bg || null);
      } else if (alive) {
        setPaperBgUrl(null);
      }

      const nextPhotos: Record<string, string> = {};
      for (const pol of activeNote.polaroids) {
        const data = await idbGet<string>('photos', pol.imageId);
        if (data) nextPhotos[pol.imageId] = data;
      }
      if (alive) setPhotoUrls((prev) => ({ ...prev, ...nextPhotos }));

      const nextAudio: Record<string, string> = {};
      for (const clip of activeNote.voiceClips) {
        const blob = await idbGet<Blob>('audio', clip.audioKey);
        if (blob) nextAudio[clip.audioKey] = URL.createObjectURL(blob);
      }
      if (alive) setAudioUrls((prev) => ({ ...prev, ...nextAudio }));

      const noteVideos = activeNote.videos ?? [];
      if (noteVideos.length > 0) {
        const loadingPatch: Record<string, boolean> = {};
        const loadedUrls: Record<string, string> = {};
        for (const vid of noteVideos) {
          if (videoBlobCacheRef.current.has(vid.videoKey)) {
            loadedUrls[vid.videoKey] = videoBlobCacheRef.current.get(vid.videoKey)!;
            continue;
          }
          loadingPatch[vid.videoKey] = true;
        }
        if (alive && Object.keys(loadingPatch).length > 0) {
          setVideoLoadingKeys((prev) => ({ ...prev, ...loadingPatch }));
        }
        for (const vid of noteVideos) {
          if (videoBlobCacheRef.current.has(vid.videoKey)) continue;
          try {
            const record = await getVideoAsset(vid.videoKey);
            if (record?.blob instanceof Blob) {
              const url = URL.createObjectURL(record.blob);
              videoBlobCacheRef.current.set(vid.videoKey, url);
              loadedUrls[vid.videoKey] = url;
            }
          } finally {
            if (alive) {
              setVideoLoadingKeys((prev) => {
                if (!prev[vid.videoKey]) return prev;
                const copy = { ...prev };
                delete copy[vid.videoKey];
                return copy;
              });
            }
          }
        }
        if (alive && Object.keys(loadedUrls).length > 0) {
          setVideoUrls((prev) => ({ ...prev, ...loadedUrls }));
        }
      }
    };
    loadAssets();
    return () => {
      alive = false;
    };
  }, [
    activeNote.id,
    activeNote.paperBgKey,
    activeNote.polaroids.length,
    activeNote.voiceClips.length,
    activeNote.videos?.length,
  ]);

  // Hydrate custom stickers (both raw Blobs for animated GIFs/new uploads and legacy data URLs)
  const noteStickerAssetIdsKey = activeNote.stickers
    .map((s) => s.stickerAssetId)
    .filter(Boolean)
    .join(',');

  useEffect(() => {
    let alive = true;
    const loadStickers = async () => {
      const ids = new Set<string>(state.customStickerIds.map((s) => s.id));
      for (const s of activeNote.stickers) {
        if (s.stickerAssetId) ids.add(s.stickerAssetId);
      }
      const nextUrls: Record<string, string> = {};
      const nextGifs: Record<string, boolean> = {};

      for (const id of ids) {
        const meta = state.customStickerIds.find((m) => m.id === id);
        if (meta?.isGif || meta?.mimeType === 'image/gif') {
          nextGifs[id] = true;
        }
        if (stickerBlobCacheRef.current.has(id)) {
          nextUrls[id] = stickerBlobCacheRef.current.get(id)!;
          continue;
        }
        const data = await idbGet<Blob | string>('stickers', id);
        if (data instanceof Blob) {
          const url = URL.createObjectURL(data);
          stickerBlobCacheRef.current.set(id, url);
          nextUrls[id] = url;
          if (data.type === 'image/gif') nextGifs[id] = true;
        } else if (typeof data === 'string') {
          nextUrls[id] = data;
          if (/^data:image\/gif[;,]/i.test(data)) nextGifs[id] = true;
        }
      }
      if (alive) {
        setCustomStickerUrls((prev) => ({ ...prev, ...nextUrls }));
        setCustomStickerGifs((prev) => ({ ...prev, ...nextGifs }));
      }
    };
    loadStickers();
    return () => {
      alive = false;
    };
  }, [state.customStickerIds, noteStickerAssetIdsKey]);

  // Restore canvas drawing whenever active note changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (activeNote.drawingDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = activeNote.drawingDataUrl;
    }
  }, [activeNote.id, activeNote.drawingDataUrl]);

  // --- Drawing Handlers ---
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDrawStart = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingActiveRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = isEraser ? brushSize * 3 : brushSize;
    ctx.globalCompositeOperation = isEraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = brushColor;
  };

  const handleDrawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode || !drawingActiveRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleDrawEnd = () => {
    if (!drawingActiveRef.current) return;
    drawingActiveRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    onUpdateNote(activeNote.id, { drawingDataUrl: canvas.toDataURL('image/png') });
  };

  const clearDrawing = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    onUpdateNote(activeNote.id, { drawingDataUrl: undefined });
  };

  // --- Full-sheet pixel-accurate draggable items with viewport edge auto-scroll ---
  const applyDraggedPosition = useCallback((clientX: number, clientY: number) => {
    const d = dragRef.current;
    const sheetEl = sheetRef.current;
    if (!d || !sheetEl) return;

    const sheetRect = sheetEl.getBoundingClientRect();
    const sheetWidth = sheetEl.offsetWidth || sheetRect.width;
    const sheetHeight = Math.max(sheetEl.offsetHeight, sheetEl.scrollHeight);

    const rawX = clientX - sheetRect.left - d.grabOffsetX;
    const rawY = clientY - sheetRect.top - d.grabOffsetY;
    const { x: nx, y: ny } = clampSheetPosition(
      rawX,
      rawY,
      sheetWidth,
      sheetHeight,
      d.itemWidth,
      d.itemHeight,
      8
    );

    const note = activeNoteRef.current;
    const update = onUpdateNoteRef.current;
    if (d.type === 'sticker') {
      update(note.id, {
        stickers: note.stickers.map((s) => (s.id === d.id ? { ...s, x: nx, y: ny } : s)),
      });
    } else if (d.type === 'polaroid') {
      update(note.id, {
        polaroids: note.polaroids.map((p) => (p.id === d.id ? { ...p, x: nx, y: ny } : p)),
      });
    } else if (d.type === 'textblock') {
      update(note.id, {
        textBlocks: note.textBlocks.map((t) => (t.id === d.id ? { ...t, x: nx, y: ny } : t)),
      });
    } else if (d.type === 'video') {
      update(note.id, {
        videos: (note.videos ?? []).map((v) => (v.id === d.id ? { ...v, x: nx, y: ny } : v)),
      });
    } else {
      update(note.id, {
        widgets: note.widgets.map((w) => (w.id === d.id ? { ...w, x: nx, y: ny } : w)),
      });
    }
  }, []);

  const stopAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const handleWindowPointerMove = useCallback(
    (e: PointerEvent) => {
      if (!dragRef.current) return;
      lastPointerRef.current = { clientX: e.clientX, clientY: e.clientY };
      applyDraggedPosition(e.clientX, e.clientY);
    },
    [applyDraggedPosition]
  );

  const endItemDrag = useCallback(() => {
    dragRef.current = null;
    stopAutoScroll();
    window.removeEventListener('pointermove', handleWindowPointerMove);
    window.removeEventListener('pointerup', endItemDrag);
    window.removeEventListener('pointercancel', endItemDrag);
  }, [handleWindowPointerMove, stopAutoScroll]);

  const startAutoScrollLoop = useCallback(() => {
    if (autoScrollRafRef.current !== null) return;
    const step = () => {
      if (!dragRef.current) {
        autoScrollRafRef.current = null;
        return;
      }
      const { clientX, clientY } = lastPointerRef.current;
      const deltaY = computeAutoScrollDelta(clientY, window.innerHeight);
      if (deltaY !== 0) {
        const before = window.scrollY;
        window.scrollBy(0, deltaY);
        if (window.scrollY !== before) {
          applyDraggedPosition(clientX, clientY);
        }
      }
      autoScrollRafRef.current = requestAnimationFrame(step);
    };
    autoScrollRafRef.current = requestAnimationFrame(step);
  }, [applyDraggedPosition]);

  useEffect(() => {
    return () => {
      stopAutoScroll();
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', endItemDrag);
      window.removeEventListener('pointercancel', endItemDrag);
    };
  }, [stopAutoScroll, handleWindowPointerMove, endItemDrag]);

  const startItemDrag = (
    e: React.PointerEvent,
    type: 'sticker' | 'polaroid' | 'textblock' | 'widget' | 'video',
    id: string,
    origX: number,
    origY: number,
    measureEl?: HTMLElement | null
  ) => {
    if ((e.target as HTMLElement).closest('button, textarea, input, video')) return;
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;

    e.stopPropagation();
    const targetEl = measureEl ?? (e.currentTarget as HTMLElement);
    const sheetRect = sheetEl.getBoundingClientRect();

    const itemWidth = targetEl.offsetWidth || 64;
    const itemHeight = targetEl.offsetHeight || 64;

    dragRef.current = {
      type,
      id,
      grabOffsetX: e.clientX - sheetRect.left - origX,
      grabOffsetY: e.clientY - sheetRect.top - origY,
      itemWidth,
      itemHeight,
    };
    lastPointerRef.current = { clientX: e.clientX, clientY: e.clientY };

    if (type === 'sticker') {
      setSelectedStickerId(id);
      setSelectedVideoId(null);
    } else if (type === 'video') {
      setSelectedVideoId(id);
      setSelectedStickerId(null);
    }

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    window.addEventListener('pointerup', endItemDrag);
    window.addEventListener('pointercancel', endItemDrag);
    startAutoScrollLoop();
  };

  // Compute a comfortable pixel spawn Y inside the visible viewport area of the sheet
  const getVisibleSpawnY = (fallbackY: number, itemHeight = 80) => {
    const sheetEl = sheetRef.current;
    if (!sheetEl) return fallbackY;
    const rect = sheetEl.getBoundingClientRect();
    const sheetHeight = Math.max(sheetEl.offsetHeight, sheetEl.scrollHeight);
    const visibleTop = Math.max(12, 96 - rect.top);
    const visibleBottom = Math.min(sheetHeight - itemHeight - 12, window.innerHeight - 110 - rect.top);
    if (visibleBottom > visibleTop) {
      const center = visibleTop + (visibleBottom - visibleTop) * 0.35;
      return Math.round(Math.max(12, Math.min(sheetHeight - itemHeight - 12, center)));
    }
    return Math.round(Math.max(12, Math.min(Math.max(12, sheetHeight - itemHeight - 12), fallbackY)));
  };

  // --- Custom Font Upload (FontFace + IndexedDB) ---
  const handleFontUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const cleanName = file.name.replace(/\.(ttf|otf|woff2?)$/i, '').replace(/[^a-zA-Z0-9 _-]/g, '') || 'MiFuente';
      const familyName = `Momo_${cleanName.replace(/\s+/g, '_')}`;
      const id = `font-${Date.now()}`;
      await idbSet('fonts', id, buffer);
      await registerUploadedFont(familyName, buffer);
      onAddCustomFont({ id, familyName, fileName: file.name });
      onUpdateNote(activeNote.id, { fontFamily: `"${familyName}", sans-serif` });
    } catch {
      setExportStatus('No se pudo cargar la fuente.');
      setTimeout(() => setExportStatus(''), 2500);
    }
    e.target.value = '';
  };

  // --- Custom Paper Background Upload ---
  const handlePaperBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const key = `bg-${Date.now()}`;
      await idbSet('backgrounds', key, dataUrl);
      setPaperBgUrl(dataUrl);
      onUpdateNote(activeNote.id, { paperBgKey: key });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // --- Upload Multiple Custom Stickers in Batch (.gif / .png / .webp / .jpg / .svg) ---
  // Saves original Blob directly into IndexedDB without touching <canvas>, preserving GIF animation!
  const handleStickerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter((file) => isSupportedStickerFile(file));
    if (validFiles.length === 0) {
      setExportStatus('Selecciona imágenes o GIFs válidos (.gif, .png, .webp, .jpg).');
      setTimeout(() => setExportStatus(''), 2800);
      return;
    }

    const baseTs = Date.now();
    const loaded = validFiles.map((file, index) => {
      const id = `cst-${baseTs}-${index}-${Math.random().toString(36).slice(2, 6)}`;
      const label = cleanMediaTitle(file.name, `Sticker ${index + 1}`, 22);
      const isGif = isGifFile(file);
      const mimeType = file.type || (isGif ? 'image/gif' : 'image/png');
      return { id, label, isGif, mimeType, file };
    });

    try {
      await Promise.all(loaded.map((item) => idbSet('stickers', item.id, item.file)));
    } catch {
      setExportStatus('No se pudieron guardar los stickers. Verifica el espacio disponible.');
      setTimeout(() => setExportStatus(''), 3000);
      return;
    }

    const newUrlMap: Record<string, string> = {};
    const newGifMap: Record<string, boolean> = {};
    const newMetas: CustomStickerMeta[] = [];
    for (const item of loaded) {
      const objectUrl = URL.createObjectURL(item.file);
      stickerBlobCacheRef.current.set(item.id, objectUrl);
      newUrlMap[item.id] = objectUrl;
      if (item.isGif) newGifMap[item.id] = true;
      newMetas.push({
        id: item.id,
        label: item.label,
        isGif: item.isGif,
        mimeType: item.mimeType,
      });
    }

    setCustomStickerUrls((prev) => ({ ...prev, ...newUrlMap }));
    setCustomStickerGifs((prev) => ({ ...prev, ...newGifMap }));
    onAddCustomStickers(newMetas);

    if (loaded.length === 1) {
      addSticker({
        kind: 'image',
        label: loaded[0].label,
        stickerAssetId: loaded[0].id,
        isGif: loaded[0].isGif,
      });
    } else {
      const gifCount = loaded.filter((i) => i.isGif).length;
      setExportStatus(
        gifCount > 0
          ? `¡${loaded.length} stickers guardados (${gifCount} GIF animado)!`
          : `¡${loaded.length} stickers guardados en tu galería!`
      );
      setTimeout(() => setExportStatus(''), 2800);
    }
  };

  const addSticker = (preset: {
    kind: PlacedSticker['kind'];
    label: string;
    src?: string;
    stickerAssetId?: string;
    isGif?: boolean;
    bg?: string;
  }) => {
    const newSt: PlacedSticker = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind: preset.kind,
      label: preset.label,
      src: preset.stickerAssetId ? undefined : preset.src,
      stickerAssetId: preset.stickerAssetId,
      isGif: preset.isGif,
      bg: preset.bg,
      x: 180 + Math.round(Math.random() * 140),
      y: getVisibleSpawnY(140, 64) + Math.round(Math.random() * 60),
      scale: 1,
      rotation: Math.round((Math.random() - 0.5) * 14),
    };
    onUpdateNote(activeNote.id, { stickers: [...activeNote.stickers, newSt] });
    setSelectedStickerId(newSt.id);
    setSelectedVideoId(null);
    setMobileSheet(null);
  };

  // --- Probe video duration cleanly without blocking upload ---
  const probeVideoDuration = (file: Blob): Promise<number> =>
    new Promise((resolve) => {
      const tempUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      let done = false;
      const finish = (dur: number) => {
        if (done) return;
        done = true;
        URL.revokeObjectURL(tempUrl);
        resolve(Number.isFinite(dur) && dur > 0 ? dur : 0);
      };
      const timer = setTimeout(() => finish(0), 1800);
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        clearTimeout(timer);
        finish(video.duration);
      };
      video.onerror = () => {
        clearTimeout(timer);
        finish(0);
      };
      video.src = tempUrl;
    });

  // --- Upload local video (.mp4 / .webm / .mov) permanently into IndexedDB 'saved_videos' ---
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isSupportedVideoFile(file)) {
      setExportStatus('Selecciona un video compatible (.mp4, .webm o .mov).');
      setTimeout(() => setExportStatus(''), 3000);
      return;
    }

    const baseTs = Date.now();
    const videoKey = `vid-${baseTs}-${Math.random().toString(36).slice(2, 6)}`;
    const title = cleanMediaTitle(file.name, 'Mi video', 36);
    const mimeType = file.type || 'video/mp4';

    try {
      const duration = await probeVideoDuration(file);
      const record: SavedVideoRecord = {
        id: videoKey,
        title,
        fileName: file.name,
        mimeType,
        duration,
        size: file.size,
        uploadedAt: new Date(baseTs).toISOString(),
        blob: file,
      };
      await saveVideoAsset(record);

      const objectUrl = URL.createObjectURL(file);
      videoBlobCacheRef.current.set(videoKey, objectUrl);
      setVideoUrls((prev) => ({ ...prev, [videoKey]: objectUrl }));

      const newVideo: PageVideo = {
        id: `pvid-${baseTs}-${Math.random().toString(36).slice(2, 5)}`,
        videoKey,
        title,
        caption: title,
        mimeType,
        duration,
        size: file.size,
        x: 40 + Math.round(Math.random() * 60),
        y: getVisibleSpawnY(220, 220),
        width: 260,
        rotation: 0,
        createdAt: new Date(baseTs).toISOString(),
      };

      onUpdateNote(activeNote.id, { videos: [...(activeNote.videos ?? []), newVideo] });
      setSelectedVideoId(newVideo.id);
      setSelectedStickerId(null);
      setExportStatus('Video guardado en tu cuaderno');
      setTimeout(() => setExportStatus(''), 2400);
    } catch {
      setExportStatus('No se pudo guardar el video. Verifica el espacio disponible.');
      setTimeout(() => setExportStatus(''), 3200);
    }
  };

  // --- Quick Polaroid Image Upload from toolbar ---
  const handleQuickImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const imageId = `photo-${Date.now()}`;
      await idbSet('photos', imageId, dataUrl);
      const dateLabel = formatShortDateEs(activeNote.date);
      onAddPhotoMeta({ id: imageId, caption: 'Recuerdo', dateLabel });
      const newPol: PolaroidItem = {
        id: `pol-${Date.now()}`,
        imageId,
        caption: 'Recuerdo bonito',
        dateLabel,
        x: 60 + Math.round(Math.random() * 100),
        y: getVisibleSpawnY(260, 180),
        rotation: Math.round((Math.random() - 0.5) * 10),
      };
      setPhotoUrls((prev) => ({ ...prev, [imageId]: dataUrl }));
      onUpdateNote(activeNote.id, { polaroids: [...activeNote.polaroids, newPol] });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // --- Add dotted quote/text block ---
  const handleAddTextBlock = () => {
    const palette = ['#fff4d4', '#fce2ea', '#e7e1fa', '#e5f4ea'];
    const bg = palette[activeNote.textBlocks.length % palette.length];
    onUpdateNote(activeNote.id, {
      textBlocks: [
        ...activeNote.textBlocks,
        {
          id: `tb-${Date.now()}`,
          text: '“Un momento bonito para guardar...”',
          x: 48,
          y: getVisibleSpawnY(280, 96) + (activeNote.textBlocks.length % 3) * 24,
          bg,
        },
      ],
    });
  };

  // --- Insert internal widget ---
  const handleInsertWidget = (type: WidgetType) => {
    const defaultData: Record<WidgetType, Record<string, unknown>> = {
      focus: { minutes: '25', task: 'mi proyecto' },
      reward: { reward: 'Un té matcha y pausa' },
      music: { songTitle: 'Strawberry Clouds', artist: 'Bujo Lo-Fi Club' },
      checklist: {
        listTitle: 'Cómo me siento',
        items: [{ id: `li-${Date.now()}`, text: 'Agradecida por hoy', done: false }],
      },
      weekdays: { selectedDays: [new Date().getDay() === 0 ? 6 : new Date().getDay() - 1] },
    };
    onUpdateNote(activeNote.id, {
      widgets: [
        ...activeNote.widgets,
        { id: `w-${Date.now()}`, type, x: 52, y: getVisibleSpawnY(260, 140), data: defaultData[type] },
      ],
    });
    setMobileSheet(null);
  };

  // --- Voice Recording via MediaRecorder ---
  const toggleRecording = async () => {
    setVoiceError('');
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recordStartRef.current = Date.now();
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const key = `voice-${Date.now()}`;
        await idbSet('audio', key, blob);
        const dur = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        setAudioUrls((prev) => ({ ...prev, [key]: URL.createObjectURL(blob) }));
        onUpdateNote(activeNote.id, {
          voiceClips: [
            ...activeNote.voiceClips,
            {
              id: `vc-${Date.now()}`,
              title: `Nota de voz ${activeNote.voiceClips.length + 1}`,
              durationSec: dur,
              audioKey: key,
              createdAt: new Date().toISOString(),
            },
          ],
        });
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);
    } catch {
      setVoiceError('Permite el acceso al micrófono para grabar notas de voz.');
    }
  };

  // --- Apply template & Save current design as template ---
  const applyTemplate = (tpl: {
    id: string;
    paperType: PaperType;
    paperColor: string;
    starterContent: string;
    widgets: { type: WidgetType; x: number; y: number; data: Record<string, unknown> }[];
  }) => {
    const confirmed = !activeNote.content.trim() || window.confirm('¿Aplicar esta plantilla? Se agregará su estructura a la página.');
    if (!confirmed) return;
    onUpdateNote(activeNote.id, {
      paperType: tpl.paperType,
      paperColor: tpl.paperColor,
      templateId: tpl.id,
      content: activeNote.content ? `${activeNote.content}\n\n${tpl.starterContent}` : tpl.starterContent,
      widgets: [
        ...activeNote.widgets,
        ...tpl.widgets.map((w, idx) => ({ ...w, id: `tw-${Date.now()}-${idx}` })),
      ],
    });
    setMobileSheet(null);
  };

  const handleSaveCurrentAsTemplate = () => {
    const name = templateName.trim() || `Diseño ${state.customTemplates.length + 1}`;
    onSaveTemplate({
      id: `ct-${Date.now()}`,
      name,
      paperType: activeNote.paperType,
      paperColor: activeNote.paperColor,
      fontFamily: activeNote.fontFamily,
      starterContent: activeNote.content.slice(0, 140),
      widgets: activeNote.widgets.map(({ type, x, y, data }) => ({ type, x, y, data })),
    });
    setTemplateName('');
    setExportStatus('Plantilla guardada');
    setTimeout(() => setExportStatus(''), 2000);
  };

  // --- Export to JPG / PDF ---
  const exportAsJpg = async () => {
    if (!sheetRef.current) return;
    setExportStatus('Generando JPG...');
    try {
      const canvas = await html2canvas(sheetRef.current, { scale: 2, useCORS: true, backgroundColor: activeNote.paperColor });
      const link = document.createElement('a');
      link.download = `${activeNote.title.replace(/\s+/g, '_') || 'nota'}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.92);
      link.click();
      setExportStatus('JPG descargado');
    } catch {
      setExportStatus('No se pudo exportar JPG');
    }
    setTimeout(() => setExportStatus(''), 2400);
  };

  const exportAsPdf = async () => {
    if (!sheetRef.current) return;
    setExportStatus('Generando PDF...');
    try {
      const canvas = await html2canvas(sheetRef.current, { scale: 2, useCORS: true, backgroundColor: activeNote.paperColor });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, Math.min(pdfHeight, pdf.internal.pageSize.getHeight()));
      pdf.save(`${activeNote.title.replace(/\s+/g, '_') || 'nota'}.pdf`);
      setExportStatus('PDF descargado');
    } catch {
      setExportStatus('No se pudo exportar PDF');
    }
    setTimeout(() => setExportStatus(''), 2400);
  };

  // --- Resource Cabinet form ---
  const handleAddResource = (e: React.FormEvent) => {
    e.preventDefault();
    const safe = sanitizeExternalUrl(newResUrl);
    if (!newResTitle.trim() || !safe) {
      setResError('Escribe un título y una URL válida (https://...).');
      return;
    }
    setResError('');
    onAddResource({
      id: `res-${Date.now()}`,
      title: newResTitle.trim(),
      url: safe,
      category: 'Favorito',
    });
    setNewResTitle('');
    setNewResUrl('');
  };

  const handleLockToggle = () => {
    if (!state.settings.patternHash) {
      onRequestPatternSetup();
      return;
    }
    onUpdateNote(activeNote.id, { isLocked: !activeNote.isLocked });
  };

  const paperClass =
    activeNote.paperType === 'grid'
      ? 'paper-grid'
      : activeNote.paperType === 'dot'
        ? 'paper-dot'
        : activeNote.paperType === 'blank'
          ? 'paper-blank'
          : 'paper-lined';

  const isPaperDark = (() => {
    const clean = activeNote.paperColor.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
    return (0.299 * r + 0.587 * g + 0.114 * b) < 140;
  })();

  const paperInk = isPaperDark ? '#f4ecf4' : '#4a3933';
  const paperInkMuted = isPaperDark ? '#cbbcd4' : '#7d645b';

  const allFontOptions = [
    ...BUILTIN_FONTS,
    ...state.customFonts.map((cf) => ({
      label: `${cf.fileName.replace(/\.[^.]+$/, '')} (Propia)`,
      family: `"${cf.familyName}", sans-serif`,
      vibe: 'Subida',
    })),
  ];

  // Reusable Panel Renderers for Desktop sidebars & Mobile drawer
  const renderStylePanel = () => (
    <div className="space-y-5">
      <div>
        <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">Tipo de hoja</h4>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'lined', label: 'Rayada' },
              { id: 'grid', label: 'Cuadriculada' },
              { id: 'dot', label: 'Punteada' },
              { id: 'blank', label: 'En blanco' },
            ] as { id: PaperType; label: string }[]
          ).map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => onUpdateNote(activeNote.id, { paperType: pt.id })}
              className={`rounded-xl px-3 py-2 text-xs font-semibold border transition cursor-pointer ${
                activeNote.paperType === pt.id
                  ? 'bg-[var(--bujo-accent)] text-white border-[var(--bujo-accent)]'
                  : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] border-transparent hover:border-[var(--bujo-border)]'
              }`}
            >
              {pt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">
          Color de página (Rueda de color)
        </h4>
        <ColorWheelPicker
          value={activeNote.paperColor}
          onChange={(hex) => onUpdateNote(activeNote.id, { paperColor: hex })}
        />
        <div className="mt-3 flex items-center gap-2">
          <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-xs font-semibold cursor-pointer hover:opacity-90">
            <Upload className="w-3.5 h-3.5" />
            <span>Imagen de fondo</span>
            <input type="file" accept="image/*" onChange={handlePaperBgUpload} className="hidden" />
          </label>
          {activeNote.paperBgKey && (
            <button
              type="button"
              onClick={async () => {
                if (activeNote.paperBgKey) await idbDelete('backgrounds', activeNote.paperBgKey);
                setPaperBgUrl(null);
                onUpdateNote(activeNote.id, { paperBgKey: undefined });
              }}
              className="rounded-xl px-2.5 py-2 text-xs text-[#b54762] hover:bg-[#fde8ee] cursor-pointer"
            >
              Quitar
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-[var(--bujo-border)]">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)]">Fuente y tamaño</h4>
          <span className="text-xs tabular-nums text-[var(--bujo-ink-muted)]">{activeNote.fontSize}px</span>
        </div>
        <select
          aria-label="Seleccionar fuente"
          value={activeNote.fontFamily}
          onChange={(e) => onUpdateNote(activeNote.id, { fontFamily: e.target.value })}
          className="w-full rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-sm text-[var(--bujo-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
        >
          {allFontOptions.map((f) => (
            <option key={f.label} value={f.family}>
              {f.label} — {f.vibe}
            </option>
          ))}
        </select>

        <input
          type="range"
          min={13}
          max={30}
          value={activeNote.fontSize}
          onChange={(e) => onUpdateNote(activeNote.id, { fontSize: Number(e.target.value) })}
          aria-label="Tamaño de fuente"
          className="w-full accent-[var(--bujo-accent-strong)]"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-[var(--bujo-ink-muted)]">Color de texto</span>
          <input
            type="color"
            value={activeNote.textColor}
            onChange={(e) => onUpdateNote(activeNote.id, { textColor: e.target.value })}
            aria-label="Color de texto"
            className="w-9 h-7 rounded-lg border border-[var(--bujo-border)] cursor-pointer bg-transparent"
          />
        </div>

        <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] border border-[var(--bujo-accent)]/35 px-3 py-2.5 text-xs font-semibold cursor-pointer hover:brightness-95 transition">
          <Upload className="w-3.5 h-3.5" />
          <span>Subir nueva fuente (.ttf/.otf/.woff)</span>
          <input type="file" accept=".ttf,.otf,.woff,.woff2" onChange={handleFontUpload} className="hidden" />
        </label>
      </div>
    </div>
  );

  const renderTemplatesPanel = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2">
        {BUILTIN_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => applyTemplate(tpl)}
            className="flex items-center gap-2.5 rounded-xl bg-[var(--bujo-surface-alt)] hover:bg-[var(--bujo-accent-soft)] px-3 py-2.5 text-left text-sm font-medium text-[var(--bujo-ink)] transition cursor-pointer"
          >
            <span className="text-lg">{tpl.emoji}</span>
            <span className="truncate">{tpl.name}</span>
          </button>
        ))}
      </div>

      {state.customTemplates.length > 0 && (
        <div className="pt-2 border-t border-[var(--bujo-border)] space-y-2">
          <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)]">Mis plantillas</h4>
          {state.customTemplates.map((ct) => (
            <button
              key={ct.id}
              type="button"
              onClick={() => applyTemplate(ct)}
              className="w-full rounded-xl bg-[#fff7dc] border border-[#e8cf7a] px-3 py-2 text-left text-xs font-semibold text-[#664e18] cursor-pointer hover:brightness-95"
            >
              ★ {ct.name}
            </button>
          ))}
        </div>
      )}

      <div className="pt-3 border-t border-[var(--bujo-border)] space-y-2">
        <input
          type="text"
          value={templateName}
          onChange={(e) => setTemplateName(e.target.value)}
          placeholder="Nombre de plantilla..."
          className="w-full rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-xs focus:outline-none"
        />
        <button
          type="button"
          onClick={handleSaveCurrentAsTemplate}
          className="w-full rounded-xl bg-[var(--bujo-accent)] text-white py-2 text-xs font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer"
        >
          Guardar diseño actual como plantilla
        </button>
      </div>
    </div>
  );

  const renderResourcesPanel = () => (
    <div className="space-y-4">
      <p className="text-xs text-[var(--bujo-ink-muted)] leading-relaxed">
        Guarda tus tableros de Pinterest, playlists Lo-Fi o webs de inspiración.
      </p>
      <ul className="space-y-2">
        {state.resources.map((res) => (
          <li
            key={res.id}
            className="rounded-xl bg-[var(--bujo-surface-alt)] p-2.5 flex items-center justify-between gap-2"
          >
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-w-0 flex-1 flex items-center gap-2 text-xs font-semibold text-[var(--bujo-ink)] hover:text-[var(--bujo-accent-strong)]"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{res.title}</span>
            </a>
            <button
              type="button"
              aria-label={`Eliminar recurso ${res.title}`}
              onClick={() => onDeleteResource(res.id)}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[#fde8ee] hover:text-[#b54762] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAddResource} className="pt-3 border-t border-[var(--bujo-border)] space-y-2">
        <input
          type="text"
          value={newResTitle}
          onChange={(e) => setNewResTitle(e.target.value)}
          placeholder="Título (ej. Playlist Lofi)"
          className="w-full rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-xs focus:outline-none"
        />
        <input
          type="text"
          value={newResUrl}
          onChange={(e) => setNewResUrl(e.target.value)}
          placeholder="https://..."
          className="w-full rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-xs focus:outline-none"
        />
        {resError && <p className="text-[11px] text-[#b54762]">{resError}</p>}
        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bujo-accent)] text-white py-2 text-xs font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer"
        >
          <Link2 className="w-3.5 h-3.5" />
          Añadir enlace
        </button>
      </form>
    </div>
  );

  const renderStickersPanel = () => (
    <div className="space-y-4">
      <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] py-2.5 px-3 text-xs font-semibold hover:opacity-90 cursor-pointer shadow-sm">
        <Plus className="w-4 h-4" />
        <span>Subir stickers o GIFs</span>
        <input
          type="file"
          accept="image/gif,image/png,image/webp,image/*"
          multiple
          onChange={handleStickerUpload}
          className="hidden"
        />
      </label>

      {state.customStickerIds.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2 flex items-center justify-between">
            <span>Mis stickers subidos</span>
            <span className="tabular-nums opacity-80">{state.customStickerIds.length}</span>
          </h4>
          <div className="grid grid-cols-3 gap-2">
            {state.customStickerIds.map((st) => {
              const src = customStickerUrls[st.id];
              if (!src) return null;
              const isGif = isGifStickerSource(st, src) || Boolean(customStickerGifs[st.id]);
              return (
                <button
                  key={st.id}
                  type="button"
                  data-testid="gallery-custom-sticker"
                  data-gif={isGif ? 'true' : 'false'}
                  onClick={() =>
                    addSticker({
                      kind: 'image',
                      label: st.label,
                      stickerAssetId: st.id,
                      isGif,
                    })
                  }
                  className="relative aspect-square rounded-xl bg-[var(--bujo-surface-alt)] p-1.5 flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer overflow-hidden"
                >
                  <img src={src} alt={st.label} className="w-full h-full object-contain" />
                  {isGif && (
                    <span
                      data-testid="gif-badge"
                      className="absolute bottom-1 right-1 rounded px-1 py-[1px] text-[9px] font-extrabold leading-tight tracking-wide bg-[#2a1b22]/80 text-white shadow-sm pointer-events-none"
                    >
                      GIF
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">Frases motivadoras</h4>
        <div className="flex flex-wrap gap-2">
          {CUSTOM_STICKERS.filter((s) => s.kind === 'phrase').map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => addSticker(st)}
              className="hover:scale-105 transition cursor-pointer"
            >
              <StickerVisual kind={st.kind} label={st.label} bg={st.bg} className="text-xs px-2.5 py-1" />
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">Stickers Cute</h4>
        <div className="grid grid-cols-4 gap-2">
          {CUSTOM_STICKERS.filter((s) => s.kind === 'svg').map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => addSticker(st)}
              className="flex items-center justify-center hover:scale-105 transition cursor-pointer"
            >
              <StickerVisual kind={st.kind} label={st.label} src={st.src} bg={st.bg} className="w-12 h-12" />
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">Doodles</h4>
        <div className="grid grid-cols-4 gap-2">
          {CUSTOM_STICKERS.filter((s) => s.kind === 'emoji').map((st) => (
            <button
              key={st.id}
              type="button"
              aria-label={`Agregar sticker ${st.label}`}
              onClick={() => addSticker(st)}
              className="h-11 rounded-xl bg-[var(--bujo-surface-alt)] hover:bg-[var(--bujo-accent-soft)] flex items-center justify-center text-2xl transition hover:scale-110 cursor-pointer"
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderWidgetsPanel = () => (
    <div className="space-y-2.5">
      <p className="text-xs text-[var(--bujo-ink-muted)] mb-2">
        Inserta tarjetas arrastrables directamente en tu hoja de diario.
      </p>
      {(
        [
          { type: 'focus', label: 'Tarjeta de enfoque (minutos)', emoji: '⏳' },
          { type: 'reward', label: 'Tarjeta de recompensa', emoji: '🎀' },
          { type: 'music', label: 'Mini reproductor Lo-Fi', emoji: '🎧' },
          { type: 'checklist', label: 'Lista personalizable', emoji: '☑️' },
          { type: 'weekdays', label: 'Selector de días (L–D)', emoji: '📅' },
        ] as { type: WidgetType; label: string; emoji: string }[]
      ).map((w) => (
        <button
          key={w.type}
          type="button"
          onClick={() => handleInsertWidget(w.type)}
          className="w-full flex items-center gap-2.5 rounded-xl bg-[var(--bujo-surface-alt)] hover:bg-[var(--bujo-accent-soft)] px-3 py-2.5 text-left text-xs font-semibold text-[var(--bujo-ink)] transition cursor-pointer"
        >
          <span className="text-base">{w.emoji}</span>
          <span>{w.label}</span>
        </button>
      ))}
    </div>
  );

  const leftSidebar = (
    <aside
      className={`hidden lg:flex flex-col fixed top-16 bottom-16 z-40 w-80 max-w-[90vw] rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-4 shadow-2xl overflow-y-auto ${
        swapPanels ? 'right-4' : 'left-4'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-sm font-bold text-[var(--bujo-ink)]">Personalizar hoja</span>
        <button
          type="button"
          aria-label="Cerrar panel de estilo"
          onClick={() => setLeftOpen(false)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bujo-surface-alt)] mb-4">
        <button
          type="button"
          onClick={() => setLeftTab('style')}
          className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer ${
            leftTab === 'style'
              ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
              : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          Estilo
        </button>
        <button
          type="button"
          onClick={() => setLeftTab('templates')}
          className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer ${
            leftTab === 'templates'
              ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
              : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          Plantillas
        </button>
        <button
          type="button"
          onClick={() => setLeftTab('resources')}
          className={`flex-1 rounded-lg py-1.5 text-[11px] font-semibold cursor-pointer ${
            leftTab === 'resources'
              ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
              : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          Recursos
        </button>
      </div>
      {leftTab === 'style' && renderStylePanel()}
      {leftTab === 'templates' && renderTemplatesPanel()}
      {leftTab === 'resources' && renderResourcesPanel()}
    </aside>
  );

  const rightSidebar = (
    <aside
      className={`hidden lg:flex flex-col fixed top-16 bottom-16 z-40 w-80 max-w-[90vw] rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-4 shadow-2xl overflow-y-auto ${
        swapPanels ? 'left-4' : 'right-4'
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="font-display text-sm font-bold text-[var(--bujo-ink)]">Stickers y widgets</span>
        <button
          type="button"
          aria-label="Cerrar panel de stickers"
          onClick={() => setRightOpen(false)}
          className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bujo-surface-alt)] mb-4">
        <button
          type="button"
          onClick={() => setRightTab('stickers')}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
            rightTab === 'stickers'
              ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
              : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          Stickers
        </button>
        <button
          type="button"
          onClick={() => setRightTab('widgets')}
          className={`flex-1 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
            rightTab === 'widgets'
              ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
              : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          Widgets
        </button>
      </div>
      {rightTab === 'stickers' && renderStickersPanel()}
      {rightTab === 'widgets' && renderWidgetsPanel()}
    </aside>
  );

  return (
    <div
      className="min-h-screen flex flex-col pb-28"
      onClick={() => {
        if (moreMenuOpen) setMoreMenuOpen(false);
      }}
    >
      {/* Top Editor Bar (Simplified & Calm) */}
      <header className="sticky top-0 z-40 bg-[var(--bujo-surface)]/92 backdrop-blur-md border-b border-[var(--bujo-border)] px-3 sm:px-5 py-2.5">
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-between gap-2">
          {/* Left: Back + Title */}
          <div className="contents sm:flex sm:items-center sm:gap-2 sm:min-w-0 sm:flex-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="Volver a la Estantería"
              className="order-1 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] hover:opacity-85 shrink-0 cursor-pointer min-h-[38px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Estantería</span>
            </button>
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => onUpdateNote(activeNote.id, { title: e.target.value })}
              aria-label="Título de la nota"
              className="order-4 w-full sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 font-display text-base sm:text-lg font-semibold text-[var(--bujo-ink)] bg-transparent focus:outline-none focus:bg-[var(--bujo-surface-alt)] rounded-lg px-2 py-1 truncate"
            />
          </div>

          {/* Center: Page Pagination */}
          <div className="order-2 sm:order-none flex items-center gap-1 bg-[var(--bujo-surface-alt)] rounded-xl px-1.5 py-1 text-xs font-semibold tabular-nums">
            <button
              type="button"
              aria-label="Página anterior"
              disabled={pageIndex <= 0}
              onClick={() => pageIndex > 0 && onSelectNote(notebookNotes[pageIndex - 1].id)}
              className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-35 hover:bg-[var(--bujo-surface-strong)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-1.5 whitespace-nowrap">
              Pág. {pageIndex + 1} de {notebookNotes.length}
            </span>
            <button
              type="button"
              aria-label="Página siguiente"
              disabled={pageIndex >= notebookNotes.length - 1}
              onClick={() => pageIndex < notebookNotes.length - 1 && onSelectNote(notebookNotes[pageIndex + 1].id)}
              className="w-7 h-7 rounded-lg flex items-center justify-center disabled:opacity-35 hover:bg-[var(--bujo-surface-strong)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Nueva página"
              aria-label="Crear nueva página"
              onClick={onCreatePage}
              className="w-7 h-7 rounded-lg bg-[var(--bujo-accent)] text-white flex items-center justify-center hover:bg-[var(--bujo-accent-strong)] cursor-pointer ml-0.5"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right: Essential Controls + Grouped Opciones Menu */}
          <div className="order-3 sm:order-none flex items-center gap-0.5 sm:gap-1 shrink-0 relative">
            <button
              type="button"
              title={state.settings.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={state.settings.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              onClick={onToggleDarkMode}
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)] cursor-pointer"
            >
              {state.settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              title={activeNote.isPinned ? 'Desfijar nota' : 'Fijar nota'}
              aria-label={activeNote.isPinned ? 'Desfijar nota' : 'Fijar nota'}
              onClick={() => onUpdateNote(activeNote.id, { isPinned: !activeNote.isPinned })}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                activeNote.isPinned
                  ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)]'
                  : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)]'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
            <button
              type="button"
              title="Bloquear con patrón"
              aria-label="Bloquear nota con patrón"
              onClick={handleLockToggle}
              className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                activeNote.isLocked
                  ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)]'
                  : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)]'
              }`}
            >
              {activeNote.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>

            <button
              type="button"
              title="Más opciones"
              aria-label="Más opciones"
              aria-expanded={moreMenuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMoreMenuOpen((v) => !v);
              }}
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {moreMenuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-11 z-50 w-56 rounded-2xl bg-[var(--bujo-surface-strong)] border border-[var(--bujo-border)] shadow-xl p-1.5 space-y-0.5 text-xs font-medium"
              >
                <button
                  type="button"
                  onClick={() => {
                    onOpenSticky();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  <StickyIcon className="w-4 h-4 text-[#d1a438]" />
                  <span>Abrir Sticky Note Y2K</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCycleTheme();
                    setMoreMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  <Palette className="w-4 h-4 text-[#8c6ec9]" />
                  <span>Cambiar acento pastel</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSwapPanels((s) => !s);
                    setMoreMenuOpen(false);
                  }}
                  className="hidden lg:flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[var(--bujo-ink-muted)]" />
                  <span>Intercambiar paneles</span>
                </button>
                <div className="my-1 border-t border-[var(--bujo-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    exportAsJpg();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  <FileImage className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
                  <span>Exportar a JPG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    exportAsPdf();
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-[#6c9bb8]" />
                  <span>Exportar a PDF</span>
                </button>
                <div className="my-1 border-t border-[var(--bujo-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onDeleteNote(activeNote.id);
                  }}
                  className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[#c45672] hover:bg-[#fde8ee] dark:hover:bg-[#3f2631] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar nota</span>
                </button>
              </div>
            )}
          </div>
        </div>
        {(exportStatus || voiceError) && (
          <div className="max-w-[1200px] mx-auto mt-1.5 text-xs font-semibold text-center text-[var(--bujo-accent-strong)]">
            {voiceError || exportStatus}
          </div>
        )}
      </header>

      {/* Desktop Backdrop when a slide-over drawer is open */}
      {(leftOpen || rightOpen) && (
        <div
          aria-hidden="true"
          onClick={() => {
            setLeftOpen(false);
            setRightOpen(false);
          }}
          className="hidden lg:block fixed inset-0 z-30 bg-black/15 backdrop-blur-[1px]"
        />
      )}

      {/* Main Bullet Journal Desk Workspace */}
      <div className="flex-1 w-full max-w-[1200px] mx-auto px-2 sm:px-5 pt-5 flex items-start justify-center">
        {swapPanels ? (rightOpen ? rightSidebar : null) : leftOpen ? leftSidebar : null}

        {/* Central Ring-Bound Journal Sheet + Right Month Tabs */}
        <main className="flex-1 max-w-[780px] min-w-0 flex items-stretch justify-center">
          <div
            ref={sheetRef}
            onClick={() => {
              setSelectedStickerId(null);
              setSelectedVideoId(null);
            }}
            style={{
              backgroundColor: activeNote.paperColor,
              backgroundImage: paperBgUrl ? `url(${paperBgUrl})` : undefined,
              backgroundSize: paperBgUrl ? 'cover' : undefined,
              backgroundPosition: 'center',
              color: paperInk,
              ['--bujo-paper-line' as string]: isPaperDark ? 'rgba(220, 204, 232, 0.16)' : 'rgba(130, 109, 100, 0.18)',
              ['--bujo-paper-dot' as string]: isPaperDark ? 'rgba(220, 204, 232, 0.28)' : 'rgba(130, 109, 100, 0.32)',
            }}
            className={`relative flex-1 min-h-[700px] rounded-l-md rounded-r-3xl border border-[var(--bujo-border)] notebook-paper-shadow pl-9 sm:pl-12 pr-4 sm:pr-7 py-6 overflow-hidden ${
              !paperBgUrl ? paperClass : ''
            }`}
          >
            {/* Left Binder Rings */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-6 left-1.5 sm:left-2.5 flex flex-col justify-between z-30"
            >
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="flex items-center">
                  <span className="w-5 sm:w-6 h-2.5 rounded-full bg-gradient-to-b from-[#d9cbc3] via-[#f6efeb] to-[#a8948a] border border-[#7c655a]/35 shadow-sm" />
                </div>
              ))}
            </div>

            {/* Subtle Margin Vertical Red Line for Lined Paper */}
            {activeNote.paperType === 'lined' && !paperBgUrl && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-10 sm:left-14 border-l border-[#e8a4b4]/45"
              />
            )}

            {/* Top Date Strip + Cute Mascot + Mood Tracker */}
            <div
              style={{ borderColor: isPaperDark ? 'rgba(203,188,212,0.28)' : 'rgba(125,100,91,0.28)' }}
              className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-dashed"
            >
              <div className="flex items-center gap-2.5">
                <CitrusMascot
                  mood={normalizeMoodId(activeNote.mood) ?? 'happy'}
                  size={62}
                  hatId={state.settings.equippedHat}
                  glassesId={state.settings.equippedGlasses}
                />
                <div>
                  <div
                    style={{ color: paperInkMuted }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <input
                      type="date"
                      value={activeNote.date}
                      onChange={(e) => {
                        const val = e.target.value;
                        const mIdx = getMonthIndexFromIso(val);
                        onUpdateNote(activeNote.id, { date: val, monthIndex: mIdx ?? activeNote.monthIndex });
                      }}
                      aria-label="Fecha de la entrada"
                      style={{ color: paperInkMuted, colorScheme: isPaperDark ? 'dark' : 'light' }}
                      className="bg-transparent focus:outline-none text-xs font-semibold tabular-nums cursor-pointer"
                    />
                  </div>
                  <div
                    style={{ color: paperInk }}
                    className="font-display text-sm font-semibold mt-0.5"
                  >
                    {notebook.title}
                  </div>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: isPaperDark ? 'rgba(43,36,52,0.85)' : 'rgba(255,255,255,0.82)',
                  borderColor: isPaperDark ? 'rgba(203,188,212,0.3)' : 'rgba(125,100,91,0.35)',
                }}
                className="rounded-2xl border border-dashed px-3 py-2 backdrop-blur-[2px]"
              >
                <div
                  style={{ color: paperInkMuted }}
                  className="text-[11px] font-semibold mb-1.5"
                >
                  ¿Cómo estuvo tu día hoy?
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {MOOD_OPTIONS.map((m) => {
                    const active = (normalizeMoodId(activeNote.mood) ?? 'happy') === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.label}
                        aria-label={`Estado de ánimo ${m.label}`}
                        aria-pressed={active}
                        onClick={() => onUpdateNote(activeNote.id, { mood: m.id as MoodId })}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition cursor-pointer ${
                          active
                            ? 'scale-110 shadow-sm ring-2 ring-[var(--bujo-accent)]/55'
                            : 'opacity-70 hover:opacity-100 hover:bg-black/5'
                        }`}
                        style={{ backgroundColor: active ? m.color : 'transparent' }}
                      >
                        <CitrusMascot mood={m.id} size={28} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Main Editable Journal Prose */}
            <textarea
              ref={textareaRef}
              rows={8}
              value={activeNote.content}
              onChange={(e) => onUpdateNote(activeNote.id, { content: e.target.value })}
              onInput={resizeTextarea}
              spellCheck={Boolean(state.settings.spellCheckEnabled)}
              placeholder="Escribe aquí tus pensamientos, planes o pequeños momentos de hoy..."
              aria-label="Contenido de la página del diario"
              style={{
                fontFamily: activeNote.fontFamily,
                fontSize: `${activeNote.fontSize}px`,
                color: isPaperDark && activeNote.textColor === '#4a3933' ? '#f4ecf4' : activeNote.textColor,
              }}
              className="relative z-10 block w-full min-h-[280px] bg-transparent resize-none overflow-hidden leading-[32px] focus:outline-none placeholder:opacity-45"
            />

            {/* Voice Clips Section */}
            {activeNote.voiceClips.length > 0 && (
              <div className="relative z-20 mt-4 space-y-2 max-w-md">
                {activeNote.voiceClips.map((clip) => (
                  <div
                    key={clip.id}
                    className="flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)]/92 border border-[var(--bujo-border)] px-3 py-2 shadow-sm"
                  >
                    <Mic className="w-4 h-4 text-[var(--bujo-accent-strong)] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[var(--bujo-ink)] truncate">
                        {clip.title} · {clip.durationSec}s
                      </div>
                      {audioUrls[clip.audioKey] && (
                        <audio controls src={audioUrls[clip.audioKey]} className="w-full h-8 mt-1" />
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Eliminar ${clip.title}`}
                      onClick={async () => {
                        await idbDelete('audio', clip.audioKey);
                        onUpdateNote(activeNote.id, {
                          voiceClips: activeNote.voiceClips.filter((v) => v.id !== clip.id),
                        });
                      }}
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[#fde8ee] hover:text-[#b54762] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Full-sheet absolute freeform layer for widgets, quotes, polaroids & stickers (no z-index trap so behind-text stickers sit behind textarea) */}
            <div
              data-testid="sheet-items-layer"
              className="flex flex-col gap-3 mt-4 sm:block sm:mt-0 sm:absolute sm:inset-0 sm:pointer-events-none"
            >
              {activeNote.widgets.map((widget) => (
                <EditorWidgetCard
                  key={widget.id}
                  widget={widget}
                  onStartDrag={(e, el) => startItemDrag(e, 'widget', widget.id, widget.x, widget.y, el)}
                  onUpdate={(patch) =>
                    onUpdateNote(activeNote.id, {
                      widgets: activeNote.widgets.map((w) => (w.id === widget.id ? { ...w, ...patch } : w)),
                    })
                  }
                  onDelete={() =>
                    onUpdateNote(activeNote.id, {
                      widgets: activeNote.widgets.filter((w) => w.id !== widget.id),
                    })
                  }
                />
              ))}

              {/* Draggable Dotted Quote / Text Blocks */}
              {activeNote.textBlocks.map((tb) => (
                <div
                  key={tb.id}
                  data-testid="placed-textblock"
                  style={{ left: tb.x, top: tb.y, backgroundColor: tb.bg }}
                  onPointerDown={(e) => startItemDrag(e, 'textblock', tb.id, tb.x, tb.y)}
                  onClick={(e) => e.stopPropagation()}
                  className="relative sm:absolute sm:pointer-events-auto z-20 w-full sm:w-56 rounded-2xl border-2 border-dashed border-[#8a6d62]/50 p-2.5 shadow-sm cursor-grab active:cursor-grabbing touch-none"
                >
                  <button
                    type="button"
                    aria-label="Eliminar cuadro de cita"
                    onClick={() =>
                      onUpdateNote(activeNote.id, {
                        textBlocks: activeNote.textBlocks.filter((x) => x.id !== tb.id),
                      })
                    }
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white border border-[var(--bujo-border)] text-[var(--bujo-ink-muted)] flex items-center justify-center shadow-sm hover:text-[#b54762] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <textarea
                    value={tb.text}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, {
                        textBlocks: activeNote.textBlocks.map((x) => (x.id === tb.id ? { ...x, text: e.target.value } : x)),
                      })
                    }
                    rows={2}
                    spellCheck={Boolean(state.settings.spellCheckEnabled)}
                    className="w-full bg-transparent resize-none font-hand text-lg leading-snug text-[#4a3933] focus:outline-none"
                  />
                </div>
              ))}

              {/* Draggable Polaroid Instax Photos */}
              {activeNote.polaroids.map((pol) => (
                <div
                  key={pol.id}
                  data-testid="placed-polaroid"
                  style={{ left: pol.x, top: pol.y, transform: `rotate(${pol.rotation}deg)` }}
                  onPointerDown={(e) => startItemDrag(e, 'polaroid', pol.id, pol.x, pol.y)}
                  onClick={(e) => e.stopPropagation()}
                  className="relative sm:absolute sm:pointer-events-auto z-20 w-40 sm:w-36 mx-auto sm:mx-0 bg-white p-2 pb-3 rounded-[3px] border border-[var(--bujo-border)] shadow-lg cursor-grab active:cursor-grabbing touch-none"
                >
                  <button
                    type="button"
                    aria-label="Quitar polaroid"
                    onClick={() =>
                      onUpdateNote(activeNote.id, {
                        polaroids: activeNote.polaroids.filter((x) => x.id !== pol.id),
                      })
                    }
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-white border border-[var(--bujo-border)] text-[var(--bujo-ink-muted)] flex items-center justify-center shadow cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <div className="aspect-square bg-[var(--bujo-surface-alt)] overflow-hidden">
                    {photoUrls[pol.imageId] && (
                      <img
                        src={photoUrls[pol.imageId]}
                        alt={pol.caption}
                        draggable={false}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <input
                    type="text"
                    value={pol.caption}
                    onChange={(e) =>
                      onUpdateNote(activeNote.id, {
                        polaroids: activeNote.polaroids.map((x) => (x.id === pol.id ? { ...x, caption: e.target.value } : x)),
                      })
                    }
                    className="w-full mt-1.5 text-center font-hand text-base text-[#4a3933] bg-transparent focus:outline-none"
                  />
                </div>
              ))}

              {/* Draggable, Resizable, Persistent Local Video Cards */}
              {(activeNote.videos ?? []).map((vid) => {
                const isSelected = selectedVideoId === vid.id;
                const isBehind = Boolean(vid.behindText);
                const videoSrc = videoUrls[vid.videoKey];
                const isLoading = Boolean(videoLoadingKeys[vid.videoKey]);
                const sizeLabel = vid.size ? formatFileSize(vid.size) : '';
                return (
                  <div
                    key={vid.id}
                    data-testid="placed-video"
                    data-selected={isSelected ? 'true' : 'false'}
                    data-layer={isBehind ? 'behind' : 'front'}
                    style={{
                      left: vid.x,
                      top: vid.y,
                      width: vid.width,
                      maxWidth: 'calc(100% - 16px)',
                      transform: `rotate(${vid.rotation}deg)`,
                    }}
                    onPointerDownCapture={() => {
                      setSelectedVideoId(vid.id);
                      setSelectedStickerId(null);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedVideoId(vid.id);
                      setSelectedStickerId(null);
                    }}
                    className={`relative sm:absolute sm:pointer-events-auto mx-auto sm:mx-0 rounded-2xl bg-[var(--bujo-surface-strong)] border p-2 shadow-lg transition-shadow ${
                      isSelected
                        ? 'z-50 ring-2 ring-dashed ring-[var(--bujo-accent-strong)] border-[var(--bujo-accent)]'
                        : isBehind
                          ? 'z-[5] border-[var(--bujo-border)] opacity-90'
                          : 'z-20 border-[var(--bujo-border)]'
                    }`}
                  >
                    {/* Dedicated drag handle bar so native video play/seek controls never drag */}
                    <div
                      onPointerDown={(e) => startItemDrag(e, 'video', vid.id, vid.x, vid.y, e.currentTarget.parentElement)}
                      title="Arrastra desde aquí para mover el video"
                      className="flex items-center justify-between gap-2 px-1.5 py-1 mb-1.5 rounded-xl bg-[var(--bujo-surface-alt)] text-[10px] font-bold text-[var(--bujo-ink-muted)] cursor-grab active:cursor-grabbing select-none touch-none"
                    >
                      <span className="inline-flex items-center gap-1 min-w-0 truncate">
                        <Film className="w-3 h-3 text-[var(--bujo-accent-strong)] shrink-0" />
                        <span className="truncate">VIDEO</span>
                      </span>
                      {sizeLabel && <span className="tabular-nums shrink-0 opacity-80">{sizeLabel}</span>}
                    </div>

                    {/* Video Player */}
                    <div className="rounded-xl overflow-hidden bg-black/90 flex items-center justify-center min-h-[120px]">
                      {videoSrc ? (
                        <video
                          src={videoSrc}
                          controls
                          playsInline
                          preload="metadata"
                          aria-label={vid.caption || vid.title}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVideoId(vid.id);
                            setSelectedStickerId(null);
                          }}
                          className="w-full max-h-[340px] object-contain bg-black"
                        />
                      ) : (
                        <div className="p-5 text-center text-xs text-white/80">
                          {isLoading ? 'Cargando video guardado...' : 'Video no disponible en este dispositivo'}
                        </div>
                      )}
                    </div>

                    {/* Editable caption */}
                    <input
                      type="text"
                      value={vid.caption}
                      placeholder="Escribe una nota para este video..."
                      aria-label="Pie de video"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        onUpdateNote(activeNote.id, {
                          videos: (activeNote.videos ?? []).map((x) =>
                            x.id === vid.id ? { ...x, caption: e.target.value } : x
                          ),
                        })
                      }
                      className="w-full mt-1.5 px-1 text-center font-hand text-base text-[var(--bujo-ink)] bg-transparent focus:outline-none"
                    />

                    {/* Selected Video Controls */}
                    {isSelected && (
                      <>
                        <button
                          type="button"
                          aria-label="Eliminar video"
                          title="Eliminar video (Suprimir)"
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteVideo(vid);
                          }}
                          className="absolute -top-3 -right-3 z-[70] w-6 h-6 rounded-full bg-[#e05272] hover:bg-[#c83f5e] text-white shadow-md ring-2 ring-white flex items-center justify-center cursor-pointer transition"
                        >
                          <X className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>

                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-11 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-1 rounded-xl bg-[var(--bujo-surface-strong)] border border-[var(--bujo-border)] shadow-md px-1.5 py-0.5 text-[var(--bujo-ink)]"
                        >
                          <button
                            type="button"
                            aria-label="Reducir video"
                            onClick={() =>
                              onUpdateNote(activeNote.id, {
                                videos: (activeNote.videos ?? []).map((x) =>
                                  x.id === vid.id ? { ...x, width: clampVideoWidth(x.width - 40) } : x
                                ),
                              })
                            }
                            className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                          >
                            <ZoomOut className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Agrandar video"
                            onClick={() =>
                              onUpdateNote(activeNote.id, {
                                videos: (activeNote.videos ?? []).map((x) =>
                                  x.id === vid.id ? { ...x, width: clampVideoWidth(x.width + 40) } : x
                                ),
                              })
                            }
                            className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Rotar video"
                            onClick={() =>
                              onUpdateNote(activeNote.id, {
                                videos: (activeNote.videos ?? []).map((x) =>
                                  x.id === vid.id ? { ...x, rotation: ((x.rotation + 6 + 18) % 36) - 18 } : x
                                ),
                              })
                            }
                            className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-px h-4 bg-[var(--bujo-border)] mx-0.5" aria-hidden="true" />
                          <button
                            type="button"
                            aria-label={isBehind ? 'Traer video al frente' : 'Enviar video detrás del texto'}
                            aria-pressed={isBehind}
                            onClick={() =>
                              onUpdateNote(activeNote.id, {
                                videos: (activeNote.videos ?? []).map((x) =>
                                  x.id === vid.id ? { ...x, behindText: !x.behindText } : x
                                ),
                              })
                            }
                            className={`h-6 px-1.5 inline-flex items-center gap-1 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                              isBehind
                                ? 'bg-[var(--bujo-accent)] text-[#2a1b22]'
                                : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
                            }`}
                          >
                            {isBehind ? <BringToFront className="w-3.5 h-3.5" /> : <SendToBack className="w-3.5 h-3.5" />}
                            <span>{isBehind ? 'Al frente' : 'Atrás'}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {/* Draggable, Resizable, Rotatable Stickers (including animated GIFs) */}
              {activeNote.stickers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 sm:contents">
                  {activeNote.stickers.map((st) => {
                    const isSelected = selectedStickerId === st.id;
                    const invScale = 1 / Math.max(0.5, st.scale);
                    const isBehind = Boolean(st.behindText);
                    const resolvedSrc = st.stickerAssetId ? customStickerUrls[st.stickerAssetId] : st.src;
                    const isGif = Boolean(st.isGif || (st.stickerAssetId && customStickerGifs[st.stickerAssetId]));
                    return (
                      <div
                        key={st.id}
                        data-testid="placed-sticker"
                        data-selected={isSelected ? 'true' : 'false'}
                        data-layer={isBehind ? 'behind' : 'front'}
                        data-gif={isGif ? 'true' : 'false'}
                        style={{
                          left: st.x,
                          top: st.y,
                          transform: `rotate(${st.rotation}deg) scale(${st.scale})`,
                        }}
                        onPointerDown={(e) => startItemDrag(e, 'sticker', st.id, st.x, st.y)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStickerId(st.id);
                          setSelectedVideoId(null);
                        }}
                        className={`relative sm:absolute sm:pointer-events-auto cursor-grab active:cursor-grabbing select-none touch-none ${
                          isSelected
                            ? 'z-50 ring-2 ring-dashed ring-[var(--bujo-accent-strong)] bg-white/25 rounded-xl p-1'
                            : isBehind
                              ? 'z-[5] opacity-90'
                              : 'z-30'
                        }`}
                      >
                        <StickerVisual kind={st.kind} label={st.label} src={resolvedSrc} bg={st.bg} />

                        {isSelected && (
                          <>
                            {/* Prominent circular top-right Delete (X) button */}
                            <button
                              type="button"
                              aria-label="Eliminar sticker"
                              title="Eliminar sticker (Suprimir)"
                              onPointerDown={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteSticker(st.id);
                              }}
                              style={{ transform: `scale(${invScale})` }}
                              className="absolute -top-3 -right-3 z-[70] w-6 h-6 rounded-full bg-[#e05272] hover:bg-[#c83f5e] text-white shadow-md ring-2 ring-white flex items-center justify-center cursor-pointer transition"
                            >
                              <X className="w-3.5 h-3.5 stroke-[2.5]" />
                            </button>

                            {/* Compact Size & Rotate controls above the sticker */}
                            <div
                              onPointerDown={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => e.stopPropagation()}
                              style={{ transform: `translateX(-50%) scale(${invScale})` }}
                              className="absolute -top-12 left-1/2 z-[60] flex items-center gap-1 rounded-xl bg-[var(--bujo-surface-strong)] border border-[var(--bujo-border)] shadow-md px-1.5 py-0.5 text-[var(--bujo-ink)]"
                            >
                              <button
                                type="button"
                                aria-label="Reducir sticker"
                                onPointerDown={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateNote(activeNote.id, {
                                    stickers: activeNote.stickers.map((x) =>
                                      x.id === st.id ? { ...x, scale: Math.max(0.5, Number((x.scale - 0.15).toFixed(2))) } : x
                                    ),
                                  });
                                }}
                                className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                              >
                                <ZoomOut className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Agrandar sticker"
                                onPointerDown={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateNote(activeNote.id, {
                                    stickers: activeNote.stickers.map((x) =>
                                      x.id === st.id ? { ...x, scale: Math.min(2.2, Number((x.scale + 0.15).toFixed(2))) } : x
                                    ),
                                  });
                                }}
                                className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Rotar sticker"
                                onPointerDown={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateNote(activeNote.id, {
                                    stickers: activeNote.stickers.map((x) =>
                                      x.id === st.id ? { ...x, rotation: x.rotation + 12 } : x
                                    ),
                                  });
                                }}
                                className="w-6 h-6 flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] rounded cursor-pointer"
                              >
                                <RotateCw className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-px h-4 bg-[var(--bujo-border)] mx-0.5" aria-hidden="true" />
                              <button
                                type="button"
                                aria-label={isBehind ? 'Traer sticker al frente' : 'Enviar sticker detrás del texto'}
                                title={isBehind ? 'Traer al frente (encima del texto)' : 'Enviar atrás (detrás del texto)'}
                                aria-pressed={isBehind}
                                onPointerDown={(e) => e.stopPropagation()}
                                onMouseDown={(e) => e.stopPropagation()}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpdateNote(activeNote.id, {
                                    stickers: activeNote.stickers.map((x) =>
                                      x.id === st.id ? { ...x, behindText: !x.behindText } : x
                                    ),
                                  });
                                }}
                                className={`h-6 px-1.5 inline-flex items-center gap-1 rounded text-[10px] font-bold whitespace-nowrap cursor-pointer transition ${
                                  isBehind
                                    ? 'bg-[var(--bujo-accent)] text-[#2a1b22]'
                                    : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
                                }`}
                              >
                                {isBehind ? <BringToFront className="w-3.5 h-3.5" /> : <SendToBack className="w-3.5 h-3.5" />}
                                <span>{isBehind ? 'Al frente' : 'Atrás'}</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick re-select chips for stickers/videos placed behind the text layer */}
            {(activeNote.stickers.some((s) => s.behindText) || (activeNote.videos ?? []).some((v) => v.behindText)) && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative z-30 mt-3 inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[var(--bujo-surface)]/88 border border-[var(--bujo-border)] px-2.5 py-1.5 text-[10px] text-[var(--bujo-ink-muted)] shadow-sm"
              >
                <SendToBack className="w-3 h-3 shrink-0" />
                <span className="font-semibold">Detrás del texto:</span>
                {activeNote.stickers
                  .filter((s) => s.behindText)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedStickerId(s.id);
                        setSelectedVideoId(null);
                      }}
                      className={`rounded-lg px-2 py-0.5 font-semibold cursor-pointer transition ${
                        selectedStickerId === s.id
                          ? 'bg-[var(--bujo-accent)] text-[#2a1b22]'
                          : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)]'
                      }`}
                    >
                      {s.kind === 'emoji' ? s.label : s.label.slice(0, 14) || 'Sticker'}
                    </button>
                  ))}
                {(activeNote.videos ?? [])
                  .filter((v) => v.behindText)
                  .map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVideoId(v.id);
                        setSelectedStickerId(null);
                      }}
                      className={`rounded-lg px-2 py-0.5 font-semibold cursor-pointer transition ${
                        selectedVideoId === v.id
                          ? 'bg-[var(--bujo-accent)] text-[#2a1b22]'
                          : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)]'
                      }`}
                    >
                      🎬 {(v.caption || v.title || 'Video').slice(0, 12)}
                    </button>
                  ))}
              </div>
            )}

            {/* Drawing Canvas Overlay */}
            <canvas
              ref={canvasRef}
              width={700}
              height={760}
              onPointerDown={handleDrawStart}
              onPointerMove={handleDrawMove}
              onPointerUp={handleDrawEnd}
              onPointerCancel={handleDrawEnd}
              data-testid="drawing-canvas"
              className={`absolute inset-0 w-full h-full z-25 touch-none ${
                drawMode ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
              }`}
            />

            {/* Floating Brush Controls when Drawing Mode is Active */}
            {drawMode && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] shadow-xl px-3 py-2"
              >
                <input
                  type="color"
                  value={brushColor}
                  onChange={(e) => {
                    setIsEraser(false);
                    setBrushColor(e.target.value);
                  }}
                  aria-label="Color de pincel"
                  className="w-7 h-7 rounded-lg cursor-pointer border border-[var(--bujo-border)]"
                />
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  aria-label="Grosor de pincel"
                  className="w-20 accent-[var(--bujo-accent-strong)]"
                />
                <button
                  type="button"
                  onClick={() => setIsEraser((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    isEraser ? 'bg-[var(--bujo-accent)] text-white' : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
                  }`}
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Borrador
                </button>
                <button
                  type="button"
                  onClick={clearDrawing}
                  className="rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#b54762] hover:bg-[#fde8ee] cursor-pointer"
                >
                  Limpiar
                </button>
                <button
                  type="button"
                  onClick={() => setDrawMode(false)}
                  className="rounded-xl px-2.5 py-1.5 text-xs font-semibold bg-[var(--bujo-ink)] text-white cursor-pointer"
                >
                  Listo
                </button>
              </div>
            )}
          </div>

          {/* Right Month Index Tabs (ENE .. DIC) */}
          <nav
            aria-label="Pestañas de meses"
            className="hidden sm:flex flex-col justify-between py-4 ml-2 shrink-0 z-20"
          >
            {MONTHS_ES.map((m, idx) => {
              const syncedMonthIdx = getMonthIndexFromIso(activeNote.date) ?? activeNote.monthIndex;
              const active = syncedMonthIdx === idx;
              const tabColors = [
                '#f9d7df', '#fce3c8', '#fff2bd', '#d6eedc', '#cfe9f8', '#e2d8f8',
                '#fad6eb', '#ffe0cc', '#f9f0c0', '#d4edd8', '#cbe5f6', '#e0d5f6',
              ];
              return (
                <button
                  key={m}
                  type="button"
                  aria-current={active ? 'true' : undefined}
                  aria-label={`Mes ${m}`}
                  onClick={() =>
                    onUpdateNote(activeNote.id, {
                      monthIndex: idx,
                      date: applyMonthToIsoDate(activeNote.date, idx),
                    })
                  }
                  style={{ backgroundColor: tabColors[idx] }}
                  className={`rounded-r-lg border border-l-0 border-[#8c7366]/25 px-1.5 py-1.5 text-[10px] font-bold tracking-wider text-[#4a3933] transition cursor-pointer ${
                    active ? 'translate-x-1 shadow-md ring-2 ring-[var(--bujo-accent-strong)]/60 opacity-100' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </nav>
        </main>

        {swapPanels ? (leftOpen ? leftSidebar : null) : rightOpen ? rightSidebar : null}
      </div>

      {/* Bottom Editor Toolbar (Clean & Grouped) */}
      <footer className="fixed bottom-0 inset-x-0 z-50 bg-[var(--bujo-surface)]/95 backdrop-blur-md border-t border-[var(--bujo-border)] px-1.5 sm:px-6 py-1.5 pb-safe">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-0.5 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setRightOpen(false);
              setLeftOpen((v) => !v);
            }}
            className={`hidden lg:flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl cursor-pointer shrink-0 min-w-[58px] ${
              leftOpen
                ? 'bg-[var(--bujo-accent)] text-white'
                : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
            }`}
          >
            <PanelLeft className="w-4 h-4" />
            <span className="text-[10px] font-semibold">Estilo</span>
          </button>

          <label className="flex flex-col items-center gap-0.5 px-1.5 sm:px-2.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[42px] sm:min-w-[54px]">
            <ImageIcon className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
            <span className="text-[10px] font-semibold">Imagen</span>
            <input type="file" accept="image/*" onChange={handleQuickImageUpload} className="hidden" />
          </label>
          <label
            title="Insertar video (.mp4, .webm, .mov)"
            className="flex flex-col items-center gap-0.5 px-1.5 sm:px-2.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[42px] sm:min-w-[54px]"
          >
            <Film className="w-4 h-4 text-[#8c6ec9]" />
            <span className="text-[10px] font-semibold">Video</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onOpenPhotoBooth}
            className="hidden sm:flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0"
          >
            <BookOpen className="w-4 h-4 text-[#6c9bb8]" />
            <span className="text-[10px] font-semibold">Polaroids</span>
          </button>
          <button
            type="button"
            onClick={handleAddTextBlock}
            className="flex flex-col items-center gap-0.5 px-1.5 sm:px-2.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[42px] sm:min-w-[54px]"
          >
            <Type className="w-4 h-4 text-[#b58735]" />
            <span className="text-[10px] font-semibold">Texto</span>
          </button>
          <button
            type="button"
            onClick={() => setDrawMode((v) => !v)}
            className={`flex flex-col items-center gap-0.5 px-1.5 sm:px-2.5 py-1 rounded-xl cursor-pointer shrink-0 min-w-[42px] sm:min-w-[54px] ${
              drawMode ? 'bg-[var(--bujo-accent)] text-white' : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
            }`}
          >
            <PenTool className="w-4 h-4" />
            <span className="text-[10px] font-semibold">Dibujo</span>
          </button>
          <button
            type="button"
            onClick={toggleRecording}
            className={`flex flex-col items-center gap-0.5 px-1 sm:px-2.5 py-1 rounded-xl cursor-pointer shrink-0 min-w-[40px] sm:min-w-[54px] ${
              recording ? 'bg-[#e36580] text-white' : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
            }`}
          >
            {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#e0718d]" />}
            <span className="text-[10px] font-semibold">{recording ? 'Parar' : 'Voz'}</span>
          </button>

          <button
            type="button"
            title="Abrir reproductor de música"
            onClick={onOpenMusic}
            className="flex flex-col items-center gap-0.5 px-1.5 sm:px-3 py-1 rounded-xl cursor-pointer shrink-0 min-w-[46px] sm:min-w-[62px] bg-[#efe6fb] dark:bg-[#3a2d4f] text-[#6a41a8] dark:text-[#e1ccff] hover:brightness-95 transition"
          >
            <Music className="w-4 h-4" />
            <span className="text-[10px] font-bold">Música</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLeftOpen(false);
              setRightOpen((v) => !v);
            }}
            className={`hidden lg:flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl cursor-pointer shrink-0 min-w-[60px] ${
              rightOpen
                ? 'bg-[var(--bujo-accent)] text-white'
                : 'hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
            }`}
          >
            <PanelRight className="w-4 h-4" />
            <span className="text-[10px] font-semibold">Stickers</span>
          </button>

          {/* Mobile Drawer Triggers */}
          <button
            type="button"
            onClick={() => setMobileSheet('stickers')}
            className="lg:hidden flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[46px]"
          >
            <Sparkles className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
            <span className="text-[10px] font-semibold">Stickers</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet('style')}
            className="lg:hidden flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[44px]"
          >
            <LayoutTemplate className="w-4 h-4 text-[#69a180]" />
            <span className="text-[10px] font-semibold">Estilo</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSheet('resources')}
            className="lg:hidden flex flex-col items-center gap-0.5 px-1.5 py-1 rounded-xl hover:bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] cursor-pointer shrink-0 min-w-[42px]"
          >
            <FolderHeart className="w-4 h-4 text-[#7b60c7]" />
            <span className="text-[10px] font-semibold">Más</span>
          </button>
        </div>
      </footer>

      {/* Mobile Bottom Sheet for Panels */}
      {mobileSheet && (
        <div className="lg:hidden fixed inset-0 z-[105] bg-black/40 backdrop-blur-xs flex items-end">
          <div className="w-full max-h-[78vh] overflow-y-auto rounded-t-3xl bg-[var(--bujo-surface)] border-t border-[var(--bujo-border)] p-5 shadow-2xl">
            <div className="w-10 h-1.5 bg-[var(--bujo-border)] rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'stickers', label: 'Stickers' },
                    { id: 'style', label: 'Estilo' },
                    { id: 'templates', label: 'Plantillas' },
                    { id: 'widgets', label: 'Widgets' },
                    { id: 'resources', label: 'Recursos' },
                  ] as { id: NonNullable<typeof mobileSheet>; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMobileSheet(t.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      mobileSheet === t.id ? 'bg-[var(--bujo-accent)] text-white' : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Cerrar panel"
                onClick={() => setMobileSheet(null)}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] shrink-0 ml-2 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {mobileSheet === 'style' && renderStylePanel()}
            {mobileSheet === 'templates' && renderTemplatesPanel()}
            {mobileSheet === 'resources' && renderResourcesPanel()}
            {mobileSheet === 'stickers' && renderStickersPanel()}
            {mobileSheet === 'widgets' && renderWidgetsPanel()}
          </div>
        </div>
      )}
    </div>
  );
};
