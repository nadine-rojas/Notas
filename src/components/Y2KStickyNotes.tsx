import React, { useRef, useState } from 'react';
import { Minus, Square, X, Plus, Trash2, Pin, Type, Palette } from 'lucide-react';
import { StickyNote } from '../types';
import { BUILTIN_FONTS, STICKY_COLORS } from '../data/stickers';

interface Y2KStickyNotesProps {
  notes: StickyNote[];
  visible: boolean;
  onCloseAll: () => void;
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<StickyNote>) => void;
  onDelete: (id: string) => void;
  onFocus: (id: string) => void;
}

export const Y2KStickyNotes: React.FC<Y2KStickyNotesProps> = ({
  notes,
  visible,
  onAdd,
  onUpdate,
  onDelete,
  onFocus,
}) => {
  const [openColorId, setOpenColorId] = useState<string | null>(null);
  const [openFontId, setOpenFontId] = useState<string | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!visible || notes.length === 0) return null;

  const startDrag = (e: React.PointerEvent, note: StickyNote) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (note.maximized) return;
    onFocus(note.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      id: note.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: note.x,
      origY: note.y,
    };
  };

  const moveDrag = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const nextX = Math.max(8, Math.min(window.innerWidth - 260, d.origX + dx));
    const nextY = Math.max(8, Math.min(window.innerHeight - 100, d.origY + dy));
    onUpdate(d.id, { x: nextX, y: nextY });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <>
      {notes.map((note) => {
        const positionStyle: React.CSSProperties = note.maximized
          ? {
              left: '5vw',
              top: '6vh',
              width: '90vw',
              height: '78vh',
              zIndex: note.pinnedOnTop ? 95 : note.zIndex,
            }
          : {
              left: Math.min(note.x, Math.max(12, (typeof window !== 'undefined' ? window.innerWidth : 1024) - 292)),
              top: Math.min(note.y, Math.max(12, (typeof window !== 'undefined' ? window.innerHeight : 768) - 180)),
              width: 280,
              zIndex: note.pinnedOnTop ? 85 : note.zIndex,
            };

        return (
          <div
            key={note.id}
            style={{ ...positionStyle, backgroundColor: 'var(--bujo-sticky-frame)' }}
            onPointerDown={() => onFocus(note.id)}
            className="fixed rounded-md y2k-window-frame flex flex-col select-none transition-[box-shadow] duration-150"
            role="region"
            aria-label={`Nota rápida Y2K ${note.title}`}
          >
            {/* Y2K gradient titlebar */}
            <div
              onPointerDown={(e) => startDrag(e, note)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              className="y2k-titlebar px-2 py-1 flex items-center justify-between gap-2 cursor-move border-b-2"
              style={{ borderColor: 'var(--bujo-sticky-border)' }}
            >
              <span
                className="font-pixel text-lg leading-none tracking-wide truncate"
                style={{ color: 'var(--bujo-sticky-ink)' }}
              >
                {note.title}
              </span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Minimizar Sticky Note"
                  onClick={() => onUpdate(note.id, { minimized: !note.minimized })}
                  style={{ backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' }}
                  className="w-5 h-5 rounded-[3px] border border-[#6e5a96] flex items-center justify-center hover:brightness-110 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  aria-label="Maximizar Sticky Note"
                  onClick={() => onUpdate(note.id, { maximized: !note.maximized, minimized: false })}
                  style={{ backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' }}
                  className="w-5 h-5 rounded-[3px] border border-[#6e5a96] flex items-center justify-center hover:brightness-110 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  aria-label="Cerrar Sticky Note"
                  onClick={() => onDelete(note.id)}
                  className="w-5 h-5 rounded-[3px] bg-[#f7d0df] dark:bg-[#82455d] border border-[#8e536b] flex items-center justify-center text-[#5c263b] dark:text-[#ffe3ed] hover:brightness-95 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {!note.minimized && (
              <>
                {/* Pixel Toolbar */}
                <div
                  style={{ backgroundColor: 'var(--bujo-sticky-chrome)', borderColor: 'var(--bujo-sticky-border)' }}
                  className="relative border-b px-2 py-1 flex items-center justify-between gap-1"
                >
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title="Nueva nota flotante"
                      aria-label="Nueva nota flotante"
                      onClick={onAdd}
                      style={{ backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' }}
                      className="w-7 h-7 rounded-[3px] border border-[#8f7bb8] flex items-center justify-center hover:brightness-110 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Cambiar fuente"
                      aria-label="Cambiar fuente de nota rápida"
                      onClick={() => {
                        setOpenFontId((prev) => (prev === note.id ? null : note.id));
                        setOpenColorId(null);
                      }}
                      style={{ backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' }}
                      className="w-7 h-7 rounded-[3px] border border-[#8f7bb8] flex items-center justify-center hover:brightness-110 cursor-pointer"
                    >
                      <Type className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Color pastel"
                      aria-label="Cambiar color pastel"
                      onClick={() => {
                        setOpenColorId((prev) => (prev === note.id ? null : note.id));
                        setOpenFontId(null);
                      }}
                      style={{ backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' }}
                      className="w-7 h-7 rounded-[3px] border border-[#8f7bb8] flex items-center justify-center hover:brightness-110 cursor-pointer"
                    >
                      <Palette className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      title={note.pinnedOnTop ? 'Desfijar ventana' : 'Fijar siempre arriba'}
                      aria-label={note.pinnedOnTop ? 'Desfijar nota rápida' : 'Fijar nota rápida'}
                      onClick={() => onUpdate(note.id, { pinnedOnTop: !note.pinnedOnTop })}
                      className={`w-7 h-7 rounded-[3px] border flex items-center justify-center cursor-pointer ${
                        note.pinnedOnTop
                          ? 'bg-[#f4b6d8] dark:bg-[#a6668d] border-[#7a4b68] text-[#401d32] dark:text-white'
                          : 'border-[#8f7bb8] hover:brightness-110'
                      }`}
                      style={!note.pinnedOnTop ? { backgroundColor: 'var(--bujo-sticky-btn)', color: 'var(--bujo-sticky-ink)' } : undefined}
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Eliminar nota"
                      aria-label="Eliminar nota rápida"
                      onClick={() => onDelete(note.id)}
                      style={{ backgroundColor: 'var(--bujo-sticky-btn)' }}
                      className="w-7 h-7 rounded-[3px] border border-[#8f7bb8] flex items-center justify-center text-[#96405e] dark:text-[#ffb1c8] hover:brightness-110 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {openColorId === note.id && (
                    <div className="absolute left-2 top-9 z-20 p-1.5 bg-[var(--bujo-surface)] border-2 border-[#7f6ca8] rounded shadow-md flex items-center gap-1.5">
                      {STICKY_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.name}
                          aria-label={`Color ${c.name}`}
                          onClick={() => {
                            onUpdate(note.id, { color: c.hex });
                            setOpenColorId(null);
                          }}
                          className="w-6 h-6 rounded border border-[#7f6ca8]/45 cursor-pointer hover:scale-110 transition"
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  )}

                  {openFontId === note.id && (
                    <div className="absolute left-10 top-9 z-20 w-44 p-1 bg-[var(--bujo-surface)] border-2 border-[#7f6ca8] rounded shadow-md space-y-0.5">
                      {BUILTIN_FONTS.map((f) => (
                        <button
                          key={f.label}
                          type="button"
                          onClick={() => {
                            onUpdate(note.id, { fontFamily: f.family });
                            setOpenFontId(null);
                          }}
                          style={{ fontFamily: f.family }}
                          className="w-full text-left px-2 py-1 text-sm hover:bg-[var(--bujo-accent-soft)] rounded text-[var(--bujo-ink)] cursor-pointer"
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Sticky Note body with folded corner */}
                <div
                  className="relative flex-1 p-3 pb-7 y2k-sticky-body"
                  style={{ backgroundColor: note.color }}
                >
                  <textarea
                    value={note.content}
                    onChange={(e) => onUpdate(note.id, { content: e.target.value })}
                    placeholder="Escribe una nota rápida..."
                    aria-label="Contenido de nota rápida Y2K"
                    style={{ fontFamily: note.fontFamily }}
                    className={`w-full resize-none bg-transparent text-[#3d312e] placeholder:text-[#7c6a63]/70 focus:outline-none text-base leading-relaxed ${
                      note.maximized ? 'h-full' : 'h-40'
                    }`}
                  />
                  <div className="y2k-sticky-fold" aria-hidden="true" />
                </div>
              </>
            )}
          </div>
        );
      })}
    </>
  );
};
