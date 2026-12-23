export type PetShopCategory = 'hat' | 'glasses' | 'plant' | 'window';

export interface PetShopItem {
  id: string;
  category: PetShopCategory;
  name: string;
  description: string;
  cost: number;
}

export const PET_SHOP_CATEGORIES: { id: PetShopCategory; label: string }[] = [
  { id: 'hat', label: 'Gorritos' },
  { id: 'glasses', label: 'Lentes' },
  { id: 'plant', label: 'Plantitas' },
  { id: 'window', label: 'Ventanas' },
];

export const PET_SHOP_ITEMS: PetShopItem[] = [
  // Gorritos y accesorios de cabeza
  {
    id: 'hat-bow',
    category: 'hat',
    name: 'Moñito Rosa',
    description: 'Un lazo coqueto pastel encima de la hojita.',
    cost: 6,
  },
  {
    id: 'hat-beret',
    category: 'hat',
    name: 'Boina Pastel',
    description: 'Estilo artista de cafetería japonesa.',
    cost: 8,
  },
  {
    id: 'hat-bear',
    category: 'hat',
    name: 'Gorro de Oso',
    description: 'Orejas redonditas y suavecitas color cacao.',
    cost: 12,
  },
  {
    id: 'hat-crown',
    category: 'hat',
    name: 'Corona Dorada',
    description: 'Mini corona real con brillitos para días épicos.',
    cost: 18,
  },

  // Lentes
  {
    id: 'glasses-round',
    category: 'glasses',
    name: 'Lentes Redondos',
    description: 'Armazón dorada finita de lectura y estudio.',
    cost: 7,
  },
  {
    id: 'glasses-y2k',
    category: 'glasses',
    name: 'Lentes de Sol Y2K',
    description: 'Tinte lila retro con destello de los 2000.',
    cost: 10,
  },
  {
    id: 'glasses-heart',
    category: 'glasses',
    name: 'Lentes de Corazón',
    description: 'Montura rosa cute para celebrar días felices.',
    cost: 12,
  },

  // Plantitas de habitación
  {
    id: 'plant-cactus',
    category: 'plant',
    name: 'Cactus Kawaii',
    description: 'Macetita terracota con flor rosa en el estante.',
    cost: 6,
  },
  {
    id: 'plant-monstera',
    category: 'plant',
    name: 'Mini Monstera',
    description: 'Hojas verdes frescas junto a la alfombra.',
    cost: 8,
  },
  {
    id: 'plant-tulips',
    category: 'plant',
    name: 'Tulipanes Pastel',
    description: 'Ramo primaveral que alegra toda la habitación.',
    cost: 10,
  },
  {
    id: 'plant-hanging',
    category: 'plant',
    name: 'Enredadera Colgante',
    description: 'Plantita colgante con hojas suaves sobre la ventana.',
    cost: 14,
  },

  // Fondos de ventana
  {
    id: 'window-sunset',
    category: 'window',
    name: 'Atardecer Rosa',
    description: 'Cielo durazno y rosado con sol dorado bajando.',
    cost: 10,
  },
  {
    id: 'window-stars',
    category: 'window',
    name: 'Noche Estrellada',
    description: 'Luna creciente luminosa y estrellitas titilando.',
    cost: 12,
  },
  {
    id: 'window-rain',
    category: 'window',
    name: 'Día Lluvioso Acogedor',
    description: 'Lluvia suave de estudio ideal para escribir.',
    cost: 12,
  },
  {
    id: 'window-rainbow',
    category: 'window',
    name: 'Cielo con Arcoíris',
    description: 'Arcoíris pastel después de la lluvia entre nubes.',
    cost: 15,
  },
];

export function getPetShopItemById(id?: string | null): PetShopItem | undefined {
  if (!id) return undefined;
  return PET_SHOP_ITEMS.find((item) => item.id === id);
}
