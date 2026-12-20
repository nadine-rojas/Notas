import React from 'react';
import { MoodId } from '../types';

interface CuteMascotProps {
  mood?: MoodId;
  size?: number;
}

export const CuteMascot: React.FC<CuteMascotProps> = ({ mood = 'happy', size = 64 }) => {
  const blushOpacity = mood === 'excited' ? 0.95 : mood === 'sad' ? 0.45 : 0.7;
  const mouthPath =
    mood === 'excited'
      ? 'M29 39 Q36 47 43 39 Z'
      : mood === 'happy'
        ? 'M30 39 Q36 44 42 39'
        : mood === 'calm'
          ? 'M31 40 Q36 42 41 40'
          : mood === 'sleepy'
            ? 'M33 41 Q36 39 39 41'
            : 'M30 42 Q36 38 42 42';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 72 72"
      className="mascot-bob shrink-0 select-none"
      role="img"
      aria-label="Mascota cuadernito de Momo Bujo"
    >
      {/* Cute tiny shadow */}
      <ellipse cx="36" cy="63" rx="18" ry="4" fill="#d8c3b3" opacity="0.45" />
      {/* Notebook body */}
      <rect x="15" y="13" width="42" height="46" rx="9" fill="#fce4ec" stroke="#7d5962" strokeWidth="2.5" />
      {/* Spine */}
      <rect x="15" y="13" width="9" height="46" rx="4.5" fill="#f3bfd0" stroke="#7d5962" strokeWidth="2.5" />
      {/* Rings */}
      <line x1="12" y1="22" x2="18" y2="22" stroke="#7d5962" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="12" y1="36" x2="18" y2="36" stroke="#7d5962" strokeWidth="2.6" strokeLinecap="round" />
      <line x1="12" y1="50" x2="18" y2="50" stroke="#7d5962" strokeWidth="2.6" strokeLinecap="round" />
      {/* Little magnetic tab */}
      <rect x="52" y="30" width="9" height="12" rx="4" fill="#fde5a2" stroke="#7d5962" strokeWidth="2.2" />
      {/* Eyes */}
      <g className="mascot-eye">
        {mood === 'sleepy' ? (
          <>
            <path d="M29 33 Q32 35 35 33" fill="none" stroke="#5f434a" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M39 33 Q42 35 45 33" fill="none" stroke="#5f434a" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="31" cy="33" r="2.6" fill="#5f434a" />
            <circle cx="42" cy="33" r="2.6" fill="#5f434a" />
            <circle cx="31.8" cy="32" r="0.9" fill="#ffffff" />
            <circle cx="42.8" cy="32" r="0.9" fill="#ffffff" />
          </>
        )}
      </g>
      {/* Blush */}
      <ellipse cx="27" cy="37" rx="3.2" ry="2" fill="#f39ab2" opacity={blushOpacity} />
      <ellipse cx="46" cy="37" rx="3.2" ry="2" fill="#f39ab2" opacity={blushOpacity} />
      {/* Mouth */}
      <path
        d={mouthPath}
        fill={mood === 'excited' ? '#e88aa1' : 'none'}
        stroke="#5f434a"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Tiny sparkle above head on happy/excited */}
      {(mood === 'excited' || mood === 'happy') && (
        <path
          d="M53 8 L54.5 12 L58.5 13.5 L54.5 15 L53 19 L51.5 15 L47.5 13.5 L51.5 12 Z"
          fill="#f7d877"
          stroke="#b88d2c"
          strokeWidth="1"
        />
      )}
    </svg>
  );
};
