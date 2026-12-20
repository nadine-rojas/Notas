import React, { useRef } from 'react';
import { PAPER_COLORS } from '../data/stickers';

interface ColorWheelPickerProps {
  value: string;
  onChange: (hex: string) => void;
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const a = sn * Math.min(ln, 1 - ln);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export const ColorWheelPicker: React.FC<ColorWheelPickerProps> = ({ value, onChange }) => {
  const wheelRef = useRef<HTMLDivElement | null>(null);

  const pickColor = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = e.clientX - rect.left - cx;
    const dy = e.clientY - rect.top - cy;
    const dist = Math.min(cx, Math.hypot(dx, dy));
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    const hue = (angle + 360) % 360;
    const sat = Math.round((dist / cx) * 78);
    // Keep luminosity high so journal ink stays readable on pastel paper
    const light = Math.round(99 - (dist / cx) * 13);
    onChange(hslToHex(hue, sat, light));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div
          ref={wheelRef}
          role="slider"
          aria-label="Rueda de color pastel"
          aria-valuenow={0}
          tabIndex={0}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pickColor(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) pickColor(e);
          }}
          className="relative w-24 h-24 rounded-full color-wheel-ring border-2 border-white shadow-inner cursor-crosshair shrink-0"
          style={{
            backgroundImage:
              'radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0) 72%), conic-gradient(#f9c8d4, #fbd7be, #fcf0b8, #ccebce, #c2e2fa, #d9c8f8, #f7c8e5, #f9c8d4)',
          }}
        >
          <span
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 border-white shadow"
            style={{ backgroundColor: value }}
          />
        </div>
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              aria-label="Selector exacto de color de hoja"
              className="w-8 h-8 rounded-lg border border-[var(--bujo-border)] cursor-pointer bg-transparent p-0"
            />
            <span className="text-xs font-mono text-[var(--bujo-ink-muted)] uppercase">
              {value}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PAPER_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.name}
                aria-label={`Papel color ${c.name}`}
                onClick={() => onChange(c.hex)}
                className={`w-6 h-6 rounded-full border cursor-pointer transition hover:scale-110 ${
                  value.toLowerCase() === c.hex.toLowerCase()
                    ? 'border-[var(--bujo-ink)] ring-2 ring-[var(--bujo-accent)]/40'
                    : 'border-black/15'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
