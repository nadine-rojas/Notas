import React from 'react';
import { Check, Gem, Lock } from 'lucide-react';
import { APP_THEMES } from '../data/stickers';
import { ThemeId } from '../types';

interface ThemeStoreViewProps {
  currentTheme: ThemeId;
  unlockedThemes: ThemeId[];
  gems: number;
  onSelectTheme: (theme: ThemeId) => void;
  onUnlockTheme: (theme: ThemeId, cost: number) => void;
}

export const ThemeStoreView: React.FC<ThemeStoreViewProps> = ({
  currentTheme,
  unlockedThemes,
  gems,
  onSelectTheme,
  onUnlockTheme,
}) => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bujo-ink)]">
            Tienda de Estilos Pastel
          </h1>
          <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
            Usa las gemas que ganas escribiendo cada día para desbloquear nuevas paletas
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm font-semibold tabular-nums">
          <Gem className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
          <span>{gems} gemas</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {APP_THEMES.map((theme) => {
          const isUnlocked = unlockedThemes.includes(theme.id);
          const isActive = currentTheme === theme.id;
          const canAfford = gems >= theme.cost;

          return (
            <div
              key={theme.id}
              className={`rounded-3xl bg-[var(--bujo-surface)] border p-5 flex flex-col justify-between gap-4 transition ${
                isActive ? 'border-[var(--bujo-accent-strong)] ring-2 ring-[var(--bujo-accent)]/30' : 'border-[var(--bujo-border)]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 mb-3">
                  {theme.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-8 h-8 rounded-xl border border-black/10 shadow-inner"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
                  {theme.name}
                </h2>
                <p className="text-sm text-[var(--bujo-ink-muted)] mt-1 leading-relaxed">
                  {theme.description}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2">
                {isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                      isActive
                        ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)]'
                        : 'bg-[var(--bujo-accent)] text-white hover:bg-[var(--bujo-accent-strong)]'
                    }`}
                  >
                    {isActive && <Check className="w-4 h-4" />}
                    <span>{isActive ? 'Activo' : 'Aplicar tema'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUnlockTheme(theme.id, theme.cost)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                      canAfford
                        ? 'bg-[var(--bujo-accent)] text-white hover:bg-[var(--bujo-accent-strong)] cursor-pointer'
                        : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)] cursor-not-allowed opacity-70'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span className="tabular-nums">Desbloquear · {theme.cost} gemas</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
