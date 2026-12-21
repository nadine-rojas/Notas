import React, { useState } from 'react';
import { Pencil, Check } from 'lucide-react';
import { MoodId } from '../types';
import { MOOD_OPTIONS } from '../data/stickers';

interface CitrusMascotProps {
  mood?: MoodId;
  size?: number;
  className?: string;
}

/**
 * Adorable round kawaii citrus character with a green sprout leaf on top,
 * rosy blush cheeks, soft shine, and distinct expressions for all 6 moods.
 */
export const CitrusMascot: React.FC<CitrusMascotProps> = ({
  mood = 'happy',
  size = 64,
  className = '',
}) => {
  const meta = MOOD_OPTIONS.find((m) => m.id === mood) ?? MOOD_OPTIONS[0];
  const gradId = `citrus-${mood}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Mascota ${meta.label}`}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#fff9d9" stopOpacity="0.88" />
          <stop offset="38%" stopColor={meta.bodyColor} />
          <stop offset="100%" stopColor={meta.bodyShade} />
        </radialGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="50" cy="89" rx="26" ry="5.5" fill="rgba(85,62,48,0.14)" />

      {/* Little brown stem */}
      <path d="M50 24 C50 16, 48 12, 46 10" stroke="#7d5a44" strokeWidth="3.5" strokeLinecap="round" />

      {/* Cute green leaf */}
      <path
        d="M50 18 C54 6, 70 6, 73 14 C67 22, 56 22, 50 18 Z"
        fill={meta.leafColor}
        stroke="#3e7844"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M53 16 C59 13, 64 13, 68 14" stroke="#a6e6a8" strokeWidth="1.6" strokeLinecap="round" />

      {/* Round citrus body */}
      <circle
        cx="50"
        cy="54"
        r="34"
        fill={`url(#${gradId})`}
        stroke="#634636"
        strokeWidth="2.6"
      />

      {/* Glossy highlight */}
      <ellipse
        cx="35"
        cy="37"
        rx="8"
        ry="4.2"
        transform="rotate(-24 35 37)"
        fill="rgba(255,255,255,0.6)"
      />
      <circle cx="28" cy="46" r="2.2" fill="rgba(255,255,255,0.55)" />

      {/* Rosy blush cheeks */}
      <ellipse cx="29" cy="60" rx="6.5" ry="4" fill="#ff99b4" opacity={mood === 'sad' ? 0.45 : 0.72} />
      <ellipse cx="71" cy="60" rx="6.5" ry="4" fill="#ff99b4" opacity={mood === 'sad' ? 0.45 : 0.72} />

      {/* Facial expressions */}
      {mood === 'happy' && (
        <>
          <path d="M33 50 C35 45, 41 45, 43 50" stroke="#53392b" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M57 50 C59 45, 65 45, 67 50" stroke="#53392b" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M43 60 C46 66, 54 66, 57 60" stroke="#53392b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </>
      )}

      {mood === 'excited' && (
        <>
          <path d="M38 44 L40 48 L44 48.5 L41 51 L41.8 55 L38 53 L34.2 55 L35 51 L32 48.5 L36 48 Z" fill="#53392b" />
          <path d="M62 44 L64 48 L68 48.5 L65 51 L65.8 55 L62 53 L58.2 55 L59 51 L56 48.5 L60 48 Z" fill="#53392b" />
          <path d="M42 60 Q50 71 58 60 Z" fill="#ef6d88" stroke="#53392b" strokeWidth="2.2" strokeLinejoin="round" />
        </>
      )}

      {mood === 'calm' && (
        <>
          <path d="M33 51 C35.5 54, 40.5 54, 43 51" stroke="#53392b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M57 51 C59.5 54, 64.5 54, 67 51" stroke="#53392b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M45 61 C48 64, 52 64, 55 61" stroke="#53392b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      )}

      {mood === 'tired' && (
        <>
          <line x1="33" y1="52" x2="43" y2="52" stroke="#53392b" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="57" y1="52" x2="67" y2="52" stroke="#53392b" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="50" cy="63" rx="3.8" ry="3" fill="#b27ea3" stroke="#53392b" strokeWidth="2" />
          <text x="72" y="34" fill="#6b5494" fontSize="12" fontWeight="800" fontFamily="Quicksand, sans-serif">z</text>
          <text x="80" y="25" fill="#6b5494" fontSize="9" fontWeight="800" fontFamily="Quicksand, sans-serif">z</text>
        </>
      )}

      {mood === 'sad' && (
        <>
          <circle cx="38" cy="51" r="3.8" fill="#53392b" />
          <circle cx="36.8" cy="49.7" r="1.4" fill="#ffffff" />
          <circle cx="62" cy="51" r="3.8" fill="#53392b" />
          <circle cx="60.8" cy="49.7" r="1.4" fill="#ffffff" />
          <path d="M35 58 C33 61, 33 64, 35 64 C37 64, 37 61, 35 58 Z" fill="#6cc7f2" />
          <path d="M44 65 C47 60, 53 60, 56 65" stroke="#53392b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      )}

      {mood === 'stressed' && (
        <>
          <path d="M33 46 L42 51 L33 55" stroke="#53392b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M67 46 L58 51 L67 55" stroke="#53392b" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M42 63 Q45 59 48 63 T54 63 T58 61" stroke="#53392b" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M72 37 C70 40, 70 43, 72 43 C74 43, 74 40, 72 37 Z" fill="#77cbf5" />
        </>
      )}
    </svg>
  );
};

interface MascotCornerCardProps {
  userName: string;
  petName: string;
  currentMood: MoodId;
  darkMode: boolean;
  onSelectMood: (mood: MoodId) => void;
  onRenamePet: (name: string) => void;
}

/**
 * Cozy illustrated room scene featuring the customizable citrus mascot,
 * pastel window (sun/moon), tiny bookshelf, rug, speech bubble, and 6-mood tracker.
 */
export const MascotCornerCard: React.FC<MascotCornerCardProps> = ({
  userName,
  petName,
  currentMood,
  darkMode,
  onSelectMood,
  onRenamePet,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(petName);

  const moodMeta = MOOD_OPTIONS.find((m) => m.id === currentMood) ?? MOOD_OPTIONS[0];
  const displayPet = petName.trim() || 'Yuzu';
  const greetingPrefix = userName.trim() ? `¡Hola, ${userName.trim()}!` : '¡Hola!';

  const savePetName = () => {
    const clean = nameDraft.trim() || 'Yuzu';
    onRenamePet(clean);
    setNameDraft(clean);
    setEditingName(false);
  };

  return (
    <section
      aria-label="Rinconcito de tu mascota"
      className="mt-6 rounded-3xl border border-[var(--bujo-border)] bg-[var(--bujo-surface)] shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] items-stretch">
        {/* Cozy Pastel Room Scene */}
        <div
          className={`relative min-h-[188px] flex items-end justify-center p-4 overflow-hidden ${
            darkMode
              ? 'bg-gradient-to-b from-[#2f2740] via-[#342c44] to-[#2b2338]'
              : 'bg-gradient-to-b from-[#fff5e8] via-[#fff0df] to-[#f8e4d1]'
          }`}
        >
          {/* Window with sky, sun/moon & cloud */}
          <div
            aria-hidden="true"
            className={`absolute top-4 left-4 w-24 h-24 rounded-2xl border-[4px] shadow-inner overflow-hidden ${
              darkMode
                ? 'border-[#5c4f73] bg-gradient-to-b from-[#3b4a7a] to-[#5f6fa3]'
                : 'border-[#fffdf7] bg-gradient-to-b from-[#a8dcf7] to-[#e0f5ff]'
            }`}
          >
            {darkMode ? (
              <div className="w-6 h-6 rounded-full bg-[#fff1b8] absolute top-3 right-3 shadow-[0_0_12px_#fff1b8]" />
            ) : (
              <div className="w-7 h-7 rounded-full bg-[#ffe37d] absolute top-2.5 right-2.5 shadow-[0_0_12px_#ffe37d]" />
            )}
            <div className="absolute bottom-3 left-2 flex items-end">
              <span className="w-7 h-4 rounded-full bg-white/90" />
              <span className="w-8 h-6 rounded-full bg-white/90 -ml-3" />
              <span className="w-6 h-4 rounded-full bg-white/90 -ml-3" />
            </div>
            {/* Window crossbars */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-0.5 h-1 bg-white/70" />
            <div className="absolute inset-y-0 left-1/2 -translate-x-0.5 w-1 bg-white/70" />
          </div>

          {/* Mini Pastel Shelf on the right */}
          <div aria-hidden="true" className="absolute top-9 right-4 w-20 flex flex-col items-end">
            <div className="flex items-end gap-1 px-1">
              <span className="w-2.5 h-7 rounded-xs bg-[#f2a6b8]" />
              <span className="w-2.5 h-8 rounded-xs bg-[#9fd4b6]" />
              <span className="w-2.5 h-6 rounded-xs bg-[#b5c9f5]" />
              <span className="w-4 h-4 rounded-b-md bg-[#e09d7b] relative ml-1">
                <span className="absolute -top-2.5 left-0.5 w-3 h-3 rounded-full bg-[#77c482]" />
              </span>
            </div>
            <div className={`w-full h-2 rounded-full ${darkMode ? 'bg-[#63517a]' : 'bg-[#e3c2a4]'}`} />
          </div>

          {/* Pastel round rug */}
          <div
            aria-hidden="true"
            className={`absolute bottom-10 left-1/2 -translate-x-1/2 w-40 h-11 rounded-full border-2 border-dashed ${
              darkMode
                ? 'bg-[#4f3e5f]/80 border-[#a98ec4]/50'
                : 'bg-[#fbdbe3]/85 border-[#e8a3b4]/60'
            }`}
          />

          {/* Interactive Citrus Mascot */}
          <div className="relative z-10 flex flex-col items-center pb-0.5">
            <div className="mascot-bob mb-1">
              <CitrusMascot mood={currentMood} size={96} />
            </div>

            {editingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  savePetName();
                }}
                className="mt-1 flex items-center gap-1"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={18}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={savePetName}
                  aria-label="Nombre de tu mascota"
                  className="w-28 rounded-xl bg-[var(--bujo-surface-strong)] border border-[var(--bujo-accent)] px-2 py-0.5 text-xs font-bold text-center text-[var(--bujo-ink)] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Guardar nombre de mascota"
                  className="w-6 h-6 rounded-lg bg-[var(--bujo-accent)] text-[#2a1b22] flex items-center justify-center cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(displayPet);
                  setEditingName(true);
                }}
                title="Haz clic para cambiar el nombre de tu mascota"
                className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--bujo-surface-strong)]/95 border border-[var(--bujo-border)] px-3 py-0.5 text-xs font-bold text-[var(--bujo-ink)] shadow-sm hover:border-[var(--bujo-accent)] transition cursor-pointer"
              >
                <span>{displayPet}</span>
                <Pencil className="w-3 h-3 text-[var(--bujo-ink-muted)]" />
              </button>
            )}
          </div>
        </div>

        {/* Speech Bubble + 6-Mood Citrus Selector */}
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="relative rounded-2xl bg-[var(--bujo-surface-alt)] border border-dashed border-[var(--bujo-border)] px-4 py-3.5">
            <p className="font-display text-sm sm:text-base font-semibold text-[var(--bujo-ink)]">
              {greetingPrefix} Soy {displayPet} · ¿Cómo estuvo tu día hoy?
            </p>
            <p className="text-xs sm:text-sm text-[var(--bujo-ink-muted)] mt-1 leading-relaxed">
              {moodMeta.bubblePhrase}
            </p>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[var(--bujo-ink-muted)] mb-2">
              Elige cómo te sientes hoy:
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {MOOD_OPTIONS.map((m) => {
                const active = currentMood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectMood(m.id)}
                    className={`rounded-2xl p-2 flex flex-col items-center gap-1 border transition cursor-pointer ${
                      active
                        ? 'border-[var(--bujo-accent-strong)] shadow-sm scale-[1.03]'
                        : 'border-transparent bg-[var(--bujo-surface-alt)]/55 hover:border-[var(--bujo-border)]'
                    }`}
                    style={{ backgroundColor: active ? m.color : undefined }}
                  >
                    <CitrusMascot mood={m.id} size={38} />
                    <span
                      className={`text-[11px] font-bold leading-tight ${
                        active ? 'text-[#4a3933]' : 'text-[var(--bujo-ink)]'
                      }`}
                    >
                      {m.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
