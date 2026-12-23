import React, { useState } from 'react';
import { Check, Gem, Lock, Sparkles, Palette } from 'lucide-react';
import { APP_THEMES } from '../data/stickers';
import { PET_SHOP_CATEGORIES, PET_SHOP_ITEMS, PetShopCategory } from '../data/petShop';
import { ThemeId } from '../types';
import { CitrusMascot, MascotRoomWindow, RoomPlantSvg } from './CitrusMascot';

interface ThemeStoreViewProps {
  currentTheme: ThemeId;
  unlockedThemes: ThemeId[];
  gems: number;
  petName: string;
  darkMode: boolean;
  ownedPetItems: string[];
  equippedHat: string | null;
  equippedGlasses: string | null;
  equippedPlant: string | null;
  equippedWindow: string | null;
  onSelectTheme: (theme: ThemeId) => void;
  onUnlockTheme: (theme: ThemeId, cost: number) => void;
  onBuyPetItem: (itemId: string, cost: number, category: PetShopCategory) => void;
  onToggleEquipPetItem: (category: PetShopCategory, itemId: string) => void;
}

export const ThemeStoreView: React.FC<ThemeStoreViewProps> = ({
  currentTheme,
  unlockedThemes,
  gems,
  petName,
  darkMode,
  ownedPetItems,
  equippedHat,
  equippedGlasses,
  equippedPlant,
  equippedWindow,
  onSelectTheme,
  onUnlockTheme,
  onBuyPetItem,
  onToggleEquipPetItem,
}) => {
  const [storeSection, setStoreSection] = useState<'themes' | 'pet'>('pet');
  const [petCategory, setPetCategory] = useState<PetShopCategory>('hat');

  const displayPet = petName.trim() || 'Yuzu';
  const filteredPetItems = PET_SHOP_ITEMS.filter((i) => i.category === petCategory);

  const isEquipped = (category: PetShopCategory, id: string) => {
    if (category === 'hat') return equippedHat === id;
    if (category === 'glasses') return equippedGlasses === id;
    if (category === 'plant') return equippedPlant === id;
    return equippedWindow === id;
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-28 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--bujo-ink)]">
            Tienda de Estilos y Mascota
          </h1>
          <p className="text-sm text-[var(--bujo-ink-muted)] mt-0.5">
            Usa tus gemas para desbloquear paletas pastel, accesorios y decoración para {displayPet}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] px-4 py-2.5 text-sm font-semibold tabular-nums shadow-sm">
          <Gem className="w-4 h-4 text-[var(--bujo-accent-strong)]" />
          <span>{gems} gemas</span>
        </div>
      </div>

      {/* Main section switcher */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[var(--bujo-surface)] border border-[var(--bujo-border)] shadow-sm">
        <button
          type="button"
          onClick={() => setStoreSection('pet')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition cursor-pointer ${
            storeSection === 'pet'
              ? 'bg-[var(--bujo-accent)] text-[#2a1b22] shadow-sm'
              : 'text-[var(--bujo-ink-muted)] hover:text-[var(--bujo-ink)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Accesorios de {displayPet}</span>
        </button>
        <button
          type="button"
          onClick={() => setStoreSection('themes')}
          className={`inline-flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-sm font-semibold transition cursor-pointer ${
            storeSection === 'themes'
              ? 'bg-[var(--bujo-accent)] text-[#2a1b22] shadow-sm'
              : 'text-[var(--bujo-ink-muted)] hover:text-[var(--bujo-ink)]'
          }`}
        >
          <Palette className="w-4 h-4" />
          <span>Estilos Pastel</span>
        </button>
      </div>

      {storeSection === 'pet' ? (
        <div className="space-y-5">
          {/* Live Room Preview Card */}
          <div
            className={`relative rounded-3xl border border-[var(--bujo-border)] overflow-hidden p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5 shadow-sm ${
              darkMode
                ? 'bg-gradient-to-r from-[#2e263d] via-[#342c44] to-[#282135]'
                : 'bg-gradient-to-r from-[#fff5e8] via-[#fff1e2] to-[#fce8d8]'
            }`}
          >
            <div className="relative w-52 h-36 rounded-2xl border border-[var(--bujo-border)]/70 bg-white/30 dark:bg-black/15 flex items-end justify-center p-2 shrink-0 overflow-hidden">
              <MascotRoomWindow
                windowId={equippedWindow}
                darkMode={darkMode}
                className="absolute top-2.5 left-2.5 w-20 h-20"
              />
              {equippedPlant === 'plant-hanging' && (
                <div className="absolute top-0 left-[72px] pointer-events-none">
                  <RoomPlantSvg plantId="plant-hanging" size={44} />
                </div>
              )}
              {equippedPlant && equippedPlant !== 'plant-hanging' && (
                <div className="absolute bottom-2 right-2 pointer-events-none">
                  <RoomPlantSvg plantId={equippedPlant} size={46} />
                </div>
              )}
              <div className="relative z-10 mascot-bob">
                <CitrusMascot
                  mood="happy"
                  size={84}
                  hatId={equippedHat}
                  glassesId={equippedGlasses}
                />
              </div>
            </div>

            <div className="text-center sm:text-left">
              <h2 className="font-display text-lg font-semibold text-[var(--bujo-ink)]">
                Habitación de {displayPet}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--bujo-ink-muted)] mt-1 leading-relaxed max-w-md">
                Todo lo que compres se guarda para siempre en tu dispositivo. Puedes equiparlo o quitarlo aquí mismo o tocando a {displayPet} en Inicio.
              </p>
              <p className="text-xs font-semibold text-[var(--bujo-accent-strong)] mt-2 tabular-nums">
                {ownedPetItems.length} de {PET_SHOP_ITEMS.length} artículos desbloqueados
              </p>
            </div>
          </div>

          {/* Pet Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {PET_SHOP_CATEGORIES.map((cat) => {
              const active = petCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPetCategory(cat.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                    active
                      ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)] border-[var(--bujo-accent)]'
                      : 'bg-[var(--bujo-surface)] text-[var(--bujo-ink-muted)] border-[var(--bujo-border)] hover:text-[var(--bujo-ink)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Pet Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredPetItems.map((item) => {
              const owned = ownedPetItems.includes(item.id);
              const active = isEquipped(item.category, item.id);
              const canAfford = gems >= item.cost;

              return (
                <div
                  key={item.id}
                  className={`rounded-3xl bg-[var(--bujo-surface)] border p-4 sm:p-5 flex items-center gap-4 transition ${
                    active
                      ? 'border-[var(--bujo-accent-strong)] ring-2 ring-[var(--bujo-accent)]/30'
                      : 'border-[var(--bujo-border)]'
                  }`}
                >
                  {/* Visual preview */}
                  <div className="w-20 h-20 rounded-2xl bg-[var(--bujo-surface-alt)] border border-[var(--bujo-border)] flex items-center justify-center shrink-0 overflow-hidden">
                    {item.category === 'hat' && (
                      <CitrusMascot mood="happy" size={68} hatId={item.id} />
                    )}
                    {item.category === 'glasses' && (
                      <CitrusMascot mood="happy" size={68} glassesId={item.id} />
                    )}
                    {item.category === 'plant' && (
                      <RoomPlantSvg plantId={item.id} size={58} />
                    )}
                    {item.category === 'window' && (
                      <MascotRoomWindow windowId={item.id} darkMode={darkMode} className="w-16 h-16" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-[var(--bujo-ink)] truncate">
                        {item.name}
                      </h3>
                      <p className="text-xs text-[var(--bujo-ink-muted)] mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onToggleEquipPetItem(item.category, item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[var(--bujo-accent-soft)] text-[var(--bujo-accent-strong)]'
                            : 'bg-[var(--bujo-accent)] text-[#2a1b22] hover:opacity-90'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{active ? 'Equipado (Quitar)' : 'Equipar'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyPetItem(item.id, item.cost, item.category)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition tabular-nums ${
                          canAfford
                            ? 'bg-[var(--bujo-accent)] text-[#2a1b22] hover:opacity-90 cursor-pointer'
                            : 'bg-[var(--bujo-surface-alt)] text-[var(--bujo-ink-muted)] cursor-not-allowed opacity-70'
                        }`}
                      >
                        <Lock className="w-3 h-3" />
                        <span>Comprar · {item.cost} gemas</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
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
                          : 'bg-[var(--bujo-accent)] text-[#2a1b22] hover:opacity-90'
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
                          ? 'bg-[var(--bujo-accent)] text-[#2a1b22] hover:opacity-90 cursor-pointer'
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
      )}
    </div>
  );
};
