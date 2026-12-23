import React, { useState } from 'react';
import { Pencil, Check, Sparkles, Store, X } from 'lucide-react';
import { MoodId } from '../types';
import { MOOD_OPTIONS } from '../data/stickers';
import { PET_SHOP_ITEMS, PetShopCategory } from '../data/petShop';

interface CitrusMascotProps {
  mood?: MoodId;
  size?: number;
  hatId?: string | null;
  glassesId?: string | null;
  className?: string;
}

/**
 * Adorable round kawaii citrus character with a green sprout leaf on top,
 * rosy blush cheeks, 6 expressive moods, and optional equipable hats & glasses.
 */
export const CitrusMascot: React.FC<CitrusMascotProps> = ({
  mood = 'happy',
  size = 64,
  hatId = null,
  glassesId = null,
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

      {/* Bear hat ears behind head when equipped */}
      {hatId === 'hat-bear' && (
        <g>
          <circle cx="29" cy="24" r="10.5" fill="#b08463" stroke="#5b3e2b" strokeWidth="2.2" />
          <circle cx="29" cy="24" r="5.5" fill="#e5c2a8" />
          <circle cx="71" cy="24" r="10.5" fill="#b08463" stroke="#5b3e2b" strokeWidth="2.2" />
          <circle cx="71" cy="24" r="5.5" fill="#e5c2a8" />
        </g>
      )}

      {/* Little brown stem & green leaf (hidden underneath full beret/bear cap for neat fit) */}
      {hatId !== 'hat-beret' && hatId !== 'hat-bear' && (
        <>
          <path d="M50 24 C50 16, 48 12, 46 10" stroke="#7d5a44" strokeWidth="3.5" strokeLinecap="round" />
          <path
            d="M50 18 C54 6, 70 6, 73 14 C67 22, 56 22, 50 18 Z"
            fill={meta.leafColor}
            stroke="#3e7844"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M53 16 C59 13, 64 13, 68 14" stroke="#a6e6a8" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}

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
          <text x="74" y="34" fill="#6b5494" fontSize="12" fontWeight="800" fontFamily="Quicksand, sans-serif">z</text>
          <text x="82" y="25" fill="#6b5494" fontSize="9" fontWeight="800" fontFamily="Quicksand, sans-serif">z</text>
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

      {/* Equipable Glasses */}
      {glassesId === 'glasses-round' && (
        <g stroke="#6b4a33" strokeWidth="2.4" fill="rgba(255,255,255,0.22)">
          <circle cx="37.5" cy="49.5" r="9" />
          <circle cx="62.5" cy="49.5" r="9" />
          <line x1="46.5" y1="49.5" x2="53.5" y2="49.5" />
          <line x1="20" y1="48" x2="28.5" y2="49" />
          <line x1="71.5" y1="49" x2="80" y2="48" />
        </g>
      )}

      {glassesId === 'glasses-y2k' && (
        <g>
          <rect x="24" y="42.5" rx="6" ry="6" width="23" height="13.5" fill="#7b60c7" fillOpacity="0.86" stroke="#3c285e" strokeWidth="2" />
          <rect x="53" y="42.5" rx="6" ry="6" width="23" height="13.5" fill="#7b60c7" fillOpacity="0.86" stroke="#3c285e" strokeWidth="2" />
          <line x1="47" y1="47.5" x2="53" y2="47.5" stroke="#3c285e" strokeWidth="2.4" />
          <path d="M29 45.5 L35 45.5 L28 53 Z" fill="rgba(255,255,255,0.45)" />
          <path d="M58 45.5 L64 45.5 L57 53 Z" fill="rgba(255,255,255,0.45)" />
          <circle cx="71" cy="46" r="1.4" fill="#ffe6f3" />
        </g>
      )}

      {glassesId === 'glasses-heart' && (
        <g>
          <path
            d="M37 56.5 C29 51.5, 25 47, 25 43.5 C25 40.5, 28 38.5, 31 38.5 C34 38.5, 36 40.2, 37 42 C38 40.2, 40 38.5, 43 38.5 C46 38.5, 49 40.5, 49 43.5 C49 47, 45 51.5, 37 56.5 Z"
            fill="#f26b98"
            fillOpacity="0.82"
            stroke="#8f2d52"
            strokeWidth="2"
          />
          <path
            d="M63 56.5 C55 51.5, 51 47, 51 43.5 C51 40.5, 54 38.5, 57 38.5 C60 38.5, 62 40.2, 63 42 C64 40.2, 66 38.5, 69 38.5 C72 38.5, 75 40.5, 75 43.5 C75 47, 71 51.5, 63 56.5 Z"
            fill="#f26b98"
            fillOpacity="0.82"
            stroke="#8f2d52"
            strokeWidth="2"
          />
          <line x1="49" y1="45" x2="51" y2="45" stroke="#8f2d52" strokeWidth="2.2" />
          <circle cx="31" cy="43" r="1.5" fill="rgba(255,255,255,0.65)" />
          <circle cx="57" cy="43" r="1.5" fill="rgba(255,255,255,0.65)" />
        </g>
      )}

      {/* Equipable Hats */}
      {hatId === 'hat-bow' && (
        <g transform="translate(26 16) rotate(-14)">
          <path d="M12 10 C3 3, -3 11, 2 17 C6 20, 11 16, 14 13 Z" fill="#f79bb5" stroke="#9e4361" strokeWidth="1.9" />
          <path d="M16 10 C25 3, 31 11, 26 17 C22 20, 17 16, 14 13 Z" fill="#f79bb5" stroke="#9e4361" strokeWidth="1.9" />
          <circle cx="14" cy="12" r="4" fill="#ffd1e0" stroke="#9e4361" strokeWidth="1.8" />
        </g>
      )}

      {hatId === 'hat-beret' && (
        <g>
          <path d="M47 16 L49 9" stroke="#7d5c94" strokeWidth="3" strokeLinecap="round" />
          <ellipse
            cx="48"
            cy="24"
            rx="27"
            ry="11"
            transform="rotate(-8 48 24)"
            fill="#d9c6f7"
            stroke="#6a528a"
            strokeWidth="2.3"
          />
          <ellipse cx="42" cy="19" rx="10" ry="3.2" transform="rotate(-10 42 19)" fill="rgba(255,255,255,0.45)" />
        </g>
      )}

      {hatId === 'hat-bear' && (
        <g>
          <path
            d="M21 39 C22 18, 78 18, 79 39 C68 31, 32 31, 21 39 Z"
            fill="#b08463"
            stroke="#5b3e2b"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <ellipse cx="44" cy="24" rx="10" ry="3" fill="rgba(255,235,214,0.35)" />
        </g>
      )}

      {hatId === 'hat-crown' && (
        <g transform="translate(30 4)">
          <path
            d="M4 24 L2 7 L13 15 L20 2 L27 15 L38 7 L36 24 Z"
            fill="#ffd84d"
            stroke="#9c7014"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="16.5" r="2.6" fill="#ff7fa3" />
          <circle cx="10.5" cy="18.5" r="1.8" fill="#8ad8ff" />
          <circle cx="29.5" cy="18.5" r="1.8" fill="#9de6b2" />
        </g>
      )}
    </svg>
  );
};

/**
 * Reusable room window renderer shared between the Home mascot corner
 * and the Store preview cards.
 */
export const MascotRoomWindow: React.FC<{
  windowId?: string | null;
  darkMode?: boolean;
  className?: string;
}> = ({ windowId = null, darkMode = false, className = '' }) => {
  const skyClass =
    windowId === 'window-sunset'
      ? 'bg-gradient-to-b from-[#ff9bb5] via-[#ffc599] to-[#fff0c4]'
      : windowId === 'window-stars'
        ? 'bg-gradient-to-b from-[#1f2452] via-[#343c7a] to-[#5660a3]'
        : windowId === 'window-rain'
          ? 'bg-gradient-to-b from-[#738ea8] via-[#9ab3c7] to-[#c7d9e6]'
          : windowId === 'window-rainbow'
            ? 'bg-gradient-to-b from-[#99dafc] via-[#d8f1ff] to-[#fef9e7]'
            : darkMode
              ? 'bg-gradient-to-b from-[#3b4a7a] to-[#5f6fa3]'
              : 'bg-gradient-to-b from-[#a8dcf7] to-[#e0f5ff]';

  const posClass = /\b(?:absolute|fixed|sticky)\b/.test(className) ? '' : 'relative';

  return (
    <div
      aria-hidden="true"
      className={`${posClass} rounded-2xl border-[4px] shadow-inner overflow-hidden ${
        darkMode ? 'border-[#5c4f73]' : 'border-[#fffdf7]'
      } ${skyClass} ${className}`}
    >
      {/* Sunset */}
      {windowId === 'window-sunset' && (
        <>
          <div className="w-8 h-8 rounded-full bg-[#ffe88a] absolute bottom-4 left-1/2 -translate-x-1/2 shadow-[0_0_16px_#ffd27a]" />
          <div className="absolute bottom-2 left-1 w-9 h-3 rounded-full bg-[#ffd4e0]/80" />
          <div className="absolute top-3 right-2 w-8 h-2.5 rounded-full bg-[#ffe5cf]/80" />
        </>
      )}

      {/* Starry Night */}
      {windowId === 'window-stars' && (
        <>
          <svg viewBox="0 0 24 24" className="w-6 h-6 absolute top-2.5 right-2.5 text-[#fff0a8]">
            <path fill="currentColor" d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9Z" />
          </svg>
          <span className="w-1.5 h-1.5 rounded-full bg-white absolute top-3 left-4 animate-pulse" />
          <span className="w-1 h-1 rounded-full bg-[#ffe9b3] absolute top-8 left-7" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/90 absolute bottom-5 left-3" />
          <span className="w-1 h-1 rounded-full bg-white/90 absolute bottom-6 right-5 animate-pulse" />
        </>
      )}

      {/* Cozy Rainy Day */}
      {windowId === 'window-rain' && (
        <>
          <div className="absolute top-2 left-2 flex items-end opacity-90">
            <span className="w-7 h-4 rounded-full bg-[#eef4f8]" />
            <span className="w-9 h-6 rounded-full bg-[#eef4f8] -ml-3" />
            <span className="w-6 h-4 rounded-full bg-[#eef4f8] -ml-3" />
          </div>
          <svg className="absolute inset-0 w-full h-full opacity-75" viewBox="0 0 96 96">
            <g stroke="#e0f2ff" strokeWidth="1.8" strokeLinecap="round">
              <line x1="20" y1="36" x2="14" y2="50" />
              <line x1="38" y1="42" x2="32" y2="56" />
              <line x1="56" y1="36" x2="50" y2="50" />
              <line x1="74" y1="44" x2="68" y2="58" />
              <line x1="28" y1="64" x2="22" y2="78" />
              <line x1="48" y1="68" x2="42" y2="82" />
              <line x1="68" y1="64" x2="62" y2="78" />
            </g>
          </svg>
        </>
      )}

      {/* Rainbow Sky */}
      {windowId === 'window-rainbow' && (
        <>
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
            <path d="M12 80 A38 38 0 0 1 88 80" stroke="#f79bb5" strokeWidth="6" fill="none" />
            <path d="M18 80 A32 32 0 0 1 82 80" stroke="#ffd299" strokeWidth="6" fill="none" />
            <path d="M24 80 A26 26 0 0 1 76 80" stroke="#fff2a3" strokeWidth="6" fill="none" />
            <path d="M30 80 A20 20 0 0 1 70 80" stroke="#a6e3c2" strokeWidth="6" fill="none" />
            <path d="M36 80 A14 14 0 0 1 64 80" stroke="#b9c6ff" strokeWidth="6" fill="none" />
          </svg>
          <div className="absolute bottom-2 left-1 flex items-end">
            <span className="w-6 h-3.5 rounded-full bg-white/95" />
            <span className="w-7 h-5 rounded-full bg-white/95 -ml-2.5" />
          </div>
          <div className="absolute bottom-2 right-1 flex items-end">
            <span className="w-7 h-5 rounded-full bg-white/95" />
            <span className="w-6 h-3.5 rounded-full bg-white/95 -ml-2.5" />
          </div>
        </>
      )}

      {/* Default Sky */}
      {!windowId && (
        <>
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
        </>
      )}

      {/* Window crossbars */}
      <div className="absolute inset-x-0 top-1/2 -translate-y-0.5 h-1 bg-white/70" />
      <div className="absolute inset-y-0 left-1/2 -translate-x-0.5 w-1 bg-white/70" />
    </div>
  );
};

/**
 * Reusable plant illustration for the mascot's room shelf/floor and Store previews.
 */
export const RoomPlantSvg: React.FC<{ plantId: string; size?: number }> = ({ plantId, size = 44 }) => (
  <svg width={size} height={size} viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    {plantId === 'plant-cactus' && (
      <g>
        <rect x="20" y="34" width="20" height="18" rx="4" fill="#e09872" stroke="#7d4f38" strokeWidth="1.8" />
        <rect x="17" y="31" width="26" height="5" rx="2.5" fill="#ebb08d" stroke="#7d4f38" strokeWidth="1.8" />
        <rect x="23" y="13" width="14" height="19" rx="7" fill="#77c482" stroke="#3c7344" strokeWidth="1.8" />
        <path d="M23 24 C16 24, 15 17, 19 17 C21 17, 21 21, 23 21" fill="#77c482" stroke="#3c7344" strokeWidth="1.6" />
        <circle cx="30" cy="11" r="4" fill="#ff9bb8" stroke="#9e4361" strokeWidth="1.4" />
        <circle cx="30" cy="11" r="1.4" fill="#ffe680" />
      </g>
    )}
    {plantId === 'plant-monstera' && (
      <g>
        <path d="M20 35 L40 35 L37 53 L23 53 Z" fill="#f7ede2" stroke="#8a7465" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M30 35 C22 25, 13 22, 14 14 C23 14, 29 22, 30 35 Z" fill="#5fb06f" stroke="#2f663a" strokeWidth="1.6" />
        <path d="M30 35 C38 24, 48 21, 47 13 C37 12, 31 22, 30 35 Z" fill="#75c784" stroke="#2f663a" strokeWidth="1.6" />
        <path d="M30 35 C28 20, 29 10, 31 9 C35 12, 34 22, 30 35 Z" fill="#4f995f" stroke="#2f663a" strokeWidth="1.6" />
      </g>
    )}
    {plantId === 'plant-tulips' && (
      <g>
        <path d="M19 36 L41 36 L38 53 L22 53 Z" fill="#d9c6f7" stroke="#6c5691" strokeWidth="1.8" strokeLinejoin="round" />
        <line x1="25" y1="36" x2="21" y2="18" stroke="#5aa864" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="30" y1="36" x2="30" y2="14" stroke="#5aa864" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="35" y1="36" x2="39" y2="19" stroke="#5aa864" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M16 18 C16 11, 21 10, 21 14 C21 10, 26 11, 26 18 C26 22, 16 22, 16 18 Z" fill="#ff9bb5" stroke="#9e4361" strokeWidth="1.4" />
        <path d="M25 14 C25 7, 30 6, 30 10 C30 6, 35 7, 35 14 C35 18, 25 18, 25 14 Z" fill="#ffe17d" stroke="#a67f1e" strokeWidth="1.4" />
        <path d="M34 19 C34 12, 39 11, 39 15 C39 11, 44 12, 44 19 C44 23, 34 23, 34 19 Z" fill="#ffb8d0" stroke="#9e4361" strokeWidth="1.4" />
      </g>
    )}
    {plantId === 'plant-hanging' && (
      <g>
        <path d="M22 10 L38 10 L36 22 L24 22 Z" fill="#f6c7b6" stroke="#8a5a4a" strokeWidth="1.6" />
        <path d="M30 2 L24 10 M30 2 L36 10" stroke="#8a7465" strokeWidth="1.4" />
        <path d="M25 22 Q18 32 23 42 Q19 48 22 54" stroke="#4f995f" strokeWidth="2" fill="none" />
        <path d="M35 22 Q41 34 36 45 Q40 50 37 55" stroke="#4f995f" strokeWidth="2" fill="none" />
        <circle cx="21" cy="28" r="4" fill="#77c482" />
        <circle cx="24" cy="39" r="3.8" fill="#63b570" />
        <circle cx="38" cy="31" r="4" fill="#77c482" />
        <circle cx="35" cy="43" r="3.6" fill="#63b570" />
        <circle cx="22" cy="51" r="3" fill="#82cf8d" />
      </g>
    )}
  </svg>
);

interface MascotCornerCardProps {
  userName: string;
  petName: string;
  currentMood: MoodId;
  darkMode: boolean;
  ownedPetItems?: string[];
  equippedHat?: string | null;
  equippedGlasses?: string | null;
  equippedPlant?: string | null;
  equippedWindow?: string | null;
  onSelectMood: (mood: MoodId) => void;
  onRenamePet: (name: string) => void;
  onToggleEquip?: (category: PetShopCategory, itemId: string) => void;
  onOpenStore?: () => void;
}

/**
 * Cozy illustrated room scene featuring the customizable citrus mascot,
 * equipable accessories, customizable window sky, plants, speech bubble, and 6-mood tracker.
 */
export const MascotCornerCard: React.FC<MascotCornerCardProps> = ({
  userName,
  petName,
  currentMood,
  darkMode,
  ownedPetItems = [],
  equippedHat = null,
  equippedGlasses = null,
  equippedPlant = null,
  equippedWindow = null,
  onSelectMood,
  onRenamePet,
  onToggleEquip,
  onOpenStore,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(petName);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);

  const moodMeta = MOOD_OPTIONS.find((m) => m.id === currentMood) ?? MOOD_OPTIONS[0];
  const displayPet = petName.trim() || 'Yuzu';
  const greetingPrefix = userName.trim() ? `¡Hola, ${userName.trim()}!` : '¡Hola!';
  const ownedCatalog = PET_SHOP_ITEMS.filter((item) => ownedPetItems.includes(item.id));

  const savePetName = () => {
    const clean = nameDraft.trim() || 'Yuzu';
    onRenamePet(clean);
    setNameDraft(clean);
    setEditingName(false);
  };

  const isEquipped = (category: PetShopCategory, id: string) => {
    if (category === 'hat') return equippedHat === id;
    if (category === 'glasses') return equippedGlasses === id;
    if (category === 'plant') return equippedPlant === id;
    return equippedWindow === id;
  };

  return (
    <section
      aria-label="Rinconcito de tu mascota"
      className="mt-6 rounded-3xl border border-[var(--bujo-border)] bg-[var(--bujo-surface)] shadow-sm overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-[270px_1fr] items-stretch">
        {/* Cozy Pastel Room Scene */}
        <div
          className={`relative min-h-[196px] flex items-end justify-center p-4 overflow-hidden ${
            darkMode
              ? 'bg-gradient-to-b from-[#2f2740] via-[#342c44] to-[#2b2338]'
              : 'bg-gradient-to-b from-[#fff5e8] via-[#fff0df] to-[#f8e4d1]'
          }`}
        >
          {/* Customizable Window with sky */}
          <MascotRoomWindow
            windowId={equippedWindow}
            darkMode={darkMode}
            className="absolute top-4 left-4 w-24 h-24"
          />

          {/* Hanging plant if equipped */}
          {equippedPlant === 'plant-hanging' && (
            <div className="absolute top-0 left-[94px] z-[8] pointer-events-none">
              <RoomPlantSvg plantId="plant-hanging" size={50} />
            </div>
          )}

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

          {/* Floor plant if equipped */}
          {equippedPlant && equippedPlant !== 'plant-hanging' && (
            <div className="absolute bottom-6 right-3 z-[8] pointer-events-none">
              <RoomPlantSvg plantId={equippedPlant} size={50} />
            </div>
          )}

          {/* Pastel round rug */}
          <div
            aria-hidden="true"
            className={`absolute bottom-10 left-1/2 -translate-x-1/2 w-40 h-11 rounded-full border-2 border-dashed ${
              darkMode
                ? 'bg-[#4f3e5f]/80 border-[#a98ec4]/50'
                : 'bg-[#fbdbe3]/85 border-[#e8a3b4]/60'
            }`}
          />

          {/* Interactive Citrus Mascot (click to open quick wardrobe) */}
          <div className="relative z-10 flex flex-col items-center pb-0.5">
            <button
              type="button"
              onClick={() => setWardrobeOpen((v) => !v)}
              aria-label={`Abrir ropero de ${displayPet}`}
              title={`Toca a ${displayPet} para cambiar accesorios y decoración`}
              className="mascot-bob mb-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--bujo-accent)] rounded-full transition hover:scale-105"
            >
              <CitrusMascot
                mood={currentMood}
                size={96}
                hatId={equippedHat}
                glassesId={equippedGlasses}
              />
            </button>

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

        {/* Speech Bubble + Quick Wardrobe + 6-Mood Citrus Selector */}
        <div className="p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="relative rounded-2xl bg-[var(--bujo-surface-alt)] border border-dashed border-[var(--bujo-border)] px-4 py-3.5 flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-sm sm:text-base font-semibold text-[var(--bujo-ink)]">
                {greetingPrefix} Soy {displayPet} · ¿Cómo estuvo tu día hoy?
              </p>
              <p className="text-xs sm:text-sm text-[var(--bujo-ink-muted)] mt-1 leading-relaxed">
                {moodMeta.bubblePhrase}
              </p>
            </div>
            {onOpenStore && (
              <button
                type="button"
                onClick={() => setWardrobeOpen((v) => !v)}
                aria-expanded={wardrobeOpen}
                title="Ropero y decoración de tu mascota"
                className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--bujo-accent-strong)]" />
                <span className="hidden sm:inline">Ropero</span>
              </button>
            )}
          </div>

          {wardrobeOpen ? (
            <div
              data-testid="pet-wardrobe-drawer"
              className="rounded-2xl bg-[var(--bujo-surface-alt)]/75 border border-[var(--bujo-border)] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--bujo-ink)]">
                  Accesorios y decoración de {displayPet}
                </span>
                <div className="flex items-center gap-1.5">
                  {onOpenStore && (
                    <button
                      type="button"
                      onClick={() => {
                        setWardrobeOpen(false);
                        onOpenStore();
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--bujo-accent)] text-[#2a1b22] px-2.5 py-1 text-[11px] font-bold hover:opacity-90 cursor-pointer"
                    >
                      <Store className="w-3 h-3" />
                      Ir a la Tienda
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Cerrar ropero"
                    onClick={() => setWardrobeOpen(false)}
                    className="w-6 h-6 rounded-lg flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {ownedCatalog.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {ownedCatalog.map((item) => {
                    const active = isEquipped(item.category, item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleEquip?.(item.category, item.id)}
                        className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-[var(--bujo-accent)] text-[#2a1b22] border-[var(--bujo-accent-strong)]'
                            : 'bg-[var(--bujo-surface)] text-[var(--bujo-ink)] border-[var(--bujo-border)] hover:bg-[var(--bujo-accent-soft)]'
                        }`}
                      >
                        {item.name} {active ? '✓' : ''}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--bujo-ink-muted)]">
                  Aún no tienes accesorios. Gana gemas escribiendo y visita la Tienda para conseguir gorritos, lentes, plantitas y ventanas.
                </p>
              )}
            </div>
          ) : (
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
          )}
        </div>
      </div>
    </section>
  );
};
