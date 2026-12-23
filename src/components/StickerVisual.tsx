import React from 'react';

interface StickerVisualProps {
  kind: 'emoji' | 'svg' | 'image' | 'phrase';
  label: string;
  src?: string;
  bg?: string;
  className?: string;
}

export const StickerVisual: React.FC<StickerVisualProps> = ({ kind, label, src, bg, className = '' }) => {
  if (kind === 'phrase') {
    return (
      <div
        className={`px-3 py-1.5 rounded-xl border-2 border-dashed border-[#8a6d62]/55 font-display text-sm font-semibold text-[#4a3933] shadow-sm whitespace-nowrap select-none ${className}`}
        style={{ backgroundColor: bg || '#fce2ea' }}
      >
        {label}
      </div>
    );
  }

  if (kind === 'image') {
    if (!src) {
      return (
        <div
          aria-label={label}
          className={`w-16 h-16 rounded-xl bg-[var(--bujo-surface-alt)]/70 animate-pulse ${className}`}
        />
      );
    }
    return (
      <img
        src={src}
        alt={label}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`max-w-[112px] max-h-[112px] object-contain drop-shadow-sm select-none pointer-events-none ${className}`}
      />
    );
  }

  if (kind === 'svg') {
    return (
      <div
        className={`w-14 h-14 rounded-2xl border-2 border-white shadow-sm flex items-center justify-center select-none ${className}`}
        style={{ backgroundColor: bg || '#fde9a9' }}
      >
        {src === 'ribbon' && (
          <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
            <path d="M24 24 C14 14, 6 20, 10 28 C13 33, 21 28, 24 24 Z" fill="#f28fa9" stroke="#7a515d" strokeWidth="2.5" />
            <path d="M24 24 C34 14, 42 20, 38 28 C35 33, 27 28, 24 24 Z" fill="#f28fa9" stroke="#7a515d" strokeWidth="2.5" />
            <path d="M21 27 L15 40 L21 36 L24 41" fill="#e57896" stroke="#7a515d" strokeWidth="2" strokeLinejoin="round" />
            <path d="M27 27 L33 40 L27 36 L24 41" fill="#e57896" stroke="#7a515d" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="24" cy="24" r="4.5" fill="#fff0f4" stroke="#7a515d" strokeWidth="2.2" />
          </svg>
        )}
        {src === 'heart' && (
          <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
            <path
              d="M24 39 C12 31, 8 23, 8 17 C8 11, 13 8, 18 8 C21 8, 23 10, 24 12 C25 10, 27 8, 30 8 C35 8, 40 11, 40 17 C40 23, 36 31, 24 39 Z"
              fill="#f7968e"
              stroke="#7a4c49"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {src === 'cloud' && (
          <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
            <path
              d="M14 33 H35 C40 33 42 29 41 25 C40 22 37 20 34 20 C33 14 27 11 21 13 C17 14 15 17 14 21 C10 21 7 24 7 27 C7 31 10 33 14 33 Z"
              fill="#ffffff"
              stroke="#6786a3"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {(!src || src === 'star') && (
          <svg viewBox="0 0 48 48" className="w-10 h-10" aria-hidden="true">
            <path
              d="M24 7 L29.2 17.6 L41 19.3 L32.5 27.6 L34.5 39.4 L24 33.8 L13.5 39.4 L15.5 27.6 L7 19.3 L18.8 17.6 Z"
              fill="#ffd670"
              stroke="#9b7320"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
    );
  }

  return <span className={`text-4xl leading-none select-none drop-shadow-sm ${className}`}>{label}</span>;
};
