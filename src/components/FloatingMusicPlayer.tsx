import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Music,
  X,
  Minimize2,
  ExternalLink,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Plus,
  Globe,
  Disc3,
  Trash2,
  Loader2,
  ListMusic,
  Repeat,
  Repeat1,
} from 'lucide-react';
import type { SavedMusicRecord } from '../types';
import { clampFloatingWidgetPos, sanitizeExternalUrl } from '../utils/journalHelpers';
import {
  deleteMusicTrack,
  getAllMusicTracks,
  saveMusicTrack,
  updateMusicTrackDuration,
} from '../utils/indexedDb';
import {
  cleanTrackTitle,
  formatAudioTime,
  formatUploadDateEs,
  isSupportedAudioFile,
  resolveNextTrackIndex,
  resolveTrackStateAfterDelete,
  sortTracksChronologically,
} from '../utils/musicHelpers';

interface FloatingMusicPlayerProps {
  open: boolean;
  musicUrl: string;
  onSaveMusicUrl: (url: string) => void;
  onReopen?: () => void;
  onClose: () => void;
}

function probeAudioDuration(file: Blob): Promise<number> {
  return new Promise((resolve) => {
    if (typeof Audio === 'undefined') {
      resolve(0);
      return;
    }
    const tempUrl = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = 'metadata';
    let settled = false;

    const finish = (sec: number) => {
      if (settled) return;
      settled = true;
      probe.removeAttribute('src');
      probe.load();
      URL.revokeObjectURL(tempUrl);
      resolve(Number.isFinite(sec) && sec > 0 ? sec : 0);
    };

    const timer = window.setTimeout(() => finish(0), 2500);
    probe.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(probe.duration);
    };
    probe.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
    probe.src = tempUrl;
  });
}

const EqualizerBars: React.FC<{ active: boolean }> = ({ active }) => (
  <span className="inline-flex items-end gap-[2px] h-3.5 w-3.5 shrink-0" aria-hidden="true">
    <span className={`w-[3px] h-full rounded-full bg-current ${active ? 'eq-bar' : 'scale-y-50'}`} />
    <span className={`w-[3px] h-full rounded-full bg-current ${active ? 'eq-bar eq-bar-2' : 'scale-y-90'}`} />
    <span className={`w-[3px] h-full rounded-full bg-current ${active ? 'eq-bar eq-bar-3' : 'scale-y-40'}`} />
  </span>
);

/**
 * Persistent floating & collapsible music player mounted at App root.
 * Stores uploaded audio blobs permanently inside IndexedDB ('saved_music')
 * and keeps the <audio> element alive while navigating or writing notes.
 */
