import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Sun, Moon, Sparkles, Grid } from 'lucide-react';
import { JournalNote, MoodId } from '../types';
import { MONTHS_FULL_ES, MOOD_OPTIONS, WEEKDAYS_ES, normalizeMoodId } from '../data/stickers';
import { computeMonthlyMoodSummary, formatShortDateEs, getTodayIso } from '../utils/journalHelpers';
import { CitrusMascot } from './CitrusMascot';

interface CalendarViewProps {
  notes: JournalNote[];
  dailyMoods: Record<string, MoodId>;
  darkMode: boolean;
  hatId?: string | null;
  glassesId?: string | null;
  onToggleDarkMode: () => void;
  onSetDailyMood: (isoDate: string, mood: MoodId) => void;
  onOpenNote: (noteId: string) => void;
  onCreateNoteForDate: (isoDate: string) => void;
}

/**
 * Illustrated dandelion flower with expressive face matching each mood.
 */
const DandelionMoodFlower: React.FC<{ mood: MoodId; size?: number }> = ({ mood, size = 40 }) => {
  const petalAngles = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

  const palette: Record<MoodId, { petal: string; center: string; leaf: string; stroke: string }> = {
    happy: { petal: '#ffe14d', center: '#ffd033', leaf: '#62b35e', stroke: '#8f6b18' },
    excited: { petal: '#ffad42', center: '#ff962e', leaf: '#53a655', stroke: '#8c4c12' },
    calm: { petal: '#ffffff', center: '#ffe373', leaf: '#6ebf7a', stroke: '#7c8a6d' },
    tired: { petal: '#e6d6ff', center: '#cfb3ff', leaf: '#75b583', stroke: '#624b87' },
    sad: { petal: '#cce9fa', center: '#a3d5f2', leaf: '#6db090', stroke: '#446d87' },
    stressed: { petal: '#ffd0de', center: '#f7a6be', leaf: '#6bb072', stroke: '#8f475e' },
  };

  const c = palette[mood];

  return (
    <svg width={size} height={size} viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Cute green leaves peeking behind for happy/excited/calm */}
      {(mood === 'happy' || mood === 'excited' || mood === 'calm') && (
        <>
          <path d="M25 46 C15 44, 12 52, 22 54 C26 54, 27 50, 25 46 Z" fill={c.leaf} />
          <path d="M35 46 C45 44, 48 52, 38 54 C34 54, 33 50, 35 46 Z" fill={c.leaf} />
        </>
      )}

      {/* Fluffy dandelion petals ring */}
      <g transform="translate(30 28)">
        {petalAngles.map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-16"
            rx="4.2"
            ry="8.5"
            fill={c.petal}
            transform={`rotate(${deg})`}
          />
        ))}
        {/* Face center */}
        <circle cx="0" cy="0" r="14" fill={c.center} stroke={c.stroke} strokeWidth="1.4" />

        {/* Blush */}
        <ellipse cx="-7" cy="3" rx="2.6" ry="1.5" fill="#ff94b2" opacity="0.7" />
        <ellipse cx="7" cy="3" rx="2.6" ry="1.5" fill="#ff94b2" opacity="0.7" />

        {mood === 'happy' && (
          <>
            <path d="M-7 -2 C-5.5 -5, -2.5 -5, -1 -2" stroke="#53392b" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M1 -2 C2.5 -5, 5.5 -5, 7 -2" stroke="#53392b" strokeWidth="1.9" strokeLinecap="round" />
            <path d="M-4 4 Q0 8 4 4" stroke="#53392b" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </>
        )}
        {mood === 'excited' && (
          <>
            <circle cx="-4.5" cy="-2.5" r="2" fill="#53392b" />
            <circle cx="4.5" cy="-2.5" r="2" fill="#53392b" />
            <circle cx="-5.1" cy="-3.1" r="0.7" fill="#fff" />
            <circle cx="3.9" cy="-3.1" r="0.7" fill="#fff" />
            <path d="M-4.5 3 Q0 9 4.5 3 Z" fill="#ef6d88" stroke="#53392b" strokeWidth="1.3" />
          </>
        )}
        {mood === 'calm' && (
          <>
            <path d="M-7 -1 Q-4 1.5 -1 -1" stroke="#53392b" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M1 -1 Q4 1.5 7 -1" stroke="#53392b" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d="M-3 4.5 Q0 6.5 3 4.5" stroke="#53392b" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          </>
        )}
        {mood === 'tired' && (
          <>
            <line x1="-7" y1="-1" x2="-2" y2="-1" stroke="#53392b" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="2" y1="-1" x2="7" y2="-1" stroke="#53392b" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="0" cy="4.5" r="2" fill="#a87bb8" />
          </>
        )}
        {mood === 'sad' && (
          <>
            <circle cx="-4.5" cy="-2" r="1.9" fill="#53392b" />
            <circle cx="4.5" cy="-2" r="1.9" fill="#53392b" />
            <path d="M-5.5 1.5 Q-6.5 4 -5.5 5.2 Q-4.5 4 -5.5 1.5 Z" fill="#46aee6" />
            <path d="M-3.5 6 Q0 3 3.5 6" stroke="#53392b" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          </>
        )}
        {mood === 'stressed' && (
          <>
            <path d="M-7 -4 L-3 -1.5 L-7 1" stroke="#53392b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M7 -4 L3 -1.5 L7 1" stroke="#53392b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M-4 5 Q-2 3 0 5 T4 5" stroke="#53392b" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </>
        )}
      </g>
    </svg>
  );
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  notes,
  dailyMoods,
  darkMode,
  hatId = null,
  glassesId = null,
  onToggleDarkMode,
  onSetDailyMood,
  onOpenNote,
  onCreateNoteForDate,
}) => {
  const todayIso = getTodayIso();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [compactView, setCompactView] = useState(false);
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const daysMatrix = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // Sunday = 0 (Dom..Sáb)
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

  const getMoodForDate = (iso: string): MoodId | undefined => {
    if (dailyMoods[iso]) return normalizeMoodId(dailyMoods[iso]);
    const dayNotes = notesByDate[iso] || [];
    if (dayNotes[0]?.mood) return normalizeMoodId(dayNotes[0].mood);
    return undefined;
  };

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
  const selectedMood = getMoodForDate(selectedDate);
  const monthlySummary = useMemo(
    () => computeMonthlyMoodSummary(year, month, dailyMoods, notes),
    [year, month, dailyMoods, notes]
  );

  return (
    <div
      className={`relative min-h-[calc(100vh-64px)] flex flex-col justify-between overflow-hidden pb-16 md:pb-0 ${
        darkMode
          ? 'bg-gradient-to-b from-[#1f2940] via-[#2b3854] to-[#263e38]'
          : 'bg-gradient-to-b from-[#a8ddf8] via-[#d2effd] to-[#eef9ff]'
      }`}
    >
      {/* Fluffy White Clouds in the Sky */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-6 overflow-hidden h-52">
        <div className="absolute -left-6 top-6 flex items-end opacity-90">
          <span className={`w-20 h-12 rounded-full ${darkMode ? 'bg-white/15' : 'bg-white/85'}`} />
          <span className={`w-28 h-20 rounded-full -ml-10 ${darkMode ? 'bg-white/15' : 'bg-white/90'}`} />
          <span className={`w-20 h-14 rounded-full -ml-10 ${darkMode ? 'bg-white/15' : 'bg-white/85'}`} />
        </div>
        <div className="absolute right-0 top-2 flex items-end opacity-85">
          <span className={`w-24 h-12 rounded-full ${darkMode ? 'bg-white/12' : 'bg-white/80'}`} />
          <span className={`w-32 h-22 rounded-full -ml-12 ${darkMode ? 'bg-white/15' : 'bg-white/92'}`} />
          <span className={`w-24 h-14 rounded-full -ml-10 ${darkMode ? 'bg-white/12' : 'bg-white/80'}`} />
        </div>
        {/* Drifting Dandelion Seeds */}
        <svg className="absolute inset-0 w-full h-full opacity-75" viewBox="0 0 1200 220" preserveAspectRatio="xMidYMid slice">
          <g stroke={darkMode ? '#e6f3ff' : '#ffffff'} strokeWidth="1.4" strokeLinecap="round">
            <g transform="translate(210 60) rotate(-18)">
              <line x1="0" y1="0" x2="0" y2="14" />
              <line x1="-6" y1="-5" x2="0" y2="0" />
              <line x1="6" y1="-5" x2="0" y2="0" />
              <line x1="0" y1="-8" x2="0" y2="0" />
              <circle cx="0" cy="15" r="1.4" fill="#6b5c4d" stroke="none" />
            </g>
            <g transform="translate(860 32) rotate(22)">
              <line x1="0" y1="0" x2="0" y2="12" />
              <line x1="-5" y1="-4" x2="0" y2="0" />
              <line x1="5" y1="-4" x2="0" y2="0" />
              <line x1="0" y1="-7" x2="0" y2="0" />
              <circle cx="0" cy="13" r="1.3" fill="#6b5c4d" stroke="none" />
            </g>
            <g transform="translate(1030 86) rotate(-25)">
              <line x1="0" y1="0" x2="0" y2="14" />
              <line x1="-6" y1="-5" x2="0" y2="0" />
              <line x1="6" y1="-5" x2="0" y2="0" />
              <line x1="0" y1="-8" x2="0" y2="0" />
              <circle cx="0" cy="15" r="1.4" fill="#6b5c4d" stroke="none" />
            </g>
          </g>
        </svg>
      </div>

      {/* Main Centered Meadow Calendar Container */}
      <div className="relative z-10 w-full max-w-2xl mx-auto px-4 sm:px-6 pt-4">
        {/* Top Minimalist Header: Mascot Left | YYYY.MM ▼ Center | Toggles Right */}
        <header className="flex items-center justify-between gap-3 mb-3.5">
          <div className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-[#2a2436]/80 backdrop-blur-sm border border-white/70 dark:border-white/10 shadow-sm flex items-center justify-center">
            <CitrusMascot mood={selectedMood ?? 'happy'} size={34} hatId={hatId} glassesId={glassesId} />
          </div>

          <div className="relative flex items-center gap-1">
            <button
              type="button"
              aria-label="Mes anterior"
              onClick={prevMonth}
              className="w-8 h-8 rounded-xl bg-white/65 dark:bg-[#2a2436]/75 hover:bg-white dark:hover:bg-[#362e45] flex items-center justify-center text-[#365446] dark:text-[#eef5ff] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              aria-expanded={pickerOpen}
              className="inline-flex items-center gap-1.5 rounded-2xl bg-white/85 dark:bg-[#2a2436]/85 backdrop-blur-sm px-4 py-2 font-display text-lg font-bold tracking-tight text-[#2e4738] dark:text-[#f2f7ff] shadow-sm border border-white/70 dark:border-white/10 cursor-pointer tabular-nums"
            >
              <span>
                {year}.{String(month + 1).padStart(2, '0')}
              </span>
              <ChevronDown className="w-4 h-4 opacity-70" />
            </button>
            <button
              type="button"
              aria-label="Mes siguiente"
              onClick={nextMonth}
              className="w-8 h-8 rounded-xl bg-white/65 dark:bg-[#2a2436]/75 hover:bg-white dark:hover:bg-[#362e45] flex items-center justify-center text-[#365446] dark:text-[#eef5ff] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {pickerOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-12 z-40 w-64 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] shadow-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setYear((y) => y - 1)}
                    className="w-7 h-7 rounded-lg bg-[var(--bujo-surface-alt)] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-display font-bold tabular-nums text-sm">{year}</span>
                  <button
                    type="button"
                    onClick={() => setYear((y) => y + 1)}
                    className="w-7 h-7 rounded-lg bg-[var(--bujo-surface-alt)] flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {MONTHS_FULL_ES.map((mName, idx) => (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => {
                        setMonth(idx);
                        setPickerOpen(false);
                      }}
                      className={`rounded-xl py-1.5 text-xs font-semibold cursor-pointer transition ${
                        idx === month
                          ? 'bg-[#62b35e] text-white'
                          : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] hover:brightness-95'
                      }`}
                    >
                      {mName.slice(0, 3)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCompactView((v) => !v)}
              title={compactView ? 'Vista de flores' : 'Vista compacta'}
              aria-label="Cambiar vista de calendario"
              className="w-9 h-9 rounded-xl bg-white/75 dark:bg-[#2a2436]/80 backdrop-blur-sm border border-white/70 dark:border-white/10 text-[#2f4d3b] dark:text-[#edf4ff] flex items-center justify-center shadow-sm cursor-pointer"
            >
              {compactView ? <Sparkles className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Modo claro' : 'Modo oscuro'}
              aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="w-9 h-9 rounded-xl bg-white/75 dark:bg-[#2a2436]/80 backdrop-blur-sm border border-white/70 dark:border-white/10 text-[#2f4d3b] dark:text-[#edf4ff] flex items-center justify-center shadow-sm cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Calendar Card */}
        <div
          className={`rounded-[2rem] backdrop-blur-md border p-3.5 sm:p-5 shadow-lg ${
            darkMode
              ? 'bg-[#232b3e]/78 border-white/12'
              : 'bg-white/78 border-white/90'
          }`}
        >
          {/* Weekdays: Dom..Sáb */}
          <div className="grid grid-cols-7 gap-1 mb-2 text-center">
            {WEEKDAYS_ES.map((w, idx) => (
              <div
                key={w}
                className={`text-[11px] sm:text-xs font-bold py-1 ${
                  idx === 0
                    ? darkMode
                      ? 'text-[#ffadc0]'
                      : 'text-[#d46a82]'
                    : darkMode
                      ? 'text-[#b7c7de]'
                      : 'text-[#4e6b5b]'
                }`}
              >
                {w}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-y-1.5 gap-x-1">
            {daysMatrix.map((day, idx) => {
              if (day === null) return <div key={`empty-${idx}`} />;
              const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const mood = getMoodForDate(iso);
              const isToday = iso === todayIso;
              const isSelected = iso === selectedDate;
              const hasNote = (notesByDate[iso] || []).length > 0;

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`flex flex-col items-center justify-start gap-0.5 py-1 px-0.5 rounded-2xl transition cursor-pointer ${
                    isSelected
                      ? darkMode
                        ? 'bg-white/12 ring-2 ring-[#7ad177]'
                        : 'bg-[#e7f8e8]/90 ring-2 ring-[#62b35e]/70'
                      : 'hover:bg-white/40 dark:hover:bg-white/5'
                  }`}
                >
                  {/* Dandelion Mood Flower or Soft Gray Circle */}
                  {mood ? (
                    <DandelionMoodFlower mood={mood} size={compactView ? 30 : 40} />
                  ) : hasNote ? (
                    <DandelionMoodFlower mood="happy" size={compactView ? 30 : 40} />
                  ) : (
                    <span
                      className={`rounded-full transition ${
                        compactView ? 'w-7 h-7' : 'w-9 h-9'
                      } ${
                        darkMode
                          ? 'bg-white/14 border border-white/15'
                          : 'bg-[#e2e7ea]/90 border border-[#cfd8dd]/60'
                      }`}
                    />
                  )}

                  {/* Day Number below (green pill for today!) */}
                  <span
                    className={`text-[11px] font-bold tabular-nums leading-none px-1.5 py-0.5 rounded-full ${
                      isToday
                        ? 'bg-[#58b35d] text-white shadow-xs'
                        : darkMode
                          ? 'text-[#e3ecf7]'
                          : 'text-[#3c5446]'
                    }`}
                  >
                    {day}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Monthly Mood Summary Mini Card */}
        <section
          aria-label="Resumen mensual de ánimos"
          data-testid="calendar-monthly-summary"
          className={`mt-3.5 rounded-3xl backdrop-blur-md border px-4 py-3 shadow-sm ${
            darkMode
              ? 'bg-[#232b3e]/84 border-white/12'
              : 'bg-white/86 border-white/95'
          }`}
        >
          {monthlySummary.totalDays > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-xs font-bold text-[#2d4537] dark:text-[#f2f7ff] shrink-0">
                Tu mes:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {monthlySummary.counts.map((entry) => {
                  const meta = MOOD_OPTIONS.find((m) => m.id === entry.mood);
                  if (!meta) return null;
                  return (
                    <span
                      key={entry.mood}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold tabular-nums border ${
                        darkMode
                          ? 'bg-white/8 border-white/12 text-[#e6eef7]'
                          : 'bg-[#f4fbf3] border-[#d3ebd0] text-[#33523d]'
                      }`}
                    >
                      <DandelionMoodFlower mood={entry.mood} size={18} />
                      <span>
                        {entry.count} {entry.count === 1 ? 'día' : 'días'} {meta.label}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#5d7768] dark:text-[#aec0d6] flex items-center gap-2">
              <DandelionMoodFlower mood="happy" size={20} />
              <span>
                Aún no hay días registrados en {MONTHS_FULL_ES[month]}. ¡Toca una carita abajo para guardar tu primer día!
              </span>
            </p>
          )}
        </section>

        {/* Selected Day Details & Quick Mood Logger */}
        <div
          className={`mt-3.5 rounded-3xl backdrop-blur-md border p-3.5 sm:p-4 shadow-md space-y-3 ${
            darkMode
              ? 'bg-[#232b3e]/88 border-white/12'
              : 'bg-white/88 border-white/95'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#2d4537] dark:text-[#f2f7ff]">
                {formatShortDateEs(selectedDate)}
              </h2>
              <p className="text-xs text-[#5d7768] dark:text-[#aec0d6]">
                {selectedMood
                  ? `Ánimo: ${MOOD_OPTIONS.find((m) => m.id === selectedMood)?.label ?? ''}`
                  : 'Toca una carita para registrar tu día'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCreateNoteForDate(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#58b35d] hover:bg-[#499e4e] text-white px-3.5 py-2 text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Escribir nota
            </button>
          </div>

          {/* Quick Mood Flower Picker for Selected Date */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {MOOD_OPTIONS.map((m) => {
              const active = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSetDailyMood(selectedDate, m.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1.5 border transition cursor-pointer ${
                    active
                      ? 'bg-[#e7f8e8] dark:bg-[#2c4a39] border-[#58b35d]'
                      : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <DandelionMoodFlower mood={m.id} size={32} />
                  <span className="text-[10px] font-bold text-[#3c5446] dark:text-[#e3ecf7]">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedNotes.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
              {selectedNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="w-full text-left rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-3 flex items-center justify-between gap-3 hover:shadow-sm transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-[var(--bujo-ink)] truncate">
                      {note.title}
                    </div>
                    <p className="text-xs text-[var(--bujo-ink-muted)] truncate mt-0.5">
                      {note.isLocked ? 'Protegida con patrón' : note.content || 'Sin texto todavía'}
                    </p>
                  </div>
                  <CitrusMascot mood={normalizeMoodId(note.mood) ?? 'happy'} size={34} />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Illustrated Green Dandelion Meadow Footer with Cute Smiling Green Face */}
      <div aria-hidden="true" className="pointer-events-none relative mt-4 w-full h-36 sm:h-40 overflow-hidden">
        <svg viewBox="0 0 1200 180" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          {/* Rolling pastel green hills */}
          <path
            d="M0 78 Q220 32 480 66 T960 54 T1200 80 L1200 180 L0 180 Z"
            fill={darkMode ? '#2c5e42' : '#9ee091'}
          />
          <path
            d="M0 105 Q320 62 600 92 T1200 96 L1200 180 L0 180 Z"
            fill={darkMode ? '#224c35' : '#79cb6f'}
          />
        </svg>

        {/* Unstretched foreground dandelions & smiling green character */}
        <svg viewBox="0 0 1200 180" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 w-full h-full">
          {[
            { x: 110, y: 112, s: 1 },
            { x: 205, y: 132, s: 0.85 },
            { x: 330, y: 108, s: 1.05 },
            { x: 435, y: 134, s: 0.9 },
            { x: 765, y: 116, s: 1.0 },
            { x: 875, y: 136, s: 0.85 },
            { x: 995, y: 106, s: 1.05 },
            { x: 1095, y: 130, s: 0.9 },
          ].map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
              <line x1="0" y1="0" x2="0" y2="30" stroke={darkMode ? '#1c402c' : '#4a9e48'} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="0" cy="-2" r="10.5" fill="#ffe156" />
              <circle cx="0" cy="-2" r="6" fill="#ffc933" />
              <circle cx="-3" cy="-4" r="1.4" fill="#fff6bd" />
            </g>
          ))}

          {/* Cute smiling green character peeking from center bottom */}
          <g transform="translate(600 160)">
            <ellipse cx="0" cy="0" rx="68" ry="48" fill={darkMode ? '#3f8a5b' : '#96e68a'} stroke={darkMode ? '#255237' : '#52a34c'} strokeWidth="3.2" />
            <ellipse cx="-29" cy="-6" rx="8" ry="5" fill="#ffb3c6" opacity="0.78" />
            <ellipse cx="29" cy="-6" rx="8" ry="5" fill="#ffb3c6" opacity="0.78" />
            <path d="M-23 -15 C-20 -21, -13 -21, -10 -15" stroke="#30572c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M10 -15 C13 -21, 20 -21, 23 -15" stroke="#30572c" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M-11 -3 Q0 8 11 -3" stroke="#30572c" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      </div>
    </div>
  );
};
