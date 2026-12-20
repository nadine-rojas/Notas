import React, { useRef, useState } from 'react';
import { GripHorizontal, X, Play, Pause, SkipForward, Music2, Plus, Upload } from 'lucide-react';
import { PageWidget } from '../types';
import { WEEKDAYS_ES } from '../data/stickers';

interface EditorWidgetCardProps {
  widget: PageWidget;
  onUpdate: (patch: Partial<PageWidget>) => void;
  onDelete: () => void;
}

const LOFI_PLAYLIST = [
  { title: 'Strawberry Clouds', artist: 'Bujo Lo-Fi Club' },
  { title: 'Rainy Matcha Desk', artist: 'Momo Tape' },
  { title: 'Afternoon Window', artist: 'Pastel Radio' },
];

export const EditorWidgetCard: React.FC<EditorWidgetCardProps> = ({ widget, onUpdate, onDelete }) => {
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [newItemText, setNewItemText] = useState('');

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: widget.x,
      origY: widget.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    onUpdate({
      x: Math.max(8, Math.min(540, d.origX + (e.clientX - d.startX))),
      y: Math.max(8, Math.min(620, d.origY + (e.clientY - d.startY))),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const togglePlay = () => {
    if (widget.data.audioUrl && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(() => {});
      }
    }
    setIsPlaying((p) => !p);
  };

  const nextTrack = () => {
    const next = (trackIdx + 1) % LOFI_PLAYLIST.length;
    setTrackIdx(next);
    onUpdate({
      data: {
        ...widget.data,
        songTitle: LOFI_PLAYLIST[next].title,
        artist: LOFI_PLAYLIST[next].artist,
      },
    });
  };

  const handleAudioFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUpdate({
      data: {
        ...widget.data,
        songTitle: file.name.replace(/\.[^.]+$/, ''),
        artist: 'Audio local',
        audioUrl: url,
      },
    });
  };

  return (
    <div
      style={{ left: widget.x, top: widget.y }}
      className="static sm:absolute z-20 w-full sm:w-[238px] rounded-2xl bg-[var(--bujo-surface)]/95 border border-dashed border-[var(--bujo-ink-muted)]/50 shadow-md p-2.5 backdrop-blur-[2px]"
    >
      {/* Drag Handle & Remove */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-[var(--bujo-ink-muted)] cursor-grab active:cursor-grabbing flex-1"
        >
          <GripHorizontal className="w-3.5 h-3.5" />
          <span>
            {widget.type === 'focus' && 'Enfoque diario'}
            {widget.type === 'reward' && 'Recompensa'}
            {widget.type === 'music' && 'Mini Player'}
            {widget.type === 'checklist' && (widget.data.listTitle || 'Lista')}
            {widget.type === 'weekdays' && 'Días'}
          </span>
        </div>
        <button
          type="button"
          aria-label="Quitar widget"
          onClick={onDelete}
          className="w-5 h-5 rounded-md flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[#fde8ee] hover:text-[#b54762] cursor-pointer"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {widget.type === 'focus' && (
        <div className="rounded-xl bg-[#fff3c7]/80 p-2.5 text-xs font-medium text-[#5c4820] leading-relaxed">
          <span>HOY DEDICARÉ </span>
          <input
            type="text"
            value={widget.data.minutes || ''}
            onChange={(e) => onUpdate({ data: { ...widget.data, minutes: e.target.value } })}
            placeholder="30"
            className="w-9 text-center font-bold bg-white/80 rounded px-1 border border-[#e0c46c] focus:outline-none"
          />
          <span> MINUTOS A </span>
          <input
            type="text"
            value={widget.data.task || ''}
            onChange={(e) => onUpdate({ data: { ...widget.data, task: e.target.value } })}
            placeholder="mi diario"
            className="w-full mt-1 bg-white/80 rounded px-2 py-1 border border-[#e0c46c] focus:outline-none text-xs"
          />
        </div>
      )}

      {widget.type === 'reward' && (
        <div className="rounded-xl bg-[#fce2ea]/85 p-2.5 text-xs font-medium text-[#613442]">
          <div className="mb-1">ME RECOMPENSARÉ CON:</div>
          <input
            type="text"
            value={widget.data.reward || ''}
            onChange={(e) => onUpdate({ data: { ...widget.data, reward: e.target.value } })}
            placeholder="Un café rico..."
            className="w-full bg-white/85 rounded-lg px-2 py-1.5 border border-[#e8a9bd] focus:outline-none"
          />
        </div>
      )}

      {widget.type === 'music' && (
        <div className="rounded-xl bg-[#e7e1fa]/80 p-2.5 space-y-2 text-[#3c3452]">
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-xl bg-white/90 flex items-center justify-center shrink-0 ${isPlaying ? 'animate-pulse' : ''}`}>
              <Music2 className="w-4 h-4 text-[#7b60c7]" />
            </div>
            <div className="min-w-0 flex-1">
              <input
                type="text"
                value={widget.data.songTitle || ''}
                onChange={(e) => onUpdate({ data: { ...widget.data, songTitle: e.target.value } })}
                placeholder="Canción"
                className="w-full bg-transparent text-xs font-bold truncate focus:outline-none"
              />
              <input
                type="text"
                value={widget.data.artist || ''}
                onChange={(e) => onUpdate({ data: { ...widget.data, artist: e.target.value } })}
                placeholder="Artista"
                className="w-full bg-transparent text-[11px] opacity-75 truncate focus:outline-none"
              />
            </div>
          </div>
          {widget.data.audioUrl && (
            <audio ref={audioRef} src={widget.data.audioUrl} onEnded={() => setIsPlaying(false)} />
          )}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={isPlaying ? 'Pausar música' : 'Reproducir música'}
                onClick={togglePlay}
                className="w-7 h-7 rounded-lg bg-[#7b60c7] text-white flex items-center justify-center cursor-pointer hover:brightness-110"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Siguiente pista"
                onClick={nextTrack}
                className="w-7 h-7 rounded-lg bg-white/90 text-[#4a3970] flex items-center justify-center cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="inline-flex items-center gap-1 text-[10px] font-semibold bg-white/80 rounded-lg px-2 py-1 cursor-pointer hover:bg-white">
              <Upload className="w-3 h-3" />
              <span>Audio</span>
              <input type="file" accept="audio/*" onChange={handleAudioFile} className="hidden" />
            </label>
          </div>
        </div>
      )}

      {widget.type === 'checklist' && (
        <div className="space-y-1.5">
          {(widget.data.items || []).map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-xs text-[var(--bujo-ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={item.done}
                onChange={() =>
                  onUpdate({
                    data: {
                      ...widget.data,
                      items: (widget.data.items || []).map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)),
                    },
                  })
                }
                className="w-3.5 h-3.5 accent-[var(--bujo-accent-strong)]"
              />
              <span className={item.done ? 'line-through opacity-60' : ''}>{item.text}</span>
            </label>
          ))}
          <div className="flex gap-1 pt-1">
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="Añadir..."
              className="flex-1 text-xs rounded-lg bg-[var(--bujo-surface-alt)] px-2 py-1 focus:outline-none"
            />
            <button
              type="button"
              aria-label="Añadir viñeta"
              onClick={() => {
                if (!newItemText.trim()) return;
                onUpdate({
                  data: {
                    ...widget.data,
                    items: [...(widget.data.items || []), { id: `li-${Date.now()}`, text: newItemText.trim(), done: false }],
                  },
                });
                setNewItemText('');
              }}
              className="w-6 h-6 rounded-lg bg-[var(--bujo-accent)] text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {widget.type === 'weekdays' && (
        <div className="flex items-center justify-between gap-1 pt-1">
          {WEEKDAYS_ES.map((day, idx) => {
            const active = (widget.data.selectedDays || []).includes(idx);
            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  const curr = widget.data.selectedDays || [];
                  const next = active ? curr.filter((x) => x !== idx) : [...curr, idx];
                  onUpdate({ data: { ...widget.data, selectedDays: next } });
                }}
                className={`w-7 h-7 rounded-full text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--bujo-accent)] text-white shadow-sm'
                    : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)]'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
