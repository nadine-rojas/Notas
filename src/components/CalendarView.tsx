import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { JournalNote } from '../types';
import { MONTHS_FULL_ES, MOOD_OPTIONS, WEEKDAYS_ES } from '../data/stickers';
import { formatShortDateEs } from '../utils/journalHelpers';

interface CalendarViewProps {
  notes: JournalNote[];
  onOpenNote: (noteId: string) => void;
  onCreateNoteForDate: (isoDate: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({ notes, onOpenNote, onCreateNoteForDate }) => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  );

  const daysMatrix = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = Array(startWeekday).fill(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [year, month]);

  const notesByDate = useMemo(() => {
    const map: Record<string, JournalNote[]> = {};
    for (const n of notes) {
      if (!map[n.date]) map[n.date] = [];
      map[n.date].push(n);
    }
    return map;
  }, [notes]);

  const prevMonth = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  const selectedNotes = notesByDate[selectedDate] || [];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bujo-ink)]">
            Calendario de Ánimo
          </h1>
          <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
            Revisa tus entradas y emojis de estado de ánimo día por día
          </p>
        </div>
        <div className="flex items-center gap-1.5 bg-[var(--bujo-surface)] border border-[var(--bujo-border)] rounded-2xl p-1">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={prevMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-semibold px-2.5 whitespace-nowrap tabular-nums">
            {MONTHS_FULL_ES[month]} {year}
          </span>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={nextMonth}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-4 sm:p-6 shadow-sm">
        <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-semibold text-[var(--bujo-ink-muted)]">
          {WEEKDAYS_ES.map((w) => (
            <div key={w} className="py-1">{w}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {daysMatrix.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} />;
            const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dayNotes = notesByDate[iso] || [];
            const mood = MOOD_OPTIONS.find((m) => m.id === dayNotes[0]?.mood);
            const isSelected = selectedDate === iso;

            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedDate(iso)}
                className={`min-h-[56px] sm:min-h-[68px] rounded-2xl border p-1.5 flex flex-col items-center justify-between transition cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--bujo-accent-soft)] border-[var(--bujo-accent)] ring-2 ring-[var(--bujo-accent)]/30'
                    : 'bg-[var(--bujo-surface-alt)]/55 border-transparent hover:border-[var(--bujo-border)]'
                }`}
              >
                <span className="text-xs font-semibold tabular-nums text-[var(--bujo-ink)]">
                  {day}
                </span>
                <span className="text-lg leading-none">
                  {mood ? mood.emoji : dayNotes.length > 0 ? '📝' : ''}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Entries */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
            Entradas del {formatShortDateEs(selectedDate)}
          </h2>
          <button
            type="button"
            onClick={() => onCreateNoteForDate(selectedDate)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bujo-accent)] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[var(--bujo-accent-strong)] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Escribir hoy
          </button>
        </div>

        {selectedNotes.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bujo-surface)] border border-dashed border-[var(--bujo-border)] p-6 text-sm text-[var(--bujo-ink-muted)] text-center">
            No hay notas registradas para este día todavía.
          </div>
        ) : (
          <div className="space-y-3">
            {selectedNotes.map((note) => {
              const mood = MOOD_OPTIONS.find((m) => m.id === note.mood);
              return (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="w-full text-left rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-4 flex items-center justify-between gap-3 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-display font-semibold text-[var(--bujo-ink)] truncate">
                      {note.title}
                    </div>
                    <p className="text-xs text-[var(--bujo-ink-muted)] truncate mt-0.5">
                      {note.isLocked ? 'Protegida con patrón' : note.content}
                    </p>
                  </div>
                  {mood && <span className="text-2xl shrink-0">{mood.emoji}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
