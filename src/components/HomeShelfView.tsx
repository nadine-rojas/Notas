import React, { useMemo, useState } from 'react';
import {
  Search,
  Gem,
  Plus,
  Lock,
  Pin,
  Edit3,
  ArrowUpDown,
  Camera,
  CheckSquare,
  StickyNote as StickyIcon,
  Settings,
  X,
  Trash2,
  Flame,
  Sun,
  Moon,
  Upload,
  BookOpen,
  Music,
} from 'lucide-react';
import { AppState, MoodId, Notebook } from '../types';
import { PetShopCategory } from '../data/petShop';
import { COVER_PRESETS, MOOD_OPTIONS, normalizeMoodId } from '../data/stickers';
import {
  countNotesInNotebook,
  filterNotesByQuery,
  formatShortDateEs,
  getTodayIso,
  sortNotebooks,
} from '../utils/journalHelpers';
import { idbDelete, idbSet } from '../utils/indexedDb';
import { CitrusMascot, MascotCornerCard } from './CitrusMascot';

const SOLID_COVER_SWATCHES = [
  { name: 'Durazno', cover: '#f7d6c2', spine: '#e3b297', clasp: '#fff0d6' },
  { name: 'Rosa leche', cover: '#f7ced9', spine: '#e2a3b4', clasp: '#fde8b0' },
  { name: 'Lavanda', cover: '#dcd3f5', spine: '#b8a8e3', clasp: '#f7d6e6' },
  { name: 'Matcha', cover: '#cfe6d3', spine: '#9ec4a5', clasp: '#fae4a8' },
  { name: 'Cielo', cover: '#cbe3f5', spine: '#99bede', clasp: '#fde6b2' },
  { name: 'Mantequilla', cover: '#f9eab8', spine: '#e3cc88', clasp: '#f7c5d3' },
];

interface HomeShelfViewProps {
  state: AppState;
  resolvedAvatarUrl: string;
  coverUrls: Record<string, string>;
  onCoverUrlLoaded: (key: string, dataUrl: string) => void;
  onToggleDarkMode: () => void;
  onOpenNotebook: (notebookId: string) => void;
  onOpenNote: (noteId: string) => void;
  onCreateNotebook: (nb: Omit<Notebook, 'id' | 'createdAt' | 'order'>) => void;
  onUpdateNotebook: (id: string, patch: Partial<Notebook>) => void;
  onDeleteNotebook: (id: string) => void;
  onTogglePinNote: (noteId: string) => void;
  onOpenSticky: () => void;
  onOpenPhotoBooth: () => void;
  onOpenQuickLists: () => void;
  onOpenMusic: () => void;
  onOpenProfile: () => void;
  onCreateQuickNote: () => void;
  onSelectDailyMood: (mood: MoodId) => void;
  onRenamePet: (name: string) => void;
  onToggleEquipPetItem: (category: PetShopCategory, itemId: string) => void;
  onOpenStore: () => void;
}

