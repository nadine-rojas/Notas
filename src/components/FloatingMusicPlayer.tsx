import React, { useEffect, useRef, useState } from 'react';
import {
  Music,
  X,
  Minimize2,
  Maximize2,
  ExternalLink,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  Upload,
  Globe,
  Disc3,
  Trash2,
} from 'lucide-react';
import { sanitizeExternalUrl } from '../utils/journalHelpers';

interface LocalTrack {
  id: string;
  name: string;
  url: string;
}

interface FloatingMusicPlayerProps {
  open: boolean;
  musicUrl: string;
  onSaveMusicUrl: (url: string) => void;
  onClose: () => void;
}

/**
 * Persistent floating & collapsible music player mounted at App root so
 * audio keeps playing uninterrupted while navigating or writing in notebooks.
 */
export const FloatingMusicPlayer: React.FC<FloatingMusicPlayerProps> = ({
  open,
  musicUrl,
  onSaveMusicUrl,
  onClose,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [tab, setTab] = useState<'web' | 'local'>(musicUrl ? 'web' : 'local');
  const [urlInput, setUrlInput] = useState(musicUrl);
  const [urlError, setUrlError] = useState('');

  // Local MP3 / WAV player state
  const [tracks, setTracks] = useState<LocalTrack[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.75);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setUrlInput(musicUrl);
  }, [musicUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      tracks.forEach((t) => URL.revokeObjectURL(t.url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentTrack = tracks[currentIdx];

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

  const handleUploadTracks = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const added: LocalTrack[] = files.map((file, i) => ({
      id: `trk-${Date.now()}-${i}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      url: URL.createObjectURL(file),
    }));
    const startIndex = tracks.length;
    setTracks((prev) => [...prev, ...added]);
    setTab('local');
    if (tracks.length === 0) {
      setCurrentIdx(startIndex);
      setPlaying(true);
    }
    e.target.value = '';
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const playIndex = (idx: number) => {
    if (tracks.length === 0) return;
    const wrapped = (idx + tracks.length) % tracks.length;
    setCurrentIdx(wrapped);
    setPlaying(true);
  };

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    el.load();
    if (playing) {
      el.play().catch(() => setPlaying(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id]);

  const removeTrack = (id: string) => {
    setTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.url);
      const next = prev.filter((t) => t.id !== id);
      if (next.length === 0) {
        setPlaying(false);
        setCurrentIdx(0);
      } else if (currentIdx >= next.length) {
        setCurrentIdx(next.length - 1);
      }
      return next;
    });
  };

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const safeEmbedUrl = sanitizeExternalUrl(musicUrl);

  // Keep player mounted while open or while playing local audio / web embed in background
  if (!open) {
    return null;
  }

  return (
    <div
      className={`fixed right-3 sm:right-5 z-[85] transition-all ${
        minimized
          ? 'bottom-20 w-[min(320px,calc(100vw-24px))]'
          : 'bottom-20 w-[min(380px,calc(100vw-24px))]'
      }`}
    >
      {/* Hidden persistent audio element */}
      <audio
        ref={audioRef}
        src={currentTrack?.url}
        onTimeUpdate={(e) =>
          setProgress({
            current: e.currentTarget.currentTime,
            duration: e.currentTarget.duration || 0,
          })
        }
        onEnded={() => playIndex(currentIdx + 1)}
      />

      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[var(--bujo-surface-alt)] border-b border-[var(--bujo-border)]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center shrink-0">
              <Music className="w-4 h-4" />
            </span>
            <span className="font-display text-xs font-bold text-[var(--bujo-ink)] truncate">
              {minimized && currentTrack
                ? currentTrack.name
                : minimized && safeEmbedUrl
                  ? 'Música web activa'
                  : 'Música & Ambiente'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {minimized && currentTrack && (
              <button
                type="button"
                aria-label={playing ? 'Pausar música' : 'Reproducir música'}
                onClick={togglePlay}
                className="w-7 h-7 rounded-lg bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              aria-label={minimized ? 'Expandir reproductor' : 'Minimizar reproductor'}
              title={minimized ? 'Expandir' : 'Minimizar'}
              onClick={() => setMinimized((m) => !m)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] cursor-pointer"
            >
              {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              aria-label="Cerrar reproductor"
              title="Cerrar"
              onClick={onClose}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] hover:text-[#c95370] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body (kept mounted when minimized so iframe stays alive!) */}
        <div className={minimized ? 'h-0 overflow-hidden opacity-0 pointer-events-none' : 'p-3.5 space-y-3'}>
          {/* Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bujo-surface-alt)]">
            <button
              type="button"
              onClick={() => setTab('web')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                tab === 'web'
                  ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
                  : 'text-[var(--bujo-ink-muted)]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Mi página
            </button>
            <button
              type="button"
              onClick={() => setTab('local')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                tab === 'local'
                  ? 'bg-[var(--bujo-surface-strong)] text-[var(--bujo-ink)] shadow-sm'
                  : 'text-[var(--bujo-ink-muted)]'
              }`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              Archivos ({tracks.length})
            </button>
          </div>

          {/* Web Embed Tab — keep iframe mounted while safeEmbedUrl exists */}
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

          {/* Local MP3 / WAV Player Tab */}
          {tab === 'local' && (
            <div className="space-y-3">
              <label className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] border border-[var(--bujo-accent)]/35 px-3 py-2 text-xs font-semibold cursor-pointer hover:brightness-95 transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Cargar audios (.mp3 / .wav)</span>
                <input
                  type="file"
                  accept=".mp3,.wav,.ogg,.m4a,audio/*"
                  multiple
                  onChange={handleUploadTracks}
                  className="hidden"
                />
              </label>

              {currentTrack ? (
                <div className="rounded-2xl bg-[var(--bujo-surface-alt)] p-3 space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl bg-[var(--bujo-accent)]/25 text-[var(--bujo-accent-strong)] flex items-center justify-center shrink-0 ${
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
                        {formatTime(progress.current)} / {formatTime(progress.duration)}
                      </div>
                    </div>
                  </div>

                  {/* Seek bar */}
                  <input
                    type="range"
                    min={0}
                    max={progress.duration || 1}
                    step={0.1}
                    value={Math.min(progress.current, progress.duration || 1)}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (audioRef.current) audioRef.current.currentTime = v;
                      setProgress((p) => ({ ...p, current: v }));
                    }}
                    aria-label="Progreso de la canción"
                    className="w-full accent-[var(--bujo-accent-strong)]"
                  />

                  {/* Playback & Volume controls */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Canción anterior"
                        onClick={() => playIndex(currentIdx - 1)}
                        className="w-8 h-8 rounded-xl bg-[var(--bujo-surface)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] cursor-pointer"
                      >
                        <SkipBack className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={playing ? 'Pausar' : 'Reproducir'}
                        onClick={togglePlay}
                        className="w-9 h-9 rounded-xl bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center hover:opacity-90 cursor-pointer shadow-sm"
                      >
                        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                      <button
                        type="button"
                        aria-label="Siguiente canción"
                        onClick={() => playIndex(currentIdx + 1)}
                        className="w-8 h-8 rounded-xl bg-[var(--bujo-surface)] text-[var(--bujo-ink)] flex items-center justify-center hover:bg-[var(--bujo-accent-soft)] cursor-pointer"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 flex-1 max-w-[110px]">
                      <Volume2 className="w-3.5 h-3.5 text-[var(--bujo-ink-muted)] shrink-0" />
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={volume}
                        onChange={(e) => setVolume(Number(e.target.value))}
                        aria-label="Volumen"
                        className="w-full accent-[var(--bujo-accent-strong)]"
                      />
                    </div>
                  </div>

                  {tracks.length > 1 && (
                    <ul className="max-h-24 overflow-y-auto space-y-1 pt-1 border-t border-[var(--bujo-border)]">
                      {tracks.map((t, i) => (
                        <li
                          key={t.id}
                          className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1 text-[11px] ${
                            i === currentIdx
                              ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] font-semibold'
                              : 'text-[var(--bujo-ink)] hover:bg-[var(--bujo-surface)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => playIndex(i)}
                            className="truncate flex-1 text-left cursor-pointer"
                          >
                            {t.name}
                          </button>
                          <button
                            type="button"
                            aria-label={`Quitar ${t.name}`}
                            onClick={() => removeTrack(t.id)}
                            className="opacity-65 hover:opacity-100 hover:text-[#c95370] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[var(--bujo-border)] p-4 text-center text-xs text-[var(--bujo-ink-muted)]">
                  Carga tus archivos .mp3 o .wav para escuchar música mientras escribes.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