export const FloatingMusicPlayer: React.FC<FloatingMusicPlayerProps> = ({
  open,
  musicUrl,
  onSaveMusicUrl,
  onReopen,
  onClose,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [tab, setTab] = useState<'library' | 'web'>('library');
  const [urlInput, setUrlInput] = useState(musicUrl);
  const [urlError, setUrlError] = useState('');

  // Permanent IndexedDB audio library state
  const [tracks, setTracks] = useState<SavedMusicRecord[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [savingUploads, setSavingUploads] = useState(false);
  const [libraryError, setLibraryError] = useState('');
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const [bubblePos, setBubblePos] = useState<{ x: number; y: number }>(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const fallback = clampFloatingWidgetPos(vw - 68, vh - 148, 52, 52, vw, vh, 12);
    if (typeof window === 'undefined') return fallback;
    try {
      const saved = window.localStorage.getItem('momo_bujo_music_bubble_pos_v1');
      if (!saved) return fallback;
      const parsed = JSON.parse(saved) as { x?: number; y?: number };
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return clampFloatingWidgetPos(parsed.x, parsed.y, 52, 52, vw, vh, 12);
      }
    } catch {
      // Ignore malformed position
    }
    return fallback;
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());
  const loadedTrackIdRef = useRef<string | null>(null);
  const wantPlayRef = useRef(false);
  const isSwitchingTrackRef = useRef(false);
  const bubbleDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = repeatOne;
    }
  }, [repeatOne]);

  useEffect(() => {
    const onResize = () => {
      setBubblePos((prev) =>
        clampFloatingWidgetPos(prev.x, prev.y, 52, 52, window.innerWidth, window.innerHeight, 12)
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const startBubbleDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    bubbleDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: bubblePos.x,
      origY: bubblePos.y,
      moved: false,
    };

    const handleMove = (ev: PointerEvent) => {
      const d = bubbleDragRef.current;
      if (!d) return;
      const dx = ev.clientX - d.startX;
      const dy = ev.clientY - d.startY;
      if (Math.hypot(dx, dy) > 5) d.moved = true;
      if (!d.moved) return;
      const next = clampFloatingWidgetPos(
        d.origX + dx,
        d.origY + dy,
        52,
        52,
        window.innerWidth,
        window.innerHeight,
        12
      );
      setBubblePos(next);
    };

    const handleUp = () => {
      const d = bubbleDragRef.current;
      bubbleDragRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
      if (d && !d.moved) {
        if (minimized) setMinimized(false);
        if (!open) onReopen?.();
      } else if (d && d.moved) {
        setBubblePos((latest) => {
          try {
            window.localStorage.setItem('momo_bujo_music_bubble_pos_v1', JSON.stringify(latest));
          } catch {
            // Ignore storage errors
          }
          return latest;
        });
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
  };

  const getTrackObjectUrl = useCallback((track: SavedMusicRecord | undefined): string | undefined => {
    if (!track) return undefined;
    const cached = objectUrlsRef.current.get(track.id);
    if (cached) return cached;
    const url = URL.createObjectURL(track.blob);
    objectUrlsRef.current.set(track.id, url);
    return url;
  }, []);

  // Revoke all temporary ObjectURLs on unmount
  useEffect(() => {
    const map = objectUrlsRef.current;
    return () => {
      map.forEach((url) => URL.revokeObjectURL(url));
      map.clear();
    };
  }, []);

  // Hydrate saved songs automatically from IndexedDB on boot
  useEffect(() => {
    let alive = true;
    const hydrate = async () => {
      try {
        const stored = await getAllMusicTracks();
        if (!alive) return;
        const sorted = sortTracksChronologically(stored);
        setTracks(sorted);
        if (sorted.length > 0) {
          setCurrentTrackId((prev) => (prev && sorted.some((t) => t.id === prev) ? prev : sorted[0].id));
        }
      } catch {
        if (alive) {
          setLibraryError('No se pudo cargar tu biblioteca musical guardada.');
        }
      } finally {
        if (alive) setLoadingLibrary(false);
      }
    };
    hydrate();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    setUrlInput(musicUrl);
  }, [musicUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const currentIdx = useMemo(
    () => (currentTrackId ? tracks.findIndex((t) => t.id === currentTrackId) : -1),
    [tracks, currentTrackId]
  );

  const currentTrack = currentIdx >= 0 ? tracks[currentIdx] : undefined;
  const currentAudioSrc = useMemo(() => getTrackObjectUrl(currentTrack), [currentTrack, getTrackObjectUrl]);

  // Synchronize <audio> element when active track changes
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    if (!currentTrack || !currentAudioSrc) {
      loadedTrackIdRef.current = null;
      wantPlayRef.current = false;
      el.pause();
      el.removeAttribute('src');
      el.load();
      setProgress({ current: 0, duration: 0 });
      return;
    }

    if (loadedTrackIdRef.current !== currentTrack.id) {
      loadedTrackIdRef.current = currentTrack.id;
      isSwitchingTrackRef.current = true;
      el.src = currentAudioSrc;
      el.load();
      isSwitchingTrackRef.current = false;
      setProgress({ current: 0, duration: currentTrack.duration || 0 });
      if (wantPlayRef.current) {
        el.play()
          .then(() => setPlaying(true))
          .catch(() => {
            wantPlayRef.current = false;
            setPlaying(false);
          });
      }
    }
  }, [currentTrack, currentAudioSrc]);

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) {
      setUrlError('');
      onSaveMusicUrl('');
      return;
    }
    const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const safe = sanitizeExternalUrl(candidate);
    if (!safe) {
      setUrlError('Escribe una URL válida (ej. https://open.spotify.com/... o tu web de música).');
      return;
    }
    setUrlError('');
    setUrlInput(safe);
    onSaveMusicUrl(safe);
  };

  const handleUploadTracks = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const validFiles = files.filter((file) => isSupportedAudioFile(file));
    if (validFiles.length === 0) {
      setLibraryError('Selecciona archivos de audio compatibles (.mp3, .wav, .ogg, .m4a).');
      return;
    }

    setLibraryError(
      validFiles.length < files.length
        ? 'Algunos archivos se omitieron por no ser audio compatible (.mp3, .wav, .ogg, .m4a).'
        : ''
    );
    setSavingUploads(true);
    setTab('library');

    try {
      const baseTime = Date.now();
      const created: SavedMusicRecord[] = [];

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const duration = await probeAudioDuration(file);
        const record: SavedMusicRecord = {
          id: `music-${baseTime}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          name: cleanTrackTitle(file.name),
          fileName: file.name,
          mimeType: file.type || 'audio/mpeg',
          duration,
          size: file.size,
          uploadedAt: new Date(baseTime + i).toISOString(),
          blob: file,
        };
        await saveMusicTrack(record);
        created.push(record);
      }

      setTracks((prev) => sortTracksChronologically([...prev, ...created]));
      if (!currentTrackId && created.length > 0) {
        setCurrentTrackId(created[0].id);
      }
    } catch {
      setLibraryError('No se pudieron guardar las canciones. Verifica el espacio disponible.');
    } finally {
      setSavingUploads(false);
    }
  };

  const toggleCurrentPlay = () => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    if (playing) {
      wantPlayRef.current = false;
      el.pause();
      setPlaying(false);
    } else {
      wantPlayRef.current = true;
      el.play()
        .then(() => setPlaying(true))
        .catch(() => {
          wantPlayRef.current = false;
          setPlaying(false);
        });
    }
  };

  const handleTrackRowPlayPause = (track: SavedMusicRecord) => {
    const el = audioRef.current;
    if (track.id === currentTrackId) {
      toggleCurrentPlay();
      return;
    }
    wantPlayRef.current = true;
    setCurrentTrackId(track.id);
    setPlaying(true);
    if (el && loadedTrackIdRef.current === track.id) {
      el.play().catch(() => {
        wantPlayRef.current = false;
        setPlaying(false);
      });
    }
  };

  const skipTrack = (direction: 'next' | 'prev') => {
    if (tracks.length === 0) return;
    const nextIdx = resolveNextTrackIndex(currentIdx, tracks.length, direction);
    if (nextIdx < 0) return;
    const nextTrack = tracks[nextIdx];
    const el = audioRef.current;
    if (tracks.length === 1 && el) {
      el.currentTime = 0;
      wantPlayRef.current = true;
      el.play()
        .then(() => setPlaying(true))
        .catch(() => {
          wantPlayRef.current = false;
          setPlaying(false);
        });
      return;
    }
    wantPlayRef.current = true;
    setCurrentTrackId(nextTrack.id);
    setPlaying(true);
  };

  const handleDeleteTrack = async (track: SavedMusicRecord) => {
    try {
      await deleteMusicTrack(track.id);
    } catch {
      setLibraryError('No se pudo eliminar la canción.');
      return;
    }

    const oldUrl = objectUrlsRef.current.get(track.id);
    if (oldUrl) {
      URL.revokeObjectURL(oldUrl);
      objectUrlsRef.current.delete(track.id);
    }

    const { nextTracks, nextCurrentId, wasCurrentDeleted } = resolveTrackStateAfterDelete(
      tracks,
      currentTrackId,
      track.id
    );
    setTracks(nextTracks);

    if (wasCurrentDeleted) {
      const keepPlaying = playing && nextCurrentId !== null;
      wantPlayRef.current = keepPlaying;
      setCurrentTrackId(nextCurrentId);
      setPlaying(keepPlaying);
      if (nextCurrentId === null) {
        setProgress({ current: 0, duration: 0 });
      }
    }
  };

  const safeEmbedUrl = sanitizeExternalUrl(musicUrl);
  const showBubble = (open && minimized) || (!open && playing && Boolean(currentTrack));

  return (
    <>
      {/* Always-mounted persistent <audio> element so playback survives navigation & panel close */}
      <audio
        ref={audioRef}
        preload="metadata"
        loop={repeatOne}
        onLoadedMetadata={(e) => {
          const realDuration = e.currentTarget.duration;
          if (!currentTrack || !Number.isFinite(realDuration) || realDuration <= 0) return;
          setProgress((prev) => ({ ...prev, duration: realDuration }));
          if (!currentTrack.duration || Math.abs(currentTrack.duration - realDuration) > 0.5) {
            setTracks((prev) =>
              prev.map((t) => (t.id === currentTrack.id ? { ...t, duration: realDuration } : t))
            );
            updateMusicTrackDuration(currentTrack.id, realDuration).catch(() => {});
          }
        }}
        onTimeUpdate={(e) =>
          setProgress({
            current: e.currentTarget.currentTime,
            duration: e.currentTarget.duration || currentTrack?.duration || 0,
          })
        }
        onPlay={() => setPlaying(true)}
        onPause={() => {
          if (!isSwitchingTrackRef.current && !audioRef.current?.ended) {
            wantPlayRef.current = false;
            setPlaying(false);
          }
        }}
        onEnded={() => {
          if (repeatOne) {
            const el = audioRef.current;
            if (el) {
              el.currentTime = 0;
              el.play().catch(() => {});
            }
            return;
          }
          if (tracks.length === 0) return;
          skipTrack('next');
        }}
      />

      {/* Draggable circular floating music button (collapsed or playing in background) */}
      {showBubble && (
        <button
          type="button"
          data-testid="music-floating-bubble"
          onPointerDown={startBubbleDrag}
          aria-label={currentTrack ? `Abrir reproductor: ${currentTrack.name}` : 'Abrir reproductor de música'}
          title={
            currentTrack
              ? `${currentTrack.name} · Toca para abrir o arrastra para mover`
              : 'Música · Toca para abrir o arrastra para mover'
          }
          style={{ left: bubblePos.x, top: bubblePos.y }}
          className={`fixed z-[88] w-[52px] h-[52px] rounded-full border-2 shadow-xl flex items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none transition-shadow hover:shadow-2xl ${
            playing
              ? 'bg-[var(--bujo-accent)] border-white/85 text-[#2a1b22]'
              : 'bg-[var(--bujo-surface)] border-[var(--bujo-border)] text-[var(--bujo-accent-strong)]'
          }`}
        >
          <span
            className={playing ? 'animate-spin flex items-center justify-center' : 'flex items-center justify-center'}
            style={{ animationDuration: '4.5s' }}
          >
            <Music className="w-5 h-5" />
          </span>
          {repeatOne && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--bujo-surface-strong)] border border-[var(--bujo-accent-strong)] text-[9px] font-bold text-[var(--bujo-accent-strong)] flex items-center justify-center"
            >
              1
            </span>
          )}
        </button>
      )}

      {/* Main collapsible floating panel (kept mounted when collapsed while iframe has URL) */}
      {open && (
        <div
          className={
            minimized
              ? 'hidden'
              : 'fixed right-3 sm:right-5 bottom-20 z-[85] w-[min(392px,calc(100vw-24px))] transition-all'
          }
        >
          <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] shadow-2xl overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[var(--bujo-surface-alt)] border-b border-[var(--bujo-border)]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center shrink-0">
                  {playing && currentTrack ? <EqualizerBars active /> : <Music className="w-4 h-4" />}
                </span>
                <span className="font-display text-xs font-bold text-[var(--bujo-ink)] truncate">
                  Música & Biblioteca
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Colapsar en botón flotante"
                  title="Colapsar en botón circular"
                  onClick={() => setMinimized(true)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Cerrar reproductor"
                  title={playing ? 'Ocultar panel (la música sigue sonando)' : 'Cerrar'}
                  onClick={onClose}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] hover:text-[#c95370] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Body (kept mounted when minimized so web iframe stays alive) */}
            <div className="p-3.5 space-y-3 max-h-[min(70vh,540px)] overflow-y-auto">
              {/* Tabs */}
              <div role="tablist" aria-label="Modos de música" className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bujo-surface-alt)]">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'library'}
                  onClick={() => setTab('library')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold cursor-pointer transition ${
                    tab === 'library'
                      ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
                      : 'text-[var(--bujo-ink-muted)]'
                  }`}
                >
                  <ListMusic className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Mi Música Guardada{tracks.length > 0 ? ` (${tracks.length})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'web'}
                  onClick={() => setTab('web')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2 text-xs font-semibold cursor-pointer transition ${
                    tab === 'web'
                      ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
                      : 'text-[var(--bujo-ink-muted)]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Mi página</span>
                </button>
              </div>

              {/* Permanent IndexedDB Music Library Tab */}
              {tab === 'library' && (
                <div className="space-y-3" data-testid="saved-music-library">
                  {/* Upload button */}
                  <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] border border-[var(--bujo-accent)]/35 px-3 py-2.5 text-xs font-bold cursor-pointer hover:brightness-95 transition">
                    {savingUploads ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>{savingUploads ? 'Guardando canciones...' : 'Subir canciones'}</span>
                    <input
                      type="file"
                      accept=".mp3,.wav,.ogg,.m4a,audio/*"
                      multiple
                      disabled={savingUploads}
                      aria-label="Subir canciones"
                      onChange={handleUploadTracks}
                      className="hidden"
                    />
                  </label>

                  {libraryError && (
                    <p className="text-[11px] text-[#c95370] bg-[#fce8ed] dark:bg-[#432632] px-2.5 py-1.5 rounded-lg">
                      {libraryError}
                    </p>
                  )}

                  {/* Active Player Controls */}
                  {currentTrack && (
                    <div className="rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)]/70 p-3 space-y-2.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl bg-[var(--bujo-accent)]/25 text-[var(--bujo-accent-strong)] flex items-center justify-center shrink-0 ${
                            playing ? 'animate-spin' : ''
                          }`}
                          style={{ animationDuration: '4s' }}
                        >
                          <Disc3 className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[var(--bujo-ink)] truncate">
                            {currentTrack.name}
                          </div>
                          <div className="text-[10px] text-[var(--bujo-ink-muted)] tabular-nums">
                            {formatAudioTime(progress.current)} /{' '}
                            {formatAudioTime(progress.duration || currentTrack.duration)}
                          </div>
                        </div>
                        {playing && (
                          <span className="text-[var(--bujo-accent-strong)] shrink-0">
                            <EqualizerBars active />
                          </span>
                        )}
                      </div>

                      {/* Seek / Progress bar */}
                      {(() => {
                        const maxDur = progress.duration || currentTrack.duration || 1;
                        const clamped = Math.min(progress.current, maxDur);
                        const pct = Math.max(0, Math.min(100, (clamped / maxDur) * 100));
                        return (
                          <input
                            type="range"
                            min={0}
                            max={maxDur}
                            step={0.1}
                            value={clamped}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (audioRef.current) audioRef.current.currentTime = v;
                              setProgress((p) => ({ ...p, current: v }));
                            }}
                            style={{
                              background: `linear-gradient(to right, var(--bujo-accent) ${pct}%, var(--bujo-border) ${pct}%)`,
                            }}
                            aria-label="Progreso de la canción"
                            className="bujo-range w-full cursor-pointer"
                          />
                        );
                      })()}

                      {/* Transport & Volume */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Canción anterior"
                            onClick={() => skipTrack('prev')}
                            className="w-8 h-8 rounded-xl bg-[var(--bujo-surface)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] cursor-pointer"
                          >
                            <SkipBack className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={playing ? 'Pausar' : 'Reproducir'}
                            onClick={toggleCurrentPlay}
                            className="w-9 h-9 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center hover:opacity-90 cursor-pointer shadow-sm"
                          >
                            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                          </button>
                          <button
                            type="button"
                            aria-label="Siguiente canción"
                            onClick={() => skipTrack('next')}
                            className="w-8 h-8 rounded-xl bg-[var(--bujo-surface)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] cursor-pointer"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-pressed={repeatOne}
                            aria-label={repeatOne ? 'Desactivar repetir esta canción' : 'Repetir esta canción en bucle'}
                            title={repeatOne ? 'Repitiendo esta canción (clic para volver a normal)' : 'Repetir esta canción en bucle'}
                            onClick={() => setRepeatOne((prev) => !prev)}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer ${
                              repeatOne
                                ? 'bg-[var(--bujo-accent)] text-[#2a1b22] shadow-sm ring-1 ring-[var(--bujo-accent-strong)]'
                                : 'bg-[var(--bujo-surface)] text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-accent-soft)] hover:text-[var(--bujo-ink)]'
                            }`}
                          >
                            {repeatOne ? <Repeat1 className="w-3.5 h-3.5" /> : <Repeat className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5 flex-1 max-w-[104px]">
                          <Volume2 className="w-3.5 h-3.5 text-[var(--bujo-ink-muted)] shrink-0" />
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={volume}
                            onChange={(e) => setVolume(Number(e.target.value))}
                            style={{
                              background: `linear-gradient(to right, var(--bujo-accent) ${volume * 100}%, var(--bujo-border) ${volume * 100}%)`,
                            }}
                            aria-label="Volumen"
                            className="bujo-range w-full cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Playlist List / Empty State */}
                  {loadingLibrary ? (
                    <div className="rounded-2xl bg-[var(--bujo-surface-alt)] p-5 flex items-center justify-center gap-2 text-xs text-[var(--bujo-ink-muted)]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Cargando tu biblioteca...
                    </div>
                  ) : tracks.length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[11px] font-bold text-[var(--bujo-ink-muted)]">
                          Playlist guardada ({tracks.length})
                        </span>
                        <span className="text-[10px] text-[var(--bujo-ink-muted)]">
                          Guardada en este dispositivo
                        </span>
                      </div>
                      <ul
                        data-testid="saved-music-list"
                        className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5"
                      >
                        {tracks.map((track) => {
                          const isCurrent = track.id === currentTrackId;
                          const isTrackPlaying = isCurrent && playing;
                          const uploadDate = formatUploadDateEs(track.uploadedAt);

                          return (
                            <li
                              key={track.id}
                              data-testid="saved-music-item"
                              data-active={isCurrent ? 'true' : 'false'}
                              className={`flex items-center gap-2 rounded-2xl px-2.5 py-2 border transition ${
                                isCurrent
                                  ? 'bg-[var(--bujo-accent-soft)] border-[var(--bujo-accent)]/50'
                                  : 'bg-[var(--bujo-surface-alt)]/60 border-transparent hover:border-[var(--bujo-border)]'
                              }`}
                            >
                              <button
                                type="button"
                                aria-label={
                                  isTrackPlaying
                                    ? `Pausar ${track.name}`
                                    : `Reproducir ${track.name}`
                                }
                                onClick={() => handleTrackRowPlayPause(track)}
                                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition ${
                                  isCurrent
                                    ? 'bg-[var(--bujo-accent)] text-[#2a1b22] shadow-sm'
                                    : 'bg-[var(--bujo-surface)] text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent)]/30'
                                }`}
                              >
                                {isTrackPlaying ? (
                                  <Pause className="w-3.5 h-3.5" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 ml-0.5" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => handleTrackRowPlayPause(track)}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {isTrackPlaying && (
                                    <span className="text-[var(--bujo-accent-strong)] shrink-0">
                                      <EqualizerBars active />
                                    </span>
                                  )}
                                  <span
                                    className={`text-xs truncate ${
                                      isCurrent
                                        ? 'font-bold text-[var(--bujo-accent-strong)]'
                                        : 'font-semibold text-[var(--bujo-ink)]'
                                    }`}
                                  >
                                    {track.name}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[var(--bujo-ink-muted)] tabular-nums truncate">
                                  {track.duration > 0 ? formatAudioTime(track.duration) : 'Audio guardado'}
                                  {uploadDate ? ` · ${uploadDate}` : ''}
                                </div>
                              </button>

                              <button
                                type="button"
                                aria-label={`Eliminar ${track.name}`}
                                title="Eliminar canción"
                                onClick={() => handleDeleteTrack(track)}
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] hover:text-[#c95370] shrink-0 cursor-pointer transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ) : (
                    <div
                      data-testid="saved-music-empty"
                      className="rounded-2xl border border-dashed border-[var(--bujo-border)] p-5 text-center space-y-1.5"
                    >
                      <div className="w-10 h-10 rounded-2xl bg-[var(--bujo-surface-alt)] text-[var(--bujo-accent-strong)] flex items-center justify-center mx-auto">
                        <Music className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-[var(--bujo-ink)]">
                        Tu biblioteca musical está vacía
                      </p>
                      <p className="text-[11px] text-[var(--bujo-ink-muted)] leading-relaxed">
                        Sube tus canciones (.mp3, .wav, .ogg o .m4a) y se quedarán guardadas aunque cierres o recargues la app.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Web Embed Tab — kept mounted while safeEmbedUrl exists */}
              <div className={tab === 'web' ? 'space-y-2.5' : 'h-0 overflow-hidden opacity-0 pointer-events-none'}>
                <form onSubmit={handleSaveUrl} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Pega la URL de tu página de música..."
                    aria-label="URL de tu página de música"
                    className="flex-1 min-w-0 rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3 py-2 text-xs text-[var(--bujo-ink)] placeholder:text-[var(--bujo-ink-muted)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] px-3 py-2 text-xs font-bold hover:opacity-90 cursor-pointer shrink-0"
                  >
                    Abrir
                  </button>
                </form>
                {urlError && <p className="text-[11px] text-[#c95370]">{urlError}</p>}

                {safeEmbedUrl ? (
                  <div className="space-y-2">
                    <div className="rounded-2xl border border-[var(--bujo-border)] overflow-hidden bg-[var(--bujo-surface-alt)]">
                      <iframe
                        src={safeEmbedUrl}
                        title="Reproductor de música web"
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
                        className="w-full h-56 border-0 bg-white"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <a
                        href={safeEmbedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[var(--bujo-accent-strong)] hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Abrir en nueva pestaña
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setUrlInput('');
                          onSaveMusicUrl('');
                        }}
                        className="text-[var(--bujo-ink-muted)] hover:text-[#c95370] cursor-pointer"
                      >
                        Quitar enlace
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--bujo-border)] p-4 text-center text-xs text-[var(--bujo-ink-muted)] leading-relaxed">
                    Pega el enlace de tu página de música favorita (se guarda automáticamente para la próxima vez).
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
