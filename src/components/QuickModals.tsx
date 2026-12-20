import React, { useEffect, useState } from 'react';
import { Camera, X, Plus, Trash2, CheckSquare } from 'lucide-react';
import { QuickListItem, SavedPhotoMeta } from '../types';
import { idbDelete, idbGet, idbSet } from '../utils/indexedDb';

interface PhotoBoothModalProps {
  photos: SavedPhotoMeta[];
  onClose: () => void;
  onAddPhotoMeta: (meta: SavedPhotoMeta) => void;
  onDeletePhoto: (id: string) => void;
  onInsertToActiveNote?: (photo: SavedPhotoMeta) => void;
}

export const PhotoBoothModal: React.FC<PhotoBoothModalProps> = ({
  photos,
  onClose,
  onAddPhotoMeta,
  onDeletePhoto,
  onInsertToActiveNote,
}) => {
  const [caption, setCaption] = useState('');
  const [urls, setUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const load = async () => {
      const next: Record<string, string> = {};
      for (const p of photos) {
        const data = await idbGet<string>('photos', p.id);
        if (data) next[p.id] = data;
      }
      if (active) setUrls(next);
    };
    load();
    return () => {
      active = false;
    };
  }, [photos]);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result);
      const id = `photo-${Date.now()}`;
      await idbSet('photos', id, dataUrl);
      const meta: SavedPhotoMeta = {
        id,
        caption: caption.trim() || file.name.replace(/\.[^.]+$/, '').slice(0, 24),
        dateLabel: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }),
      };
      setUrls((prev) => ({ ...prev, [id]: dataUrl }));
      onAddPhotoMeta(meta);
      setCaption('');
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id: string) => {
    await idbDelete('photos', id);
    onDeletePhoto(id);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#4a3933]/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-display text-xl font-semibold text-[var(--bujo-ink)]">
                Photo Booth / Polaroids
              </h3>
              <p className="text-xs text-[var(--bujo-ink-muted)]">
                Cajón de recuerdos guardados localmente para pegar en tus páginas
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar Photo Booth"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6 p-4 rounded-2xl bg-[var(--bujo-surface-alt)] border border-dashed border-[var(--bujo-border)]">
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Pie de foto polaroid (ej. Café de la tarde)"
            className="flex-1 rounded-xl bg-[var(--bujo-surface)] text-[var(--bujo-ink)] border border-[var(--bujo-border)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
          />
          <label className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--bujo-accent)] text-white px-4 py-2 text-sm font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer whitespace-nowrap">
            <Plus className="w-4 h-4" />
            <span>Subir foto</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="hidden" />
          </label>
        </div>

        {photos.length === 0 ? (
          <div className="text-center py-10 text-sm text-[var(--bujo-ink-muted)]">
            Aún no hay polaroids en tu cajón. Sube una imagen para usarla en tus diarios.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {photos.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-sm p-2.5 pb-3 shadow-md border border-[var(--bujo-border)] flex flex-col gap-2"
              >
                <div className="aspect-square bg-[var(--bujo-surface-alt)] overflow-hidden">
                  {urls[p.id] && (
                    <img
                      src={urls[p.id]}
                      alt={p.caption}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="font-hand text-lg leading-tight text-[#4a3933] truncate text-center">
                  {p.caption}
                </div>
                <div className="flex items-center justify-between gap-1 pt-1">
                  {onInsertToActiveNote ? (
                    <button
                      type="button"
                      onClick={() => onInsertToActiveNote(p)}
                      className="flex-1 rounded-lg bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] text-xs font-semibold py-1.5 hover:brightness-95 cursor-pointer"
                    >
                      Pegar en hoja
                    </button>
                  ) : (
                    <span className="text-[11px] text-[var(--bujo-ink-muted)]">{p.dateLabel}</span>
                  )}
                  <button
                    type="button"
                    aria-label={`Eliminar foto ${p.caption}`}
                    onClick={() => handleDelete(p.id)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[#fde8ee] hover:text-[#b54762] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface QuickListsModalProps {
  items: QuickListItem[];
  onClose: () => void;
  onAdd: (text: string, category: QuickListItem['category']) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const CAT_LABELS: Record<QuickListItem['category'], string> = {
  todo: 'Pendientes rápidos',
  feeling: 'Cómo me siento',
  need: 'Qué necesito',
};

export const QuickListsModal: React.FC<QuickListsModalProps> = ({
  items,
  onClose,
  onAdd,
  onToggle,
  onDelete,
}) => {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<QuickListItem['category']>('todo');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onAdd(clean, category);
    setText('');
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-[#4a3933]/35 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#e6f2ea] text-[#4e7f5f] flex items-center justify-center">
              <CheckSquare className="w-5 h-5" />
            </span>
            <h3 className="font-display text-xl font-semibold text-[var(--bujo-ink)]">
              Listas rápidas
            </h3>
          </div>
          <button
            type="button"
            aria-label="Cerrar listas rápidas"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5 mb-5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['todo', 'feeling', 'need'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  category === cat
                    ? 'bg-[var(--bujo-accent)] text-white'
                    : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)]'
                }`}
              >
                {CAT_LABELS[cat]}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Añade un punto..."
              className="flex-1 rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--bujo-accent)] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer"
            >
              Añadir
            </button>
          </div>
        </form>

        <div className="space-y-4">
          {(['todo', 'feeling', 'need'] as const).map((cat) => {
            const catItems = items.filter((i) => i.category === cat);
            return (
              <div key={cat}>
                <h4 className="text-xs font-semibold text-[var(--bujo-ink-muted)] mb-2">
                  {CAT_LABELS[cat]}
                </h4>
                {catItems.length === 0 ? (
                  <p className="text-xs text-[var(--bujo-ink-muted)]/75 italic">Vacío</p>
                ) : (
                  <ul className="space-y-1.5">
                    {catItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bujo-surface-alt)]/70 px-3 py-2"
                      >
                        <label className="flex items-center gap-2.5 flex-1 cursor-pointer text-sm">
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => onToggle(item.id)}
                            className="w-4 h-4 accent-[var(--bujo-accent-strong)]"
                          />
                          <span className={item.done ? 'line-through text-[var(--bujo-ink-muted)]' : 'text-[var(--bujo-ink)]'}>
                            {item.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          aria-label={`Eliminar ${item.text}`}
                          onClick={() => onDelete(item.id)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[#fde8ee] hover:text-[#b54762] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
