import React, { useRef, useState } from 'react';
import { Lock, X, RotateCcw, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { hashPatternSequence, isValidPattern, verifyPatternSequence } from '../utils/journalHelpers';

export type PatternModalMode = 'unlock' | 'setup' | 'change' | 'remove';

interface PatternLockModalProps {
  mode: PatternModalMode;
  storedHash: string | null;
  title?: string;
  onSuccess: (newHash?: string | null) => void;
  onCancel: () => void;
}

const DOT_COORDS = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
  id: i,
  cx: 50 + (i % 3) * 80,
  cy: 50 + Math.floor(i / 3) * 80,
}));

export const PatternLockModal: React.FC<PatternLockModalProps> = ({
  mode,
  storedHash,
  title,
  onSuccess,
  onCancel,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const drawingRef = useRef(false);
  const pathRef = useRef<number[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [path, setPath] = useState<number[]>([]);
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);

  const setPathSync = (next: number[]) => {
    pathRef.current = next;
    setPath(next);
  };

  // Step state:
  // 'verify-current' -> used by unlock, change, remove
  // 'new-pattern'    -> used by setup and after verify-current in change
  // 'confirm-new'    -> confirm newly drawn pattern
  const [step, setStep] = useState<'verify-current' | 'new-pattern' | 'confirm-new'>(
    mode === 'setup' ? 'new-pattern' : 'verify-current'
  );
  const [draftPattern, setDraftPattern] = useState<number[] | null>(null);
  const [isError, setIsError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [stepOk, setStepOk] = useState(false);

  const initialMsg = () => {
    if (mode === 'setup') return 'Dibuja tu patrón secreto (mínimo 4 puntos)';
    if (mode === 'change') return 'Dibuja tu patrón actual para continuar';
    if (mode === 'remove') return 'Dibuja tu patrón actual para quitar el bloqueo';
    return 'Dibuja el patrón para desbloquear';
  };
  const [message, setMessage] = useState(initialMsg);

  const triggerError = (text: string) => {
    setIsError(true);
    setStepOk(false);
    setMessage(text);
    setShakeKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(110);
    }
    setTimeout(() => setPathSync([]), 420);
  };

  const getSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 260,
      y: ((clientY - rect.top) / rect.height) * 260,
    };
  };

  const findHitDot = (x: number, y: number): number | null => {
    for (const d of DOT_COORDS) {
      if (Math.hypot(x - d.cx, y - d.cy) <= 28) {
        return d.id;
      }
    }
    return null;
  };

  const finishStroke = (seq: number[]) => {
    drawingRef.current = false;
    setDrawing(false);
    setPointerPos(null);

    // Step 1: Verify existing pattern (required for unlock, change, and remove!)
    if (step === 'verify-current') {
      if (!verifyPatternSequence(seq, storedHash)) {
        triggerError('Patrón incorrecto. No puedes continuar sin el patrón actual.');
        return;
      }
      setIsError(false);
      setStepOk(true);
      if (mode === 'unlock') {
        onSuccess();
      } else if (mode === 'remove') {
        setMessage('Patrón verificado. Quitando bloqueo...');
        setTimeout(() => onSuccess(null), 320);
      } else if (mode === 'change') {
        setMessage('¡Correcto! Ahora dibuja tu nuevo patrón');
        setTimeout(() => {
          setPathSync([]);
          setStepOk(false);
          setStep('new-pattern');
        }, 420);
      }
      return;
    }

    // Step 2: Capture new pattern
    if (step === 'new-pattern') {
      if (!isValidPattern(seq)) {
        triggerError('Conecta al menos 4 puntos distintos.');
        return;
      }
      setDraftPattern(seq);
      setIsError(false);
      setStepOk(true);
      setMessage('Ahora confirma tu nuevo patrón');
      setTimeout(() => {
        setPathSync([]);
        setStepOk(false);
        setStep('confirm-new');
      }, 280);
      return;
    }

    // Step 3: Confirm new pattern
    if (draftPattern) {
      const same = draftPattern.length === seq.length && draftPattern.every((v, idx) => v === seq[idx]);
      if (same) {
        setIsError(false);
        setStepOk(true);
        setMessage('Patrón guardado');
        setTimeout(() => onSuccess(hashPatternSequence(seq)), 240);
      } else {
        setDraftPattern(null);
        setStep('new-pattern');
        triggerError('No coincidió. Vuelve a dibujar tu nuevo patrón.');
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    drawingRef.current = true;
    setDrawing(true);
    setIsError(false);
    setStepOk(false);
    setPointerPos(pt);
    const hit = findHitDot(pt.x, pt.y);
    setPathSync(hit !== null ? [hit] : []);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingRef.current) return;
    const pt = getSvgCoords(e.clientX, e.clientY);
    if (!pt) return;
    setPointerPos(pt);
    const hit = findHitDot(pt.x, pt.y);
    if (hit !== null && !pathRef.current.includes(hit)) {
      setPathSync([...pathRef.current, hit]);
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    finishStroke(pathRef.current);
  };

  const linePoints = path.map((id) => DOT_COORDS[id]);
  const headerTitle =
    title ||
    (mode === 'setup'
      ? 'Configurar patrón'
      : mode === 'change'
        ? step === 'verify-current'
          ? 'Verificar patrón actual'
          : 'Nuevo patrón secreto'
        : mode === 'remove'
          ? 'Quitar patrón'
          : 'Contenido protegido');

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label={headerTitle}
    >
      <div
        key={shakeKey}
        className={`w-full max-w-sm rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-2xl text-center ${
          isError ? 'animate-shake' : ''
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--bujo-ink)]">
            <span className="w-8 h-8 rounded-xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </span>
            <span>{headerTitle}</span>
          </div>
          <button
            type="button"
            aria-label="Cerrar candado"
            onClick={onCancel}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step progress indicator for change mode */}
        {mode === 'change' && (
          <div className="flex items-center justify-center gap-1.5 mt-2 mb-1">
            {(['verify-current', 'new-pattern', 'confirm-new'] as const).map((s) => (
              <span
                key={s}
                className={`h-1.5 rounded-full transition-all ${
                  step === s ? 'w-7 bg-[var(--bujo-accent)]' : 'w-2.5 bg-[var(--bujo-border)]'
                }`}
              />
            ))}
          </div>
        )}

        <p
          className={`text-sm mt-2 mb-4 min-h-[22px] inline-flex items-center justify-center gap-1.5 ${
            isError
              ? 'text-[#d95b77] dark:text-[#ff8aa3] font-semibold'
              : stepOk
                ? 'text-[#4f8a63] dark:text-[#96d6aa] font-semibold'
                : 'text-[var(--bujo-ink-muted)]'
          }`}
        >
          {isError && <ShieldAlert className="w-4 h-4 shrink-0" />}
          {stepOk && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{message}</span>
        </p>

        <div className="rounded-3xl bg-[#f5f0fb] dark:bg-[#1e1928] border border-[#e0d5f2] dark:border-[#493d61] p-3 inline-block touch-none select-none shadow-inner">
          <svg
            ref={svgRef}
            viewBox="0 0 260 260"
            className="w-60 h-60 cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            data-testid="pattern-lock-grid"
          >
            <defs>
              <filter id="pastelGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {linePoints.map((pt, i) => {
              const next = linePoints[i + 1];
              if (!next || pt.id === next.id) return null;
              return (
                <line
                  key={`${i}-${pt.id}-${next.id}`}
                  x1={pt.cx}
                  y1={pt.cy}
                  x2={next.cx}
                  y2={next.cy}
                  stroke={isError ? '#e06c86' : '#a98fe8'}
                  strokeWidth="8"
                  strokeLinecap="round"
                  filter="url(#pastelGlow)"
                  opacity="0.9"
                />
              );
            })}

            {drawing && linePoints.length > 0 && pointerPos && (
              <line
                x1={linePoints[linePoints.length - 1].cx}
                y1={linePoints[linePoints.length - 1].cy}
                x2={pointerPos.x}
                y2={pointerPos.y}
                stroke={isError ? '#e88aa0' : '#cfa8f5'}
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.65"
              />
            )}

            {DOT_COORDS.map((dot) => {
              const active = path.includes(dot.id);
              return (
                <g key={dot.id}>
                  <circle
                    cx={dot.cx}
                    cy={dot.cy}
                    r={active ? 20 : 14}
                    fill={active ? (isError ? '#fbd5de' : '#e5d9fc') : 'var(--bujo-surface)'}
                    stroke={active ? (isError ? '#d95b77' : '#967ae0') : '#b6a5d9'}
                    strokeWidth="2.5"
                    className="transition-all duration-100"
                  />
                  <circle
                    cx={dot.cx}
                    cy={dot.cy}
                    r={active ? 7 : 5}
                    fill={active ? (isError ? '#c94c68' : '#7b60c7') : '#b6a5d9'}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mt-4 flex items-center justify-center gap-4">
          {step === 'confirm-new' && (
            <button
              type="button"
              onClick={() => {
                setDraftPattern(null);
                setPathSync([]);
                setStep('new-pattern');
                setIsError(false);
                setMessage('Dibuja tu nuevo patrón (mínimo 4 puntos)');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bujo-ink-muted)] hover:text-[var(--bujo-ink)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reiniciar
            </button>
          )}
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-semibold text-[var(--bujo-ink-muted)] hover:text-[var(--bujo-ink)] cursor-pointer"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