export const HomeShelfView: React.FC<HomeShelfViewProps> = ({
  state,
  resolvedAvatarUrl,
  coverUrls,
  onCoverUrlLoaded,
  onToggleDarkMode,
  onOpenNotebook,
  onOpenNote,
  onCreateNotebook,
  onUpdateNotebook,
  onDeleteNotebook,
  onTogglePinNote,
  onOpenSticky,
  onOpenPhotoBooth,
  onOpenQuickLists,
  onOpenMusic,
  onOpenProfile,
  onCreateQuickNote,
  onSelectDailyMood,
  onRenamePet,
  onToggleEquipPetItem,
  onOpenStore,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [sortMode, setSortMode] = useState<'manual' | 'recent' | 'title' | 'count'>('manual');
  const [notebookModal, setNotebookModal] = useState<{ open: boolean; editing: Notebook | null }>({
    open: false,
    editing: null,
  });

  // Modal form fields
  const [formTitle, setFormTitle] = useState('');
  const [formCoverColor, setFormCoverColor] = useState(SOLID_COVER_SWATCHES[0].cover);
  const [formSpineColor, setFormSpineColor] = useState(SOLID_COVER_SWATCHES[0].spine);
  const [formClaspColor, setFormClaspColor] = useState(SOLID_COVER_SWATCHES[0].clasp);
  const [formPresetImage, setFormPresetImage] = useState<string | undefined>(undefined);
  const [formCoverCrop, setFormCoverCrop] = useState<string | undefined>(undefined);
  const [formCustomCoverKey, setFormCustomCoverKey] = useState<string | undefined>(undefined);
  const [formCustomCoverPreview, setFormCustomCoverPreview] = useState<string | undefined>(undefined);
  const [formLocked, setFormLocked] = useState(false);
  const [formError, setFormError] = useState('');

  const sortedNotebooks = useMemo(
    () => sortNotebooks(state.notebooks, state.notes, sortMode),
    [state.notebooks, state.notes, sortMode]
  );

  const visibleNotes = useMemo(
    () => filterNotesByQuery(state.notes, searchQuery, onlyPinned),
    [state.notes, searchQuery, onlyPinned]
  );

  const openNewNotebookModal = () => {
    setFormTitle('');
    setFormCoverColor(SOLID_COVER_SWATCHES[0].cover);
    setFormSpineColor(SOLID_COVER_SWATCHES[0].spine);
    setFormClaspColor(SOLID_COVER_SWATCHES[0].clasp);
    setFormPresetImage(undefined);
    setFormCoverCrop(undefined);
    setFormCustomCoverKey(undefined);
    setFormCustomCoverPreview(undefined);
    setFormLocked(false);
    setFormError('');
    setNotebookModal({ open: true, editing: null });
  };

  const openEditNotebookModal = (nb: Notebook) => {
    setFormTitle(nb.title);
    setFormCoverColor(nb.coverColor);
    setFormSpineColor(nb.spineColor);
    setFormClaspColor(nb.claspColor);
    setFormPresetImage(nb.coverImage);
    setFormCoverCrop(nb.coverCrop);
    setFormCustomCoverKey(nb.coverImageKey);
    setFormCustomCoverPreview(nb.coverImageKey ? coverUrls[nb.coverImageKey] : undefined);
    setFormLocked(Boolean(nb.isLocked));
    setFormError('');
    setNotebookModal({ open: true, editing: nb });
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const key = `cover-${Date.now()}`;
      await idbSet('covers', key, dataUrl);
      onCoverUrlLoaded(key, dataUrl);
      setFormCustomCoverKey(key);
      setFormCustomCoverPreview(dataUrl);
      setFormPresetImage(undefined);
      setFormCoverCrop(undefined);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveCoverImage = async () => {
    setFormCustomCoverKey(undefined);
    setFormCustomCoverPreview(undefined);
    setFormPresetImage(undefined);
    setFormCoverCrop(undefined);
  };

  const handleSaveNotebook = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = formTitle.trim();
    if (!clean) {
      setFormError('Escribe un título para tu cuaderno.');
      return;
    }

    const patch = {
      title: clean,
      coverImage: formCustomCoverKey ? undefined : formPresetImage,
      coverImageKey: formCustomCoverKey,
      coverColor: formCoverColor,
      spineColor: formSpineColor,
      claspColor: formClaspColor,
      coverCrop: formCustomCoverKey ? undefined : formCoverCrop,
      isLocked: formLocked,
    };

    if (notebookModal.editing) {
      const oldKey = notebookModal.editing.coverImageKey;
      if (oldKey && oldKey !== formCustomCoverKey) {
        await idbDelete('covers', oldKey).catch(() => {});
      }
      onUpdateNotebook(notebookModal.editing.id, patch);
    } else {
      onCreateNotebook({ ...patch, isNew: true });
    }
    setNotebookModal({ open: false, editing: null });
  };

  const cycleSort = () => {
    const order: ('manual' | 'recent' | 'title' | 'count')[] = ['manual', 'recent', 'title', 'count'];
    setSortMode(order[(order.indexOf(sortMode) + 1) % order.length]);
  };

  const sortLabels: Record<typeof sortMode, string> = {
    manual: 'Manual',
    recent: 'Recientes',
    title: 'A–Z',
    count: 'Más notas',
  };

  const greetingText = state.settings.userName.trim()
    ? `Hola, ${state.settings.userName.trim()}`
    : 'Hola';

  const previewImageSrc = formCustomCoverPreview || formPresetImage;
  const previewCount = notebookModal.editing
    ? countNotesInNotebook(state.notes, notebookModal.editing.id)
    : 0;
  const todayIso = getTodayIso();
  const todayMood = normalizeMoodId(state.settings.dailyMoods?.[todayIso]) ?? 'happy';

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-28 md:pb-28">
      {/* Clean Essential Header */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Abrir perfil"
            className="w-12 h-12 rounded-full overflow-hidden border-2 border-[var(--bujo-border)] shadow-sm shrink-0 bg-[var(--bujo-surface-alt)] cursor-pointer hover:scale-[1.03] transition"
          >
            <img
              src={resolvedAvatarUrl}
              alt="Foto de perfil"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bujo-ink)] leading-tight truncate">
              {greetingText}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--bujo-ink-muted)] mt-0.5 flex items-center gap-2 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[#e58859]" />
                {state.settings.streakDays} {state.settings.streakDays === 1 ? 'día' : 'días'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Gem className="w-3.5 h-3.5 text-[var(--bujo-accent-strong)]" />
                {state.settings.gems} gemas
              </span>
            </p>
          </div>
        </div>

        {/* Search + Light/Dark + Settings */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64 lg:w-72">
            <Search className="w-4 h-4 text-[var(--bujo-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en mis notas..."
              aria-label="Buscar en mis notas"
              className="w-full rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] pl-10 pr-4 py-2.5 text-sm text-[var(--bujo-ink)] placeholder:text-[var(--bujo-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]/50 min-h-[44px]"
            />
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={state.settings.darkMode ? 'Activar modo claro' : 'Activar modo oscuro'}
            title={state.settings.darkMode ? 'Modo Claro' : 'Modo Oscuro'}
            className="md:hidden min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] transition shrink-0 cursor-pointer"
          >
            {state.settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Ajustes y seguridad"
            title="Perfil y Ajustes"
            className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] transition shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Calm Quick Access Bar */}
      <nav aria-label="Accesos rápidos" className="mt-6 flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={onOpenMusic}
          className="inline-flex items-center gap-2 rounded-2xl bg-[#efe6fb] dark:bg-[#3a2d4f] border border-[#c9b4ec] dark:border-[#634c8a] px-4 py-2 text-sm font-semibold text-[#6a41a8] dark:text-[#e1ccff] hover:brightness-95 transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <Music className="w-4 h-4" />
          <span>Música</span>
        </button>
        <button
          type="button"
          onClick={onOpenPhotoBooth}
          className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-4 py-2 text-sm font-medium text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <Camera className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
          <span>Polaroids</span>
        </button>
        <button
          type="button"
          onClick={onOpenQuickLists}
          className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-4 py-2 text-sm font-medium text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <CheckSquare className="w-4 h-4 text-[#6fa583]" />
          <span>Listas rápidas</span>
        </button>
        <button
          type="button"
          onClick={() => setOnlyPinned((prev) => !prev)}
          aria-pressed={onlyPinned}
          className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-medium transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
            onlyPinned
              ? 'bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] border-[var(--bujo-accent)] font-semibold'
              : 'bg-[var(--bujo-surface)] text-[var(--bujo-ink)] border-[var(--bujo-border)] hover:bg-[var(--bujo-accent-soft)]'
          }`}
        >
          <Pin className="w-4 h-4" />
          <span>Fijadas</span>
        </button>
        <button
          type="button"
          onClick={onOpenSticky}
          className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-4 py-2 text-sm font-medium text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition whitespace-nowrap shrink-0 cursor-pointer min-h-[42px]"
        >
          <StickyIcon className="w-4 h-4 text-[#b496e8]" />
          <span>Sticky Y2K</span>
        </button>
      </nav>

      {/* Cozy Interactive Citrus Mascot Corner */}
      <MascotCornerCard
        userName={state.settings.userName}
        petName={state.settings.petName || 'Yuzu'}
        currentMood={todayMood}
        darkMode={Boolean(state.settings.darkMode)}
        ownedPetItems={state.settings.ownedPetItems ?? []}
        equippedHat={state.settings.equippedHat ?? null}
        equippedGlasses={state.settings.equippedGlasses ?? null}
        equippedPlant={state.settings.equippedPlant ?? null}
        equippedWindow={state.settings.equippedWindow ?? null}
        onSelectMood={onSelectDailyMood}
        onRenamePet={onRenamePet}
        onToggleEquip={onToggleEquipPetItem}
        onOpenStore={onOpenStore}
      />

      {/* Section: Mis Cuadernos */}
      <section className="mt-10" aria-labelledby="shelf-heading">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h2 id="shelf-heading" className="font-display text-xl font-semibold text-[var(--bujo-ink)]">
            Mis Cuadernos
          </h2>
          {state.notebooks.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleSort}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-3.5 py-2 text-xs font-semibold text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface-alt)] transition whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{sortLabels[sortMode]}</span>
              </button>
              <button
                type="button"
                onClick={openNewNotebookModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] px-4 py-2 text-xs font-semibold hover:opacity-90 shadow-sm transition whitespace-nowrap cursor-pointer min-h-[40px]"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Cuaderno</span>
              </button>
            </div>
          )}
        </div>

        {state.notebooks.length === 0 ? (
          <div className="rounded-3xl bg-[var(--bujo-surface)] border border-dashed border-[var(--bujo-border)] px-6 py-16 text-center flex flex-col items-center justify-center gap-4 shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center">
              <BookOpen className="w-8 h-8" />
            </div>
            <div className="max-w-sm">
              <p className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
                Todavía no tienes cuadernos
              </p>
              <p className="text-sm text-[var(--bujo-ink-muted)] mt-1 leading-relaxed">
                ¡Crea el primero! Elige un color pastel o sube tu propia imagen de portada.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewNotebookModal}
              className="mt-1 inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] px-6 py-3 text-sm font-semibold hover:opacity-90 shadow-sm transition cursor-pointer min-h-[48px]"
            >
              <Plus className="w-5 h-5" />
              <span>Crear mi primer cuaderno</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-8 pt-1">
            {sortedNotebooks.map((nb) => {
              const count = countNotesInNotebook(state.notes, nb.id);
              const customSrc = nb.coverImageKey ? coverUrls[nb.coverImageKey] : undefined;
              const imgSrc = customSrc || nb.coverImage;
              const isCustom = Boolean(customSrc);

              return (
                <div key={nb.id} className="group flex flex-col">
                  <div className="relative pr-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenNotebook(nb.id)}
                      aria-label={`Abrir cuaderno ${nb.title}`}
                      className="relative w-full aspect-[3/4] rounded-l-md rounded-r-2xl overflow-hidden notebook-card-shadow text-left transition-transform duration-200 group-hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bujo-accent)]"
                      style={{ backgroundColor: nb.coverColor }}
                    >
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={nb.title}
                          referrerPolicy="no-referrer"
                          className={`w-full h-full object-cover transition-transform duration-300 ${
                            isCustom ? 'scale-100 group-hover:scale-[1.03]' : nb.coverCrop || 'scale-110'
                          }`}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center p-5">
                          <div className="w-full h-full rounded-xl border-2 border-dashed border-white/75 flex items-center justify-center text-center px-2">
                            <span className="font-hand text-2xl text-[#4a3933]/85 leading-snug">
                              {nb.title}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Left Spine & Stitched Seam */}
                      <div
                        className="absolute inset-y-0 left-0 w-4 sm:w-5 border-r border-black/15"
                        style={{
                          backgroundColor: nb.spineColor,
                          boxShadow: 'inset -2px 0 6px rgba(0,0,0,0.08)',
                        }}
                      />
                      <div className="absolute inset-y-2 left-[13px] sm:left-[17px] border-l border-dashed border-white/60 pointer-events-none" />

                      {/* Status indicator */}
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                        {nb.isNew && (
                          <span className="rounded-md bg-[#fff8dc]/95 border border-[#e3c76a] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#7a5b14] shadow-sm">
                            NEW
                          </span>
                        )}
                        {nb.isLocked && (
                          <span
                            aria-label="Cuaderno privado"
                            className="w-6 h-6 rounded-md bg-[var(--bujo-surface)]/95 border border-[var(--bujo-border)] text-[var(--bujo-ink)] flex items-center justify-center shadow-sm"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                    </button>

                    {/* Magnetic Clasp */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-0 w-7 h-10 rounded-r-xl rounded-l-md border border-[#5c473f]/35 shadow-md flex items-center justify-end pr-1.5"
                      style={{ backgroundColor: nb.claspColor }}
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-[#5c473f]/55 border border-white/65 shadow-inner" />
                    </div>
                  </div>

                  {/* Dashed Label */}
                  <div className="mt-3 rounded-xl bg-[var(--bujo-surface)] border border-dashed border-[var(--bujo-ink-muted)]/45 px-3 py-2 flex items-center justify-between gap-2 shadow-sm">
                    <button
                      type="button"
                      onClick={() => onOpenNotebook(nb.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div className="font-display text-[13px] sm:text-sm font-semibold text-[var(--bujo-ink)] leading-snug line-clamp-2">
                        {nb.title}
                      </div>
                      <div className="text-xs text-[var(--bujo-ink-muted)] tabular-nums">
                        Notas: {count}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Editar cuaderno ${nb.title}`}
                      onClick={() => openEditNotebookModal(nb)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] hover:text-[var(--bujo-ink)] transition shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section: Hoy (only displayed when notes exist or filtering) */}
      {(state.notes.length > 0 || searchQuery || onlyPinned) && (
        <section className="mt-12" aria-labelledby="today-heading">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 id="today-heading" className="font-display text-xl font-semibold text-[var(--bujo-ink)]">
              {onlyPinned ? 'Notas Fijadas' : searchQuery ? 'Resultados de búsqueda' : 'Recientes'}
            </h2>
            {state.notebooks.length > 0 && (
              <button
                type="button"
                onClick={onCreateQuickNote}
                className="text-sm font-semibold text-[var(--bujo-accent-strong)] hover:underline cursor-pointer whitespace-nowrap"
              >
                + Nueva página
              </button>
            )}
          </div>

          {visibleNotes.length === 0 ? (
            <div className="rounded-3xl bg-[var(--bujo-surface)] border border-dashed border-[var(--bujo-border)] p-8 text-center">
              <p className="text-sm text-[var(--bujo-ink-muted)]">
                No encontramos notas con ese filtro.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOnlyPinned(false);
                }}
                className="mt-3 text-sm font-semibold text-[var(--bujo-accent-strong)] hover:underline cursor-pointer"
              >
                Mostrar todo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleNotes.map((note) => {
                const notebook = state.notebooks.find((b) => b.id === note.notebookId);
                const isSecret = Boolean(note.isLocked || notebook?.isLocked);
                const normalizedMood = normalizeMoodId(note.mood);
                const moodMeta = normalizedMood
                  ? MOOD_OPTIONS.find((m) => m.id === normalizedMood)
                  : undefined;

                return (
                  <article
                    key={note.id}
                    className="rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-4 shadow-sm hover:shadow-md transition flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenNote(note.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <h3 className="font-display text-base font-semibold text-[var(--bujo-ink)] truncate flex items-center gap-1.5">
                          {isSecret && <Lock className="w-3.5 h-3.5 text-[var(--bujo-ink-muted)] shrink-0" />}
                          <span className="truncate">{note.title}</span>
                        </h3>
                        <p className="text-xs text-[var(--bujo-ink-muted)] mt-0.5 flex items-center gap-1.5 tabular-nums">
                          <span>{notebook?.title ?? 'Cuaderno'}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDateEs(note.date)}</span>
                        </p>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {moodMeta && normalizedMood && (
                          <span title={`Ánimo: ${moodMeta.label}`} className="inline-flex items-center">
                            <CitrusMascot mood={normalizedMood} size={26} />
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={note.isPinned ? `Desfijar nota ${note.title}` : `Fijar nota ${note.title}`}
                          onClick={() => onTogglePinNote(note.id)}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
                            note.isPinned
                              ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)]'
                              : 'text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)]'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <button type="button" onClick={() => onOpenNote(note.id)} className="text-left cursor-pointer">
                      <p
                        className={`text-sm text-[var(--bujo-ink-muted)] line-clamp-2 leading-relaxed ${
                          isSecret ? 'blur-[5px] select-none' : ''
                        }`}
                      >
                        {isSecret
                          ? 'Contenido privado protegido con patrón de seguridad.'
                          : note.content || 'Sin texto todavía...'}
                      </p>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* New / Edit Notebook Modal with Live Preview & Custom Cover Upload */}
      {notebookModal.open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveNotebook}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display text-xl font-semibold text-[var(--bujo-ink)]">
                {notebookModal.editing ? 'Editar cuaderno' : 'Nuevo cuaderno'}
              </h3>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setNotebookModal({ open: false, editing: null })}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-6 items-start">
              {/* Live Physical Notebook Preview */}
              <div className="mx-auto w-44">
                <div className="text-[11px] font-semibold text-[var(--bujo-ink-muted)] text-center mb-2">
                  Vista previa
                </div>
                <div className="relative pr-2.5">
                  <div
                    className="relative w-full aspect-[3/4] rounded-l-md rounded-r-2xl overflow-hidden notebook-card-shadow"
                    style={{ backgroundColor: formCoverColor }}
                  >
                    {previewImageSrc ? (
                      <img
                        src={previewImageSrc}
                        alt="Vista previa de portada"
                        className={`w-full h-full object-cover ${
                          formCustomCoverPreview ? 'scale-100' : formCoverCrop || 'scale-110'
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-4">
                        <div className="w-full h-full rounded-xl border-2 border-dashed border-white/75 flex items-center justify-center text-center px-2">
                          <span className="font-hand text-xl text-[#4a3933]/85 leading-snug">
                            {formTitle.trim() || 'Mi cuaderno'}
                          </span>
                        </div>
                      </div>
                    )}
                    <div
                      className="absolute inset-y-0 left-0 w-4 border-r border-black/15"
                      style={{ backgroundColor: formSpineColor }}
                    />
                    <div className="absolute inset-y-2 left-[13px] border-l border-dashed border-white/60 pointer-events-none" />
                    {formLocked && (
                      <span className="absolute top-2 right-2 w-6 h-6 rounded-md bg-[var(--bujo-surface)]/95 border border-[var(--bujo-border)] text-[var(--bujo-ink)] flex items-center justify-center shadow-sm">
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <div
                    className="pointer-events-none absolute top-1/2 -translate-y-1/2 right-0 w-6 h-9 rounded-r-xl rounded-l-md border border-[#5c473f]/35 shadow-md flex items-center justify-end pr-1"
                    style={{ backgroundColor: formClaspColor }}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#5c473f]/55 border border-white/65" />
                  </div>
                </div>
                <div className="mt-2.5 rounded-xl bg-[var(--bujo-surface-alt)] border border-dashed border-[var(--bujo-ink-muted)]/45 px-2.5 py-1.5 text-center">
                  <div className="font-display text-xs font-semibold text-[var(--bujo-ink)] truncate">
                    {formTitle.trim() || 'Mi cuaderno'}
                  </div>
                  <div className="text-[11px] text-[var(--bujo-ink-muted)] tabular-nums">
                    Notas: {previewCount}
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="space-y-4">
                <div>
                  <label htmlFor="nb-title" className="block text-xs font-semibold text-[var(--bujo-ink-muted)] mb-1.5">
                    Título del cuaderno
                  </label>
                  <input
                    id="nb-title"
                    type="text"
                    value={formTitle}
                    onChange={(e) => {
                      setFormTitle(e.target.value);
                      setFormError('');
                    }}
                    placeholder="Ej. Diario personal, Ideas, Viajes..."
                    className="w-full rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm text-[var(--bujo-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
                  />
                  {formError && <p className="text-xs text-[#d95b77] dark:text-[#ff8aa3] mt-1.5">{formError}</p>}
                </div>

                {/* Custom Cover Image Upload */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[var(--bujo-ink-muted)]">
                    Imagen de portada personalizada
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] border border-[var(--bujo-accent)]/35 px-4 py-2 text-xs font-semibold cursor-pointer hover:brightness-95 transition">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Subir imagen de portada</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                    {previewImageSrc && (
                      <button
                        type="button"
                        onClick={handleRemoveCoverImage}
                        className="rounded-xl px-3 py-2 text-xs font-semibold text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] hover:text-[#d95b77] cursor-pointer"
                      >
                        Quitar imagen
                      </button>
                    )}
                  </div>
                </div>

                {/* Solid Pastel Colors */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">
                    Color pastel liso (o base del lomo)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SOLID_COVER_SWATCHES.map((sw) => (
                      <button
                        key={sw.name}
                        type="button"
                        title={sw.name}
                        aria-label={`Color ${sw.name}`}
                        onClick={() => {
                          setFormCoverColor(sw.cover);
                          setFormSpineColor(sw.spine);
                          setFormClaspColor(sw.clasp);
                          setFormCustomCoverKey(undefined);
                          setFormCustomCoverPreview(undefined);
                          setFormPresetImage(undefined);
                          setFormCoverCrop(undefined);
                        }}
                        className={`w-8 h-8 rounded-full border-2 cursor-pointer transition hover:scale-110 ${
                          !previewImageSrc && formCoverColor === sw.cover
                            ? 'border-[var(--bujo-ink)] ring-2 ring-[var(--bujo-accent)]/40'
                            : 'border-white/70'
                        }`}
                        style={{ backgroundColor: sw.cover }}
                      />
                    ))}
                  </div>
                </div>

                {/* Illustrated Presets */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">
                    O elige una ilustración
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {COVER_PRESETS.filter((p) => p.image).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setFormCustomCoverKey(undefined);
                          setFormCustomCoverPreview(undefined);
                          setFormPresetImage(preset.image);
                          setFormCoverColor(preset.coverColor);
                          setFormSpineColor(preset.spineColor);
                          setFormClaspColor(preset.claspColor);
                          setFormCoverCrop(preset.cropClass);
                        }}
                        className={`rounded-xl overflow-hidden border-2 aspect-[3/4] cursor-pointer transition ${
                          !formCustomCoverPreview && formPresetImage === preset.image
                            ? 'border-[var(--bujo-accent)] ring-2 ring-[var(--bujo-accent)]/35'
                            : 'border-transparent hover:opacity-90'
                        }`}
                        style={{ backgroundColor: preset.coverColor }}
                      >
                        <img
                          src={preset.image}
                          alt={preset.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover scale-125"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-3 rounded-2xl bg-[var(--bujo-surface-alt)] px-4 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formLocked}
                    onChange={(e) => setFormLocked(e.target.checked)}
                    className="w-4 h-4 accent-[var(--bujo-accent)]"
                  />
                  <div className="text-sm">
                    <span className="font-semibold text-[var(--bujo-ink)] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Proteger con patrón secreto
                    </span>
                    <span className="block text-xs text-[var(--bujo-ink-muted)]">
                      Oculta el contenido con candado 3×3
                    </span>
                  </div>
                </label>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-[var(--bujo-border)] flex items-center justify-between gap-2">
              {notebookModal.editing ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteNotebook(notebookModal.editing!.id);
                    setNotebookModal({ open: false, editing: null });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#c95370] dark:text-[#ff8aa3] hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Eliminar
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNotebookModal({ open: false, editing: null })}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2.5 text-sm font-semibold bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] hover:opacity-90 cursor-pointer"
                >
                  Guardar cuaderno
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
