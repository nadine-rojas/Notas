import React, { useState } from 'react';
import {
  ShieldCheck,
  Gem,
  Flame,
  Download,
  RotateCcw,
  BookOpen,
  Camera,
  Trash2,
  Sun,
  Moon,
} from 'lucide-react';
import { AppState } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  state: AppState;
  resolvedAvatarUrl: string;
  onUpdateName: (name: string) => void;
  onUpdatePetName: (name: string) => void;
  onUploadAvatar: (dataUrl: string) => void;
  onResetAvatar: () => void;
  onToggleDarkMode: () => void;
  onConfigurePattern: () => void;
  onRequestChangePattern: () => void;
  onRequestRemovePattern: () => void;
  onExportBackup: () => void;
  onResetApp: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  resolvedAvatarUrl,
  onUpdateName,
  onUpdatePetName,
  onUploadAvatar,
  onResetAvatar,
  onToggleDarkMode,
  onConfigurePattern,
  onRequestChangePattern,
  onRequestRemovePattern,
  onExportBackup,
  onResetApp,
}) => {
  const [nameInput, setNameInput] = useState(state.settings.userName);
  const [petNameInput, setPetNameInput] = useState(state.settings.petName || 'Yuzu');
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateName(nameInput.trim());
    const cleanPet = petNameInput.trim() || 'Yuzu';
    onUpdatePetName(cleanPet);
    setPetNameInput(cleanPet);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bujo-ink)]">
          Perfil y Ajustes
        </h1>
        <p className="text-sm text-[var(--bujo-ink-muted)] mt-1">
          Personaliza tu foto, apariencia, seguridad y guarda copias locales
        </p>
      </div>

      {/* Identity, Interactive Avatar & Real Stats */}
      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex flex-col items-center sm:items-start gap-2 shrink-0">
            <label
              title="Cambiar foto de perfil"
              className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-[var(--bujo-border)] shadow-sm bg-[var(--bujo-surface-alt)] cursor-pointer group block"
            >
              <img
                src={resolvedAvatarUrl}
                alt="Foto de perfil"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                <Camera className="w-6 h-6" />
              </span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                onChange={handleAvatarFile}
                aria-label="Subir foto de perfil"
                className="hidden"
              />
            </label>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1 rounded-xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer">
                <Camera className="w-3 h-3" />
                <span>Cambiar foto</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                  onChange={handleAvatarFile}
                  className="hidden"
                />
              </label>
              {state.settings.customAvatarKey && (
                <button
                  type="button"
                  onClick={onResetAvatar}
                  aria-label="Quitar foto personalizada"
                  title="Volver al avatar por defecto"
                  className="inline-flex items-center justify-center w-7 h-7 rounded-xl text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-accent-soft)] hover:text-[#d95b77] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveName} className="flex-1 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-semibold text-[var(--bujo-ink-muted)] mb-1.5">
                  Tu nombre (opcional)
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="¿Cómo quieres que te saludemos?"
                  className="w-full rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm text-[var(--bujo-ink)] placeholder:text-[var(--bujo-ink-muted)]/65 focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
                />
              </div>
              <div>
                <label htmlFor="profile-pet-name" className="block text-xs font-semibold text-[var(--bujo-ink-muted)] mb-1.5">
                  Nombre de tu mascota
                </label>
                <input
                  id="profile-pet-name"
                  type="text"
                  maxLength={18}
                  value={petNameInput}
                  onChange={(e) => setPetNameInput(e.target.value)}
                  placeholder="Ej. Yuzu, Mochi, Pomelo..."
                  className="w-full rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm text-[var(--bujo-ink)] placeholder:text-[var(--bujo-ink-muted)]/65 focus:outline-none focus:ring-2 focus:ring-[var(--bujo-accent)]"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="rounded-2xl px-5 py-2.5 text-sm font-semibold bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] hover:opacity-90 cursor-pointer min-h-[44px]"
              >
                {savedNotice ? '¡Guardado!' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        </div>

        <div className="mt-6 pt-5 border-t border-[var(--bujo-border)] grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="inline-flex items-center justify-center gap-1 font-display text-2xl font-semibold tabular-nums text-[var(--bujo-ink)]">
              <BookOpen className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
              {state.notes.length}
            </div>
            <div className="text-xs text-[var(--bujo-ink-muted)] mt-0.5">Páginas escritas</div>
          </div>
          <div>
            <div className="inline-flex items-center justify-center gap-1 font-display text-2xl font-semibold tabular-nums text-[var(--bujo-ink)]">
              <Flame className="w-4 h-4 text-[#e58859]" />
              {state.settings.streakDays}
            </div>
            <div className="text-xs text-[var(--bujo-ink-muted)] mt-0.5">Días seguidos</div>
          </div>
          <div>
            <div className="inline-flex items-center justify-center gap-1 font-display text-2xl font-semibold tabular-nums text-[var(--bujo-ink)]">
              <Gem className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
              {state.settings.gems}
            </div>
            <div className="text-xs text-[var(--bujo-ink-muted)] mt-0.5">Gemas</div>
          </div>
        </div>
      </div>

      {/* Appearance Light / Dark Toggle */}
      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-sm flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center shrink-0">
            {state.settings.darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
              Apariencia
            </h2>
            <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
              {state.settings.darkMode ? 'Modo Oscuro acogedor activo' : 'Modo Claro pastel activo'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-pressed={state.settings.darkMode}
          className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] text-[var(--bujo-ink)] hover:bg-[var(--bujo-accent-soft)] transition cursor-pointer shrink-0 min-h-[44px]"
        >
          {state.settings.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{state.settings.darkMode ? 'Cambiar a Claro' : 'Cambiar a Oscuro'}</span>
        </button>
      </div>

      {/* Security Pattern Lock */}
      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
              Bloqueo con Patrón 3×3
            </h2>
            <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
              {state.settings.patternHash
                ? 'Activo. Para cambiarlo o quitarlo primero tendrás que verificar tu patrón actual.'
                : 'Configura un patrón secreto de al menos 4 puntos para proteger cuadernos o notas.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {state.settings.patternHash ? (
            <>
              <button
                type="button"
                onClick={onRequestChangePattern}
                className="rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] hover:opacity-90 cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                Cambiar patrón
              </button>
              <button
                type="button"
                onClick={onRequestRemovePattern}
                className="rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[var(--bujo-ink-muted)] hover:bg-[var(--bujo-surface-alt)] cursor-pointer"
              >
                Quitar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onConfigurePattern}
              className="rounded-2xl px-4 py-2.5 text-sm font-semibold bg-[var(--bujo-accent)] text-[#2a1b22] dark:text-[#1c1822] hover:opacity-90 cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              Configurar patrón
            </button>
          )}
        </div>
      </div>

      {/* PWA Install & Local Backup */}
      <div className="rounded-3xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
              Aplicación instalable (PWA Offline)
            </h2>
            <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
              Descarga Momo Bujo en tu celular o computadora para abrirla sin internet.
            </p>
          </div>
          <PWAInstallButton />
        </div>

        <div className="pt-4 border-t border-[var(--bujo-border)] flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm font-semibold text-[var(--bujo-ink)] hover:opacity-90 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Exportar copia JSON
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Vaciar todos los cuadernos y datos locales? Esta acción no se puede deshacer.')) {
                onResetApp();
              }
            }}
            className="inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium text-[#c95370] dark:text-[#ff8aa3] hover:bg-[var(--bujo-accent-soft)] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Limpiar todos los datos
          </button>
        </div>
      </div>
    </div>
  );
};
