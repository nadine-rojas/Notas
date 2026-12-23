import { useEffect, useMemo, useState } from 'react';
import { Home, Calendar, Plus, Palette, User, Sun, Moon } from 'lucide-react';
import { AppState, AppView, JournalNote, MoodId, Notebook, StickyNote, ThemeId } from './types';
import { PetShopCategory } from './data/petShop';
import { APP_THEMES, DEFAULT_AVATAR } from './data/stickers';
import { createSeedState, loadPersistedState, savePersistedState } from './utils/seedData';
import { calculateStreakUpdate, getTodayIso } from './utils/journalHelpers';
import { idbDelete, idbGet, idbSet, registerUploadedFont } from './utils/indexedDb';
import { HomeShelfView } from './components/HomeShelfView';
import { CalendarView } from './components/CalendarView';
import { ThemeStoreView } from './components/ThemeStoreView';
import { ProfileView } from './components/ProfileView';
import { JournalEditorView } from './components/JournalEditorView';
import { Y2KStickyNotes } from './components/Y2KStickyNotes';
import { FloatingMusicPlayer } from './components/FloatingMusicPlayer';
import { PatternLockModal, PatternModalMode } from './components/PatternLockModal';
import { PhotoBoothModal, QuickListsModal } from './components/QuickModals';
import { OfflineNotice, PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [view, setView] = useState<AppView>('home');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [stickyVisible, setStickyVisible] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [photoBoothOpen, setPhotoBoothOpen] = useState(false);
  const [quickListsOpen, setQuickListsOpen] = useState(false);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set());
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string>(DEFAULT_AVATAR);
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});
  const [patternModal, setPatternModal] = useState<{
    mode: PatternModalMode;
    target?: { kind: 'notebook' | 'note'; id: string };
    title?: string;
  } | null>(null);

  // Persist state automatically to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  // Apply active theme CSS variables and dark mode class to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(state.settings.darkMode));
  }, [state.settings.darkMode]);

  // Hydrate custom profile photo from IndexedDB
  useEffect(() => {
    let alive = true;
    const loadAvatar = async () => {
      const key = state.settings.customAvatarKey;
      if (!key) {
        if (alive) setResolvedAvatarUrl(state.settings.avatarUrl || DEFAULT_AVATAR);
        return;
      }
      const dataUrl = await idbGet<string>('avatars', key);
      if (alive) setResolvedAvatarUrl(dataUrl || state.settings.avatarUrl || DEFAULT_AVATAR);
    };
    loadAvatar();
    return () => {
      alive = false;
    };
  }, [state.settings.customAvatarKey, state.settings.avatarUrl]);

  // Hydrate custom notebook cover images from IndexedDB
  useEffect(() => {
    let alive = true;
    const loadCovers = async () => {
      const keys = state.notebooks
        .map((nb) => nb.coverImageKey)
        .filter((k): k is string => Boolean(k));
      if (keys.length === 0) return;
      const loaded: Record<string, string> = {};
      for (const k of keys) {
        const dataUrl = await idbGet<string>('covers', k);
        if (dataUrl) loaded[k] = dataUrl;
      }
      if (alive && Object.keys(loaded).length > 0) {
        setCoverUrls((prev) => ({ ...prev, ...loaded }));
      }
    };
    loadCovers();
    return () => {
      alive = false;
    };
  }, [state.notebooks]);

  // Reload user-uploaded custom fonts from IndexedDB on boot
  useEffect(() => {
    const loadFonts = async () => {
      for (const meta of state.customFonts) {
        const buffer = await idbGet<ArrayBuffer>('fonts', meta.id);
        if (buffer) {
          try {
            await registerUploadedFont(meta.familyName, buffer);
          } catch {
            // Skip invalid cached font
          }
        }
      }
    };
    loadFonts();
  }, [state.customFonts]);

  const activeNote = useMemo(
    () => state.notes.find((n) => n.id === activeNoteId) ?? null,
    [state.notes, activeNoteId]
  );

  const activeNotebook = useMemo(
    () => (activeNote ? state.notebooks.find((b) => b.id === activeNote.notebookId) ?? null : null),
    [state.notebooks, activeNote]
  );

  const activeNotebookNotes = useMemo(
    () => (activeNotebook ? state.notes.filter((n) => n.notebookId === activeNotebook.id) : []),
    [state.notes, activeNotebook]
  );

  const toggleDarkMode = () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, darkMode: !prev.settings.darkMode },
    }));
  };

  const toggleSpellCheck = () => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, spellCheckEnabled: !prev.settings.spellCheckEnabled },
    }));
  };

  const handleToggleEquipPetItem = (category: PetShopCategory, itemId: string) => {
    setState((prev) => {
      const s = prev.settings;
      if (category === 'hat') {
        return { ...prev, settings: { ...s, equippedHat: s.equippedHat === itemId ? null : itemId } };
      }
      if (category === 'glasses') {
        return { ...prev, settings: { ...s, equippedGlasses: s.equippedGlasses === itemId ? null : itemId } };
      }
      if (category === 'plant') {
        return { ...prev, settings: { ...s, equippedPlant: s.equippedPlant === itemId ? null : itemId } };
      }
      return { ...prev, settings: { ...s, equippedWindow: s.equippedWindow === itemId ? null : itemId } };
    });
  };

  const handleBuyPetItem = (itemId: string, cost: number, category: PetShopCategory) => {
    setState((prev) => {
      const owned = prev.settings.ownedPetItems ?? [];
      if (owned.includes(itemId) || prev.settings.gems < cost) return prev;
      const nextSettings = {
        ...prev.settings,
        gems: prev.settings.gems - cost,
        ownedPetItems: [...owned, itemId],
      };
      if (category === 'hat') nextSettings.equippedHat = itemId;
      if (category === 'glasses') nextSettings.equippedGlasses = itemId;
      if (category === 'plant') nextSettings.equippedPlant = itemId;
      if (category === 'window') nextSettings.equippedWindow = itemId;
      return { ...prev, settings: nextSettings };
    });
  };

  const handleUploadAvatar = async (dataUrl: string) => {
    const previousKey = state.settings.customAvatarKey;
    const newKey = `avatar-${Date.now()}`;
    await idbSet('avatars', newKey, dataUrl);
    if (previousKey) {
      await idbDelete('avatars', previousKey);
    }
    setResolvedAvatarUrl(dataUrl);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, customAvatarKey: newKey },
    }));
  };

  const handleResetAvatar = async () => {
    const previousKey = state.settings.customAvatarKey;
    if (previousKey) {
      await idbDelete('avatars', previousKey);
    }
    setResolvedAvatarUrl(DEFAULT_AVATAR);
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, customAvatarKey: undefined, avatarUrl: DEFAULT_AVATAR },
    }));
  };

  const createNoteInNotebook = (notebookId: string, date = getTodayIso()): JournalNote => {
    const monthIndex = Number(date.split('-')[1]) - 1;
    const newNote: JournalNote = {
      id: `note-${Date.now()}`,
      notebookId,
      title: 'Nueva página de diario',
      content: '',
      date,
      monthIndex: Number.isNaN(monthIndex) ? new Date().getMonth() : monthIndex,
      mood: 'happy',
      paperType: 'dot',
      paperColor: '#fffdf7',
      fontFamily: '"Patrick Hand", cursive',
      fontSize: 19,
      textColor: '#4a3933',
      isPinned: false,
      isLocked: false,
      stickers: [],
      polaroids: [],
      textBlocks: [],
      widgets: [],
      voiceClips: [],
      updatedAt: new Date().toISOString(),
    };
    const today = getTodayIso();
    setState((prev) => {
      const streakRes = calculateStreakUpdate(
        prev.settings.lastCheckInDate,
        today,
        prev.settings.streakDays
      );
      return {
        ...prev,
        notes: [newNote, ...prev.notes],
        settings: {
          ...prev.settings,
          streakDays: streakRes.checkedIn ? streakRes.streak : prev.settings.streakDays,
          lastCheckInDate: streakRes.checkedIn ? today : prev.settings.lastCheckInDate,
          gems: prev.settings.gems + 2 + (streakRes.checkedIn ? streakRes.gemsBonus : 0),
        },
      };
    });
    return newNote;
  };

  const openNotebook = (notebookId: string) => {
    const nb = state.notebooks.find((b) => b.id === notebookId);
    if (!nb) return;
    if (nb.isLocked && state.settings.patternHash && !unlockedIds.has(nb.id)) {
      setPatternModal({ mode: 'unlock', target: { kind: 'notebook', id: nb.id }, title: nb.title });
      return;
    }
    const existing = state.notes.find((n) => n.notebookId === nb.id);
    if (existing) {
      setActiveNoteId(existing.id);
    } else {
      const created = createNoteInNotebook(nb.id);
      setActiveNoteId(created.id);
    }
    setView('editor');
  };

  const openNote = (noteId: string) => {
    const note = state.notes.find((n) => n.id === noteId);
    if (!note) return;
    const nb = state.notebooks.find((b) => b.id === note.notebookId);
    const needsLock = Boolean((note.isLocked || nb?.isLocked) && state.settings.patternHash);
    if (needsLock && !unlockedIds.has(note.id) && !(nb && unlockedIds.has(nb.id))) {
      setPatternModal({ mode: 'unlock', target: { kind: 'note', id: note.id }, title: note.title });
      return;
    }
    setActiveNoteId(note.id);
    setView('editor');
  };

  const handlePatternSuccess = (newHash?: string | null) => {
    const mode = patternModal?.mode;
    if ((mode === 'setup' || mode === 'change') && typeof newHash === 'string') {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, patternHash: newHash },
      }));
      setPatternModal(null);
      return;
    }
    if (mode === 'remove' && newHash === null) {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, patternHash: null },
      }));
      setUnlockedIds(new Set());
      setPatternModal(null);
      return;
    }
    const target = patternModal?.target;
    setPatternModal(null);
    if (!target) return;
    setUnlockedIds((prev) => new Set(prev).add(target.id));
    if (target.kind === 'notebook') {
      const existing = state.notes.find((n) => n.notebookId === target.id);
      if (existing) {
        setActiveNoteId(existing.id);
      } else {
        const created = createNoteInNotebook(target.id);
        setActiveNoteId(created.id);
      }
      setView('editor');
    } else {
      setActiveNoteId(target.id);
      setView('editor');
    }
  };

  const addStickyNote = () => {
    const newSticky: StickyNote = {
      id: `sticky-${Date.now()}`,
      title: 'Sticky Note',
      content: '',
      color: '#fff5b8',
      fontFamily: '"Patrick Hand", cursive',
      pinnedOnTop: true,
      minimized: false,
      maximized: false,
      x: 40 + (state.stickyNotes.length % 4) * 32,
      y: 90 + (state.stickyNotes.length % 4) * 28,
      zIndex: 50 + state.stickyNotes.length,
    };
    setState((prev) => ({ ...prev, stickyNotes: [...prev.stickyNotes, newSticky] }));
    setStickyVisible(true);
  };

  const openSticky = () => {
    if (state.stickyNotes.length === 0) {
      addStickyNote();
    } else {
      setStickyVisible(true);
    }
  };

  const cycleTheme = () => {
    const unlocked = state.settings.unlockedThemes;
    const idx = unlocked.indexOf(state.settings.theme);
    const next = unlocked[(idx + 1) % unlocked.length];
    setState((prev) => ({ ...prev, settings: { ...prev.settings, theme: next } }));
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `momo-bujo-backup-${getTodayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createQuickNote = (date = getTodayIso()) => {
    const targetNb = state.notebooks[0];
    if (targetNb) {
      const created = createNoteInNotebook(targetNb.id, date);
      setActiveNoteId(created.id);
      setView('editor');
      return;
    }
    const newNb: Notebook = {
      id: `nb-${Date.now()}`,
      title: 'Mi Cuaderno',
      coverColor: '#f6d6de',
      spineColor: '#e0aebc',
      claspColor: '#d996a7',
      isLocked: false,
      isNew: true,
      createdAt: new Date().toISOString(),
      order: 0,
    };
    const monthIndex = Number(date.split('-')[1]) - 1;
    const newNote: JournalNote = {
      id: `note-${Date.now() + 1}`,
      notebookId: newNb.id,
      title: 'Nueva página de diario',
      content: '',
      date,
      monthIndex: Number.isNaN(monthIndex) ? new Date().getMonth() : monthIndex,
      mood: 'happy',
      paperType: 'dot',
      paperColor: '#fffdf7',
      fontFamily: '"Patrick Hand", cursive',
      fontSize: 19,
      textColor: '#4a3933',
      isPinned: false,
      isLocked: false,
      stickers: [],
      polaroids: [],
      textBlocks: [],
      widgets: [],
      voiceClips: [],
      updatedAt: new Date().toISOString(),
    };
    const today = getTodayIso();
    setState((prev) => {
      const streakRes = calculateStreakUpdate(
        prev.settings.lastCheckInDate,
        today,
        prev.settings.streakDays
      );
      return {
        ...prev,
        notebooks: [newNb],
        notes: [newNote],
        settings: {
          ...prev.settings,
          streakDays: streakRes.checkedIn ? streakRes.streak : prev.settings.streakDays,
          lastCheckInDate: streakRes.checkedIn ? today : prev.settings.lastCheckInDate,
          gems: prev.settings.gems + 2 + (streakRes.checkedIn ? streakRes.gemsBonus : 0),
        },
      };
    });
    setActiveNoteId(newNote.id);
    setView('editor');
  };

  return (
    <div className="min-h-screen bujo-desk-bg text-[var(--bujo-ink)] flex flex-col">
      {/* Desktop Top Navigation Rail */}
      {view !== 'editor' && (
        <div className="hidden md:flex items-center justify-between max-w-6xl w-full mx-auto px-6 lg:px-8 pt-4 pb-1">
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-display text-lg font-bold tracking-tight text-[var(--bujo-ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Momo Bujo
          </button>
          <nav aria-label="Navegación principal" className="flex items-center gap-6 text-sm font-medium">
            {(
              [
                { id: 'home', label: 'Inicio' },
                { id: 'calendar', label: 'Calendario' },
                { id: 'themes', label: 'Estilos' },
                { id: 'profile', label: 'Perfil' },
              ] as { id: AppView; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition cursor-pointer ${
                  view === item.id
                    ? 'text-[var(--bujo-accent-strong)] font-semibold border-b-2 border-[var(--bujo-accent)]'
                    : 'text-[var(--bujo-ink-muted)] hover:text-[var(--bujo-ink)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleDarkMode}
              title={state.settings.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={state.settings.darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="w-9 h-9 rounded-xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] transition cursor-pointer"
            >
              {state.settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <PWAInstallButton compact />
          </div>
        </div>
      )}

      {/* Active View */}
      <div className="flex-1">
        {view === 'home' && (
          <HomeShelfView
            state={state}
            resolvedAvatarUrl={resolvedAvatarUrl}
            coverUrls={coverUrls}
            onCoverUrlLoaded={(key, dataUrl) =>
              setCoverUrls((prev) => ({ ...prev, [key]: dataUrl }))
            }
            onToggleDarkMode={toggleDarkMode}
            onOpenNotebook={openNotebook}
            onOpenNote={openNote}
            onCreateNotebook={(nb) => {
              const newNb: Notebook = {
                ...nb,
                id: `nb-${Date.now()}`,
                createdAt: new Date().toISOString(),
                order: state.notebooks.length,
              };
              setState((prev) => ({
                ...prev,
                notebooks: [...prev.notebooks, newNb],
              }));
            }}
            onUpdateNotebook={(id, patch) =>
              setState((prev) => ({
                ...prev,
                notebooks: prev.notebooks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
              }))
            }
            onDeleteNotebook={(id) => {
              const nb = state.notebooks.find((b) => b.id === id);
              if (nb?.coverImageKey) {
                idbDelete('covers', nb.coverImageKey).catch(() => {});
                setCoverUrls((prev) => {
                  const next = { ...prev };
                  delete next[nb.coverImageKey!];
                  return next;
                });
              }
              setState((prev) => ({
                ...prev,
                notebooks: prev.notebooks.filter((b) => b.id !== id),
                notes: prev.notes.filter((n) => n.notebookId !== id),
              }));
            }}
            onTogglePinNote={(noteId) =>
              setState((prev) => ({
                ...prev,
                notes: prev.notes.map((n) => (n.id === noteId ? { ...n, isPinned: !n.isPinned } : n)),
              }))
            }
            onOpenSticky={openSticky}
            onOpenPhotoBooth={() => setPhotoBoothOpen(true)}
            onOpenQuickLists={() => setQuickListsOpen(true)}
            onOpenMusic={() => setMusicOpen(true)}
            onOpenProfile={() => setView('profile')}
            onCreateQuickNote={() => createQuickNote()}
            onSelectDailyMood={(mood: MoodId) => {
              const today = getTodayIso();
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  dailyMoods: { ...(prev.settings.dailyMoods ?? {}), [today]: mood },
                },
              }));
            }}
            onRenamePet={(name: string) =>
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, petName: name },
              }))
            }
            onToggleEquipPetItem={handleToggleEquipPetItem}
            onOpenStore={() => setView('themes')}
          />
        )}

        {view === 'editor' && activeNote && activeNotebook && (
          <JournalEditorView
            state={state}
            notebook={activeNotebook}
            notebookNotes={activeNotebookNotes}
            activeNote={activeNote}
            onBack={() => setView('home')}
            onSelectNote={(noteId) => setActiveNoteId(noteId)}
            onCreatePage={() => {
              const created = createNoteInNotebook(activeNotebook.id);
              setActiveNoteId(created.id);
            }}
            onUpdateNote={(noteId, patch) =>
              setState((prev) => ({
                ...prev,
                notes: prev.notes.map((n) =>
                  n.id === noteId ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n
                ),
              }))
            }
            onDeleteNote={(noteId) => {
              const remaining = state.notes.filter((n) => n.id !== noteId);
              setState((prev) => ({ ...prev, notes: remaining }));
              const sibling = remaining.find((n) => n.notebookId === activeNotebook.id);
              if (sibling) {
                setActiveNoteId(sibling.id);
              } else {
                setActiveNoteId(null);
                setView('home');
              }
            }}
            onAddCustomFont={(meta) =>
              setState((prev) => ({ ...prev, customFonts: [...prev.customFonts, meta] }))
            }
            onAddCustomStickers={(items) =>
              setState((prev) => ({ ...prev, customStickerIds: [...prev.customStickerIds, ...items] }))
            }
            onAddPhotoMeta={(meta) =>
              setState((prev) => ({ ...prev, savedPhotos: [meta, ...prev.savedPhotos] }))
            }
            onSaveTemplate={(tpl) =>
              setState((prev) => ({ ...prev, customTemplates: [...prev.customTemplates, tpl] }))
            }
            onAddResource={(res) =>
              setState((prev) => ({ ...prev, resources: [...prev.resources, res] }))
            }
            onDeleteResource={(id) =>
              setState((prev) => ({ ...prev, resources: prev.resources.filter((r) => r.id !== id) }))
            }
            onCycleTheme={cycleTheme}
            onOpenPhotoBooth={() => setPhotoBoothOpen(true)}
            onOpenSticky={openSticky}
            onOpenMusic={() => setMusicOpen(true)}
            onToggleDarkMode={toggleDarkMode}
            onRequestPatternSetup={() => setPatternModal({ mode: 'setup', title: 'Crea tu patrón secreto' })}
          />
        )}

        {view === 'calendar' && (
          <CalendarView
            notes={state.notes}
            dailyMoods={state.settings.dailyMoods ?? {}}
            darkMode={Boolean(state.settings.darkMode)}
            hatId={state.settings.equippedHat ?? null}
            glassesId={state.settings.equippedGlasses ?? null}
            onToggleDarkMode={toggleDarkMode}
            onSetDailyMood={(isoDate: string, mood: MoodId) =>
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  dailyMoods: { ...(prev.settings.dailyMoods ?? {}), [isoDate]: mood },
                },
              }))
            }
            onOpenNote={openNote}
            onCreateNoteForDate={(isoDate) => createQuickNote(isoDate)}
          />
        )}

        {view === 'themes' && (
          <ThemeStoreView
            currentTheme={state.settings.theme}
            unlockedThemes={state.settings.unlockedThemes}
            gems={state.settings.gems}
            petName={state.settings.petName || 'Yuzu'}
            darkMode={Boolean(state.settings.darkMode)}
            ownedPetItems={state.settings.ownedPetItems ?? []}
            equippedHat={state.settings.equippedHat ?? null}
            equippedGlasses={state.settings.equippedGlasses ?? null}
            equippedPlant={state.settings.equippedPlant ?? null}
            equippedWindow={state.settings.equippedWindow ?? null}
            onSelectTheme={(theme: ThemeId) =>
              setState((prev) => ({ ...prev, settings: { ...prev.settings, theme } }))
            }
            onUnlockTheme={(theme: ThemeId, cost: number) => {
              if (!APP_THEMES.find((t) => t.id === theme) || state.settings.gems < cost) return;
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  gems: prev.settings.gems - cost,
                  theme,
                  unlockedThemes: prev.settings.unlockedThemes.includes(theme)
                    ? prev.settings.unlockedThemes
                    : [...prev.settings.unlockedThemes, theme],
                },
              }));
            }}
            onBuyPetItem={handleBuyPetItem}
            onToggleEquipPetItem={handleToggleEquipPetItem}
          />
        )}

        {view === 'profile' && (
          <ProfileView
            state={state}
            resolvedAvatarUrl={resolvedAvatarUrl}
            onUpdateName={(name) =>
              setState((prev) => ({ ...prev, settings: { ...prev.settings, userName: name } }))
            }
            onUpdatePetName={(name) =>
              setState((prev) => ({ ...prev, settings: { ...prev.settings, petName: name } }))
            }
            onUploadAvatar={handleUploadAvatar}
            onResetAvatar={handleResetAvatar}
            onToggleDarkMode={toggleDarkMode}
            onToggleSpellCheck={toggleSpellCheck}
            onConfigurePattern={() => setPatternModal({ mode: 'setup', title: 'Configurar patrón secreto' })}
            onRequestChangePattern={() => setPatternModal({ mode: 'change', title: 'Cambiar patrón secreto' })}
            onRequestRemovePattern={() => setPatternModal({ mode: 'remove', title: 'Quitar patrón secreto' })}
            onExportBackup={exportBackup}
            onImportBackup={(nextState: AppState) => {
              setState(nextState);
              setUnlockedIds(new Set());
              setActiveNoteId(null);
            }}
            onResetApp={() => {
              const seed = createSeedState();
              setState(seed);
              setResolvedAvatarUrl(DEFAULT_AVATAR);
              setCoverUrls({});
              setUnlockedIds(new Set());
              setActiveNoteId(null);
              setView('home');
            }}
          />
        )}
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (when not inside editor) */}
      {view !== 'editor' && (
        <nav
          aria-label="Navegación inferior"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bujo-surface)]/95 backdrop-blur-md border-t border-[var(--bujo-border)] px-2 h-16 pb-safe grid grid-cols-5 items-center"
        >
          <button
            type="button"
            onClick={() => setView('home')}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              view === 'home' ? 'text-[var(--bujo-accent-strong)]' : 'text-[var(--bujo-ink-muted)]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Inicio</span>
          </button>
          <button
            type="button"
            onClick={() => setView('calendar')}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              view === 'calendar' ? 'text-[var(--bujo-accent-strong)]' : 'text-[var(--bujo-ink-muted)]'
            }`}
          >
            <Calendar className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Calendario</span>
          </button>
          <div className="flex items-center justify-center">
            <button
              type="button"
              aria-label="Crear nota rápida"
              onClick={() => createQuickNote()}
              className="-mt-6 w-14 h-14 rounded-2xl bg-[var(--bujo-accent)] text-white shadow-lg border-4 border-[var(--bujo-bg)] flex items-center justify-center active:scale-95 transition cursor-pointer"
            >
              <Plus className="w-7 h-7" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setView('themes')}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              view === 'themes' ? 'text-[var(--bujo-accent-strong)]' : 'text-[var(--bujo-ink-muted)]'
            }`}
          >
            <Palette className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Estilos</span>
          </button>
          <button
            type="button"
            onClick={() => setView('profile')}
            className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
              view === 'profile' ? 'text-[var(--bujo-accent-strong)]' : 'text-[var(--bujo-ink-muted)]'
            }`}
          >
            <User className="w-5 h-5" />
            <span className="text-[10px] font-semibold">Perfil</span>
          </button>
        </nav>
      )}

      {/* Retro Y2K Floating Sticky Notes */}
      <Y2KStickyNotes
        notes={state.stickyNotes}
        visible={stickyVisible}
        onCloseAll={() => setStickyVisible(false)}
        onAdd={addStickyNote}
        onUpdate={(id, patch) =>
          setState((prev) => ({
            ...prev,
            stickyNotes: prev.stickyNotes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
          }))
        }
        onDelete={(id) =>
          setState((prev) => ({
            ...prev,
            stickyNotes: prev.stickyNotes.filter((s) => s.id !== id),
          }))
        }
        onFocus={(id) =>
          setState((prev) => {
            const maxZ = Math.max(40, ...prev.stickyNotes.map((n) => n.zIndex));
            return {
              ...prev,
              stickyNotes: prev.stickyNotes.map((s) => (s.id === id ? { ...s, zIndex: maxZ + 1 } : s)),
            };
          })
        }
      />

      {/* Persistent Floating & Collapsible Music Player */}
      <FloatingMusicPlayer
        open={musicOpen}
        musicUrl={state.settings.musicUrl ?? ''}
        onSaveMusicUrl={(url: string) =>
          setState((prev) => ({
            ...prev,
            settings: { ...prev.settings, musicUrl: url },
          }))
        }
        onReopen={() => setMusicOpen(true)}
        onClose={() => setMusicOpen(false)}
      />

      {/* Photo Booth / Polaroids Modal */}
      {photoBoothOpen && (
        <PhotoBoothModal
          photos={state.savedPhotos}
          onClose={() => setPhotoBoothOpen(false)}
          onAddPhotoMeta={(meta) =>
            setState((prev) => ({ ...prev, savedPhotos: [meta, ...prev.savedPhotos] }))
          }
          onDeletePhoto={(id) =>
            setState((prev) => ({ ...prev, savedPhotos: prev.savedPhotos.filter((p) => p.id !== id) }))
          }
          onInsertToActiveNote={
            activeNote && view === 'editor'
              ? (photo) => {
                  setState((prev) => ({
                    ...prev,
                    notes: prev.notes.map((n) =>
                      n.id === activeNote.id
                        ? {
                            ...n,
                            polaroids: [
                              ...n.polaroids,
                              {
                                id: `pol-${Date.now()}`,
                                imageId: photo.id,
                                caption: photo.caption,
                                dateLabel: photo.dateLabel,
                                x: 70,
                                y: 240,
                                rotation: -4,
                              },
                            ],
                          }
                        : n
                    ),
                  }));
                  setPhotoBoothOpen(false);
                }
              : undefined
          }
        />
      )}

      {/* Quick Lists Modal */}
      {quickListsOpen && (
        <QuickListsModal
          items={state.quickLists}
          onClose={() => setQuickListsOpen(false)}
          onAdd={(text, category) =>
            setState((prev) => ({
              ...prev,
              quickLists: [...prev.quickLists, { id: `ql-${Date.now()}`, text, category, done: false }],
            }))
          }
          onToggle={(id) =>
            setState((prev) => ({
              ...prev,
              quickLists: prev.quickLists.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
            }))
          }
          onDelete={(id) =>
            setState((prev) => ({
              ...prev,
              quickLists: prev.quickLists.filter((i) => i.id !== id),
            }))
          }
        />
      )}

      {/* 3x3 Pattern Lock Modal */}
      {patternModal && (
        <PatternLockModal
          mode={patternModal.mode}
          storedHash={state.settings.patternHash}
          title={patternModal.title}
          onSuccess={handlePatternSuccess}
          onCancel={() => setPatternModal(null)}
        />
      )}

      <OfflineNotice />
    </div>
  );
}
