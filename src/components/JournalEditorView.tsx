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
  Loader2,
  Undo2,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  AppState,
  CustomFontMeta,
  CustomTemplate,
  GeminiTurn,
  JournalNote,
  MoodId,
  Notebook,
  PaperType,
  PlacedSticker,
  PolaroidItem,
  ResourceLink,
  SavedPhotoMeta,
  WidgetType,
} from '../types';
import {
  BUILTIN_FONTS,
  BUILTIN_TEMPLATES,
  CUSTOM_STICKERS,
  MONTHS_ES,
  MOOD_OPTIONS,
} from '../data/stickers';
import { idbDelete, idbGet, idbSet, registerUploadedFont } from '../utils/indexedDb';
import { formatShortDateEs, sanitizeExternalUrl } from '../utils/journalHelpers';
import { CuteMascot } from './CuteMascot';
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
  onAddCustomSticker: (meta: { id: string; label: string }) => void;
  onAddPhotoMeta: (meta: SavedPhotoMeta) => void;
  onSaveTemplate: (tpl: CustomTemplate) => void;
  onAddResource: (res: ResourceLink) => void;
  onDeleteResource: (id: string) => void;
  onCycleTheme: () => void;
  onOpenPhotoBooth: () => void;
  onOpenSticky: () => void;
  onRequestPatternSetup: () => void;
  onToggleDarkMode: () => void;
}

type LeftTab = 'style' | 'templates' | 'resources';
type RightTab = 'stickers' | 'widgets';

interface AutoGrowTurnTextareaProps {
  value: string;
  placeholder: string;
  style: React.CSSProperties;
  ariaLabel: string;
  autoFocus?: boolean;
  onChange: (val: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
}

const AutoGrowTurnTextarea: React.FC<AutoGrowTurnTextareaProps> = ({
  value,
  placeholder,
  style,
  ariaLabel,
  autoFocus,
  onChange,
  onKeyDown,
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const grow = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const prevScrollY = window.scrollY;
    el.style.height = 'auto';
    el.style.height = `${Math.max(64, el.scrollHeight)}px`;
    if (window.scrollY !== prevScrollY) {
      window.scrollTo({ top: prevScrollY });
    }
  }, []);

  useLayoutEffect(() => {
    grow();
  }, [value, style.fontSize, style.fontFamily, grow]);

  useEffect(() => {
    if (autoFocus && ref.current) {
      ref.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    window.addEventListener('resize', grow);
    return () => window.removeEventListener('resize', grow);
  }, [grow]);

  return (
    <textarea
      ref={ref}
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onInput={grow}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      aria-label={ariaLabel}
      style={style}
      className="relative z-10 block w-full min-h-[64px] bg-transparent resize-none overflow-hidden leading-[32px] focus:outline-none placeholder:opacity-45"
    />
  );
};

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
  onAddCustomSticker,
  onAddPhotoMeta,
  onSaveTemplate,
  onAddResource,
  onDeleteResource,
  onCycleTheme,
  onOpenPhotoBooth,
  onOpenSticky,
  onRequestPatternSetup,
  onToggleDarkMode,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const drawingActiveRef = useRef(false);
  const dragRef = useRef<{
    type: 'sticker' | 'polaroid' | 'textblock';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [swapPanels, setSwapPanels] = useState(false);
  const [leftTab, setLeftTab] = useState<LeftTab>('style');
  const [rightTab, setRightTab] = useState<RightTab>('stickers');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<null | 'style' | 'templates' | 'stickers' | 'resources' | 'widgets'>(null);

  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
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

  const [newResTitle, setNewResTitle] = useState('');
  const [newResUrl, setNewResUrl] = useState('');
  const [resError, setResError] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [exportStatus, setExportStatus] = useState('');
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiError, setGeminiError] = useState('');
  const [focusTurnId, setFocusTurnId] = useState<string | null>(null);

