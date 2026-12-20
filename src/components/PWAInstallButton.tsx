import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, CheckCircle2, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-2 text-sm text-[#588c58] font-medium">
        <CheckCircle2 className="w-4 h-4" />
        <span>App instalada</span>
      </div>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold bg-[var(--bujo-accent)] text-white hover:bg-[var(--bujo-accent-strong)] transition whitespace-nowrap shrink-0 cursor-pointer'
            : 'inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold bg-[var(--bujo-accent)] text-white hover:bg-[var(--bujo-accent-strong)] shadow-sm transition whitespace-nowrap cursor-pointer min-h-[44px]'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#4a3933]/35 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
                  Instalar Momo Bujo
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar guía de instalación"
                onClick={() => setShowGuide(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-sm text-[var(--bujo-ink-muted)] leading-relaxed">
              {isIOS ? (
                <>
                  <p>1. Toca el botón <strong className="text-[var(--bujo-ink)]">Compartir</strong> en la barra de Safari.</p>
                  <p>2. Desliza y elige <strong className="text-[var(--bujo-ink)]">Añadir a pantalla de inicio</strong>.</p>
                  <p>3. ¡Listo! Se abrirá como app offline sin barra del navegador.</p>
                </>
              ) : (
                <>
                  <p>En Chrome o Edge, abre el menú del navegador y selecciona <strong className="text-[var(--bujo-ink)]">Instalar aplicación</strong> o <strong className="text-[var(--bujo-ink)]">Añadir a pantalla de inicio</strong>.</p>
                  <p>Tus cuadernos, stickers, fuentes y audios se guardan localmente para funcionar sin conexión.</p>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-2xl py-2.5 text-sm font-semibold bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink)] hover:opacity-90 transition cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineNotice: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-[90] flex items-center gap-2 rounded-2xl bg-[#f7e39c] border border-[#d9ba57] px-3.5 py-2 text-xs font-semibold text-[#5e4710] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5" />
      <span>Modo sin conexión · Guardando localmente</span>
    </div>
  );
};