  const pageIndex = Math.max(0, notebookNotes.findIndex((n) => n.id === activeNote.id));
  const geminiChatMode = Boolean(activeNote.geminiChatMode);
  const journalChat = activeNote.journalChat ?? [];
  const lastGeminiIndex = journalChat.reduce(
    (acc, turn, idx) => (turn.role === 'gemini' ? idx : acc),
    -1
  );
  const hasGeminiReply = lastGeminiIndex >= 0;

  // Auto-expand the main journal textarea without internal scrollbars or viewport jumps
  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    const minH = (activeNote.journalChat?.length ?? 0) > 0 ? 80 : 280;
    const prevScrollY = window.scrollY;
    el.style.height = 'auto';
    el.style.height = `${Math.max(minH, el.scrollHeight)}px`;
    if (window.scrollY !== prevScrollY) {
      window.scrollTo({ top: prevScrollY });
    }
  }, [activeNote.journalChat?.length]);

  useLayoutEffect(() => {
    resizeTextarea();
  }, [activeNote.id, activeNote.content, activeNote.fontSize, activeNote.fontFamily, journalChat.length, resizeTextarea]);

  useEffect(() => {
    const onResize = () => resizeTextarea();
    window.addEventListener('resize', onResize);
    if (document.fonts?.ready) {
      document.fonts.ready.then(resizeTextarea).catch(() => {});
    }
    return () => window.removeEventListener('resize', onResize);
  }, [resizeTextarea]);

  // Clear selection & transient Gemini errors when switching note pages
  useEffect(() => {
    setSelectedStickerId(null);
    setGeminiError('');
  }, [activeNote.id]);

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

  // Support Delete / Suprimir / Backspace keyboard deletion for the selected sticker
  useEffect(() => {
    if (!selectedStickerId) return;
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
        deleteSticker(selectedStickerId);
      } else if (e.key === 'Escape') {
        setSelectedStickerId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedStickerId, deleteSticker]);

  // Gemini Modo Charla: ask Gemini to reply right below the user's writing on this page
  const handleAskGemini = useCallback(async () => {
    if (geminiLoading) return;
    const hasText =
      activeNote.content.trim().length > 0 ||
      (activeNote.journalChat ?? []).some((t) => t.role === 'user' && t.text.trim().length > 0);
    if (!hasText) {
      setGeminiError('Escribe primero algo en tu hoja para que Gemini te responda.');
      return;
    }

    setGeminiError('');
    setGeminiLoading(true);
    try {
      const resp = await fetch('/api/gemini/journal-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteTitle: activeNote.title,
          mood: activeNote.mood ?? '',
          content: activeNote.content,
          history: activeNote.journalChat ?? [],
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setGeminiError(data.error || 'No se pudo obtener respuesta de Gemini.');
        return;
      }

      const now = new Date().toISOString();
      const geminiTurn: GeminiTurn = {
        id: `gem-${Date.now()}`,
        role: 'gemini',
        text: data.reply.trim(),
        createdAt: now,
      };
      const nextUserTurn: GeminiTurn = {
        id: `usr-${Date.now() + 1}`,
        role: 'user',
        text: '',
        createdAt: now,
      };

      onUpdateNote(activeNote.id, {
        geminiChatMode: true,
        journalChat: [...(activeNote.journalChat ?? []), geminiTurn, nextUserTurn],
      });
      setFocusTurnId(nextUserTurn.id);
    } catch {
      setGeminiError('Error de conexión con Gemini. Verifica tu red e inténtalo de nuevo.');
    } finally {
      setGeminiLoading(false);
    }
  }, [activeNote, geminiLoading, onUpdateNote]);

  const handleDeleteLastGeminiComment = useCallback(() => {
    const current = activeNote.journalChat ?? [];
    const idx = current.reduce((acc, t, i) => (t.role === 'gemini' ? i : acc), -1);
    if (idx < 0) return;

    const after = current.slice(idx + 1);
    const before = current.slice(0, idx);
    const trailingUserText = after
      .filter((t) => t.role === 'user' && t.text.trim().length > 0)
      .map((t) => t.text.trim())
      .join('\n\n');

    if (trailingUserText) {
      // Preserve any text the user wrote below the deleted Gemini reply
      if (before.length > 0 && before[before.length - 1].role === 'user') {
        const merged = before.map((t, i) =>
          i === before.length - 1
            ? { ...t, text: t.text.trim() ? `${t.text.trim()}\n\n${trailingUserText}` : trailingUserText }
            : t
        );
        onUpdateNote(activeNote.id, { journalChat: merged });
      } else {
        onUpdateNote(activeNote.id, {
          content: activeNote.content.trim()
            ? `${activeNote.content.trim()}\n\n${trailingUserText}`
            : trailingUserText,
          journalChat: before,
        });
      }
    } else {
      onUpdateNote(activeNote.id, { journalChat: before });
    }
    setGeminiError('');
  }, [activeNote, onUpdateNote]);

  // Load IndexedDB assets (custom bg, polaroids, stickers, audio)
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
    };
    loadAssets();
    return () => {
      alive = false;
    };
  }, [activeNote.id, activeNote.paperBgKey, activeNote.polaroids.length, activeNote.voiceClips.length]);

  useEffect(() => {
    let alive = true;
    const loadStickers = async () => {
      const next: Record<string, string> = {};
      for (const st of state.customStickerIds) {
        const data = await idbGet<string>('stickers', st.id);
        if (data) next[st.id] = data;
      }
      if (alive) setCustomStickerUrls(next);
    };
    loadStickers();
    return () => {
      alive = false;
    };
  }, [state.customStickerIds]);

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

  // --- Draggable sheet items ---
  const startItemDrag = (
    e: React.PointerEvent,
    type: 'sticker' | 'polaroid' | 'textblock',
    id: string,
    origX: number,
    origY: number
  ) => {
    if ((e.target as HTMLElement).closest('button, textarea, input')) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = { type, id, startX: e.clientX, startY: e.clientY, origX, origY };
    if (type === 'sticker') setSelectedStickerId(id);
  };

  const moveItemDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const nx = Math.max(4, Math.min(580, d.origX + (e.clientX - d.startX)));
    const ny = Math.max(4, Math.min(640, d.origY + (e.clientY - d.startY)));
    if (d.type === 'sticker') {
      onUpdateNote(activeNote.id, {
        stickers: activeNote.stickers.map((s) => (s.id === d.id ? { ...s, x: nx, y: ny } : s)),
      });
    } else if (d.type === 'polaroid') {
      onUpdateNote(activeNote.id, {
        polaroids: activeNote.polaroids.map((p) => (p.id === d.id ? { ...p, x: nx, y: ny } : p)),
      });
    } else {
      onUpdateNote(activeNote.id, {
        textBlocks: activeNote.textBlocks.map((t) => (t.id === d.id ? { ...t, x: nx, y: ny } : t)),
      });
    }
  };

  const endItemDrag = () => {
    dragRef.current = null;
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

  // --- Upload Custom Sticker (.png / .webp) ---
  const handleStickerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const id = `cst-${Date.now()}`;
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 18) || 'Sticker';
      await idbSet('stickers', id, dataUrl);
      setCustomStickerUrls((prev) => ({ ...prev, [id]: dataUrl }));
      onAddCustomSticker({ id, label });
      addSticker({ kind: 'image', label, src: dataUrl });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addSticker = (preset: { kind: PlacedSticker['kind']; label: string; src?: string; bg?: string }) => {
    const newSt: PlacedSticker = {
      id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind: preset.kind,
      label: preset.label,
      src: preset.src,
      bg: preset.bg,
      x: 180 + Math.round(Math.random() * 140),
      y: 120 + Math.round(Math.random() * 120),
      scale: 1,
      rotation: Math.round((Math.random() - 0.5) * 14),
    };
    onUpdateNote(activeNote.id, { stickers: [...activeNote.stickers, newSt] });
    setSelectedStickerId(newSt.id);
    setMobileSheet(null);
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
        y: 260,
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
          x: 40,
          y: 280 + (activeNote.textBlocks.length % 3) * 28,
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
        { id: `w-${Date.now()}`, type, x: 48, y: 260, data: defaultData[type] },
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
      <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent)] text-white py-2.5 px-3 text-xs font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer shadow-sm">
        <Plus className="w-4 h-4" />
        <span>Subir mi propio sticker (.png/.webp)</span>
        <input type="file" accept=".png,.webp,.svg,image/png,image/webp" onChange={handleStickerUpload} className="hidden" />
      </label>

      {state.customStickerIds.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">Mis stickers subidos</h4>
          <div className="grid grid-cols-3 gap-2">
            {state.customStickerIds.map((st) => {
              const src = customStickerUrls[st.id];
              if (!src) return null;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => addSticker({ kind: 'image', label: st.label, src })}
                  className="aspect-square rounded-xl bg-[var(--bujo-surface-alt)] p-1.5 flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer"
                >
                  <img src={src} alt={st.label} className="w-full h-full object-contain" />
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
      className="min-h-screen flex flex-col pb-24"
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
            onPointerMove={moveItemDrag}
            onPointerUp={endItemDrag}
            onClick={() => setSelectedStickerId(null)}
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
                <CuteMascot mood={activeNote.mood || 'happy'} size={58} />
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
                        const mIdx = Number(val.split('-')[1]) - 1;
                        onUpdateNote(activeNote.id, { date: val, monthIndex: Number.isNaN(mIdx) ? activeNote.monthIndex : mIdx });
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
                  className="text-[11px] font-semibold mb-1"
                >
                  ¿Cómo estuvo tu día hoy?
                </div>
                <div className="flex items-center gap-1.5">
                  {MOOD_OPTIONS.map((m) => {
                    const active = activeNote.mood === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        title={m.label}
                        aria-label={`Estado de ánimo ${m.label}`}
                        aria-pressed={active}
                        onClick={() => onUpdateNote(activeNote.id, { mood: m.id as MoodId })}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-xl transition cursor-pointer ${
                          active
                            ? 'scale-110 shadow-sm ring-2 ring-[var(--bujo-accent)]/50'
                            : 'opacity-70 hover:opacity-100 hover:bg-black/5'
                        }`}
                        style={{ backgroundColor: active ? m.color : 'transparent' }}
                      >
                        {m.emoji}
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
              onKeyDown={(e) => {
                if (geminiChatMode && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleAskGemini();
                }
              }}
              placeholder="Escribe aquí tus pensamientos, planes o pequeños momentos de hoy..."
              aria-label="Contenido de la página del diario"
              style={{
                fontFamily: activeNote.fontFamily,
                fontSize: `${activeNote.fontSize}px`,
                color: isPaperDark && activeNote.textColor === '#4a3933' ? '#f4ecf4' : activeNote.textColor,
              }}
              className={`relative z-10 block w-full bg-transparent resize-none overflow-hidden leading-[32px] focus:outline-none placeholder:opacity-45 ${
                journalChat.length > 0 ? 'min-h-[80px]' : 'min-h-[280px]'
              }`}
            />

            {/* Integrated Gemini Journal Chat Thread (writes right inside the same sheet) */}
            {journalChat.length > 0 && (
              <div className="relative z-10 mt-2 space-y-3">
                {journalChat.map((turn, idx) => {
                  if (turn.role === 'gemini') {
                    const isLastGemini = idx === lastGeminiIndex;
                    return (
                      <div
                        key={turn.id}
                        data-testid="gemini-journal-reply"
                        style={{
                          fontFamily: activeNote.fontFamily,
                          fontSize: `${Math.max(16, activeNote.fontSize - 1)}px`,
                          color: isPaperDark ? '#e4ccff' : '#7b469e',
                          backgroundColor: isPaperDark ? 'rgba(196, 158, 245, 0.13)' : 'rgba(165, 114, 209, 0.09)',
                          borderColor: isPaperDark ? 'rgba(216, 180, 254, 0.45)' : 'rgba(139, 92, 186, 0.38)',
                        }}
                        className="relative rounded-r-2xl rounded-l-sm border-l-[3px] border-dashed pl-3.5 pr-9 py-2.5 leading-[28px]"
                      >
                        <span className="font-semibold mr-1.5">✨ Gemini:</span>
                        <span className="whitespace-pre-wrap">{turn.text}</span>
                        {isLastGemini && (
                          <button
                            type="button"
                            onClick={handleDeleteLastGeminiComment}
                            title="Borrar último comentario de Gemini"
                            aria-label="Borrar último comentario de Gemini"
                            className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 transition cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <AutoGrowTurnTextarea
                      key={turn.id}
                      value={turn.text}
                      autoFocus={focusTurnId === turn.id}
                      ariaLabel="Continuar escribiendo en la charla del diario"
                      placeholder="Sigue escribiendo tu respuesta aquí..."
                      style={{
                        fontFamily: activeNote.fontFamily,
                        fontSize: `${activeNote.fontSize}px`,
                        color: isPaperDark && activeNote.textColor === '#4a3933' ? '#f4ecf4' : activeNote.textColor,
                      }}
                      onChange={(val) =>
                        onUpdateNote(activeNote.id, {
                          journalChat: journalChat.map((t) => (t.id === turn.id ? { ...t, text: val } : t)),
                        })
                      }
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          handleAskGemini();
                        }
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Gemini Modo Charla Bar (clean & cozy inside the sheet bottom) */}
            {(geminiChatMode || geminiError) && (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  backgroundColor: isPaperDark ? 'rgba(54, 42, 74, 0.78)' : 'rgba(246, 238, 255, 0.85)',
                  borderColor: isPaperDark ? 'rgba(196, 158, 245, 0.35)' : 'rgba(155, 114, 212, 0.32)',
                }}
                className="relative z-20 mt-4 rounded-2xl border border-dashed px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={geminiLoading}
                    onClick={handleAskGemini}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#8c64cc] hover:bg-[#774fb8] disabled:opacity-65 text-white px-3.5 py-1.5 text-xs font-semibold shadow-sm transition cursor-pointer"
                  >
                    {geminiLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {geminiLoading ? 'Gemini está leyendo tu hoja...' : 'Responder en la hoja'}
                    </span>
                  </button>

                  {hasGeminiReply && (
                    <button
                      type="button"
                      onClick={handleDeleteLastGeminiComment}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold hover:bg-black/5 transition cursor-pointer"
                      style={{ color: isPaperDark ? '#e6c5dc' : '#8f4762' }}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Borrar último</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-[11px]" style={{ color: paperInkMuted }}>
                  <span className="hidden sm:inline">Modo Charla activo · Ctrl+Enter</span>
                  <button
                    type="button"
                    aria-label="Desactivar Modo Charla"
                    onClick={() => {
                      setGeminiError('');
                      onUpdateNote(activeNote.id, { geminiChatMode: false });
                    }}
                    className="w-6 h-6 rounded-lg flex items-center justify-center hover:bg-black/10 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {geminiError && (
                  <p className="w-full text-xs font-medium text-[#c43f60] dark:text-[#ff9eb5] pt-0.5">
                    {geminiError}
                  </p>
                )}
              </div>
            )}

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

            {/* Draggable Internal Bujo Widgets, Quotes, Polaroids & Stickers (stacked cleanly on mobile, freeform draggable on desktop) */}
            <div className="flex flex-col gap-3 mt-4 sm:block sm:mt-0">
              {activeNote.widgets.map((widget) => (
                <EditorWidgetCard
                  key={widget.id}
                  widget={widget}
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
                  style={{ left: tb.x, top: tb.y, backgroundColor: tb.bg }}
                  onPointerDown={(e) => startItemDrag(e, 'textblock', tb.id, tb.x, tb.y)}
                  className="relative sm:absolute z-20 w-full sm:w-56 rounded-2xl border-2 border-dashed border-[#8a6d62]/50 p-2.5 shadow-sm cursor-grab active:cursor-grabbing"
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
                    className="w-full bg-transparent resize-none font-hand text-lg leading-snug text-[#4a3933] focus:outline-none"
                  />
                </div>
              ))}

              {/* Draggable Polaroid Instax Photos */}
              {activeNote.polaroids.map((pol) => (
                <div
                  key={pol.id}
                  style={{ left: pol.x, top: pol.y, transform: `rotate(${pol.rotation}deg)` }}
                  onPointerDown={(e) => startItemDrag(e, 'polaroid', pol.id, pol.x, pol.y)}
                  className="relative sm:absolute z-20 w-40 sm:w-36 mx-auto sm:mx-0 bg-white p-2 pb-3 rounded-[3px] border border-[var(--bujo-border)] shadow-lg cursor-grab active:cursor-grabbing"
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

              {/* Draggable, Resizable, Rotatable Stickers */}
              {activeNote.stickers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1 sm:contents">
                  {activeNote.stickers.map((st) => {
                    const isSelected = selectedStickerId === st.id;
                    const invScale = 1 / Math.max(0.5, st.scale);
                    return (
                      <div
                        key={st.id}
                        data-testid="placed-sticker"
                        data-selected={isSelected ? 'true' : 'false'}
                        style={{
                          left: st.x,
                          top: st.y,
                          transform: `rotate(${st.rotation}deg) scale(${st.scale})`,
                        }}
                        onPointerDown={(e) => startItemDrag(e, 'sticker', st.id, st.x, st.y)}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStickerId(st.id);
                        }}
                        className={`relative sm:absolute cursor-grab active:cursor-grabbing select-none ${
                          isSelected
                            ? 'z-50 ring-2 ring-dashed ring-[var(--bujo-accent-strong)] bg-white/25 rounded-xl p-1'
                            : 'z-30'
                        }`}
                      >
                        <StickerVisual kind={st.kind} label={st.label} src={st.src} bg={st.bg} />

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
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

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
              const active = activeNote.monthIndex === idx;
              const tabColors = [
                '#f9d7df', '#fce3c8', '#fff2bd', '#d6eedc', '#cfe9f8', '#e2d8f8',
                '#fad6eb', '#ffe0cc', '#f9f0c0', '#d4edd8', '#cbe5f6', '#e0d5f6',
              ];
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => onUpdateNote(activeNote.id, { monthIndex: idx })}
                  style={{ backgroundColor: tabColors[idx] }}
                  className={`rounded-r-lg border border-l-0 border-[#8c7366]/25 px-1.5 py-1.5 text-[10px] font-bold tracking-wider text-[#4a3933] transition cursor-pointer ${
                    active ? 'translate-x-1 shadow-md ring-1 ring-[var(--bujo-ink)]/25' : 'opacity-80 hover:opacity-100'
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
            aria-pressed={geminiChatMode}
            title="Activar o desactivar Modo Charla con Gemini en la hoja"
            onClick={() => {
              setGeminiError('');
              onUpdateNote(activeNote.id, { geminiChatMode: !geminiChatMode });
            }}
            className={`flex flex-col items-center gap-0.5 px-1.5 sm:px-3 py-1 rounded-xl cursor-pointer shrink-0 min-w-[46px] sm:min-w-[62px] transition ${
              geminiChatMode
                ? 'bg-[#8c64cc] text-white shadow-sm'
                : 'bg-[#efe6fb] dark:bg-[#3a2d4f] text-[#7348b5] dark:text-[#d9bfff] hover:brightness-95'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[10px] font-bold">Gemini</span>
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
