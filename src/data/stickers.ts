import { MoodId, PaperType, ThemeId, WidgetType } from '../types';

/**
 * =========================================================================
 * CUSTOM_STICKERS — ¡PERSONALIZA AQUÍ TUS PROPIOS STICKERS!
 * -------------------------------------------------------------------------
 * Para añadir tus propios stickers:
 *   1. Coloca tus imágenes (.png, .webp, .svg) en /public/stickers/
 *      (por ejemplo: /public/stickers/gatito.png)
 *   2. Agrega una nueva entrada al arreglo CUSTOM_STICKERS de abajo:
 *      {
 *        id: 'mi-gatito',
 *        label: 'Gatito Kawaii',
 *        kind: 'image',
 *        src: '/stickers/gatito.png', // o una URL https://...
 *        category: 'Mis favoritos',
 *      }
 * También puedes subir stickers directamente desde la app con el botón
 * "+ Subir mi propio sticker" (se guardan localmente en IndexedDB).
 * =========================================================================
 */
export interface StickerPreset {
  id: string;
  label: string;
  kind: 'emoji' | 'svg' | 'image' | 'phrase';
  src?: string;
  bg?: string;
  category: string;
}

export const CUSTOM_STICKERS: StickerPreset[] = [
  // Frases motivadoras tipo bullet journal
  {
    id: 'phrase-got-this',
    label: 'I GOT THIS',
    kind: 'phrase',
    bg: '#fce2ea',
    category: 'Frases',
  },
  {
    id: 'phrase-right-path',
    label: 'I am on the right path',
    kind: 'phrase',
    bg: '#e5f4ea',
    category: 'Frases',
  },
  {
    id: 'phrase-slow-day',
    label: 'Día tranquilo & bonito',
    kind: 'phrase',
    bg: '#fff3c7',
    category: 'Frases',
  },
  {
    id: 'phrase-be-kind',
    label: 'Pequeños pasos cuentan',
    kind: 'phrase',
    bg: '#e7e1fa',
    category: 'Frases',
  },
  // Stickers ilustrados SVG / temporales
  {
    id: 'svg-star-stamp',
    label: '★',
    kind: 'svg',
    src: 'star',
    bg: '#fde9a9',
    category: 'Cute',
  },
  {
    id: 'svg-ribbon',
    label: 'Lazo',
    kind: 'svg',
    src: 'ribbon',
    bg: '#fbd5e2',
    category: 'Cute',
  },
  {
    id: 'svg-heart-seal',
    label: 'Sello',
    kind: 'svg',
    src: 'heart',
    bg: '#ffd8cb',
    category: 'Cute',
  },
  {
    id: 'svg-cloud',
    label: 'Nube',
    kind: 'svg',
    src: 'cloud',
    bg: '#d7ecfa',
    category: 'Cute',
  },
  // Emojis estéticos listos para arrastrar
  { id: 'em-strawberry', label: '🍓', kind: 'emoji', category: 'Doodles' },
  { id: 'em-matcha', label: '🍵', kind: 'emoji', category: 'Doodles' },
  { id: 'em-sparkle', label: '✨', kind: 'emoji', category: 'Doodles' },
  { id: 'em-flower', label: '🌸', kind: 'emoji', category: 'Doodles' },
  { id: 'em-moon', label: '🌙', kind: 'emoji', category: 'Doodles' },
  { id: 'em-cat', label: '🐱', kind: 'emoji', category: 'Doodles' },
  { id: 'em-camera', label: '📷', kind: 'emoji', category: 'Doodles' },
  { id: 'em-headphones', label: '🎧', kind: 'emoji', category: 'Doodles' },
  { id: 'em-cake', label: '🍰', kind: 'emoji', category: 'Doodles' },
  { id: 'em-letter', label: '💌', kind: 'emoji', category: 'Doodles' },
  { id: 'em-butterfly', label: '🦋', kind: 'emoji', category: 'Doodles' },
  { id: 'em-daisy', label: '🌼', kind: 'emoji', category: 'Doodles' },
];

export const MONTHS_ES = [
  'ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN',
  'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC',
];

export const MONTHS_FULL_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const WEEKDAYS_ES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

export interface MoodOptionMeta {
  id: MoodId;
  emoji: string;
  label: string;
  color: string;
  bodyColor: string;
  bodyShade: string;
  leafColor: string;
  bubblePhrase: string;
}

export const MOOD_OPTIONS: MoodOptionMeta[] = [
  {
    id: 'happy',
    emoji: '😊',
    label: 'Feliz',
    color: '#fff1b5',
    bodyColor: '#ffe066',
    bodyShade: '#f5be41',
    leafColor: '#69b86c',
    bubblePhrase: '¡Qué alegría verte sonreír hoy! Guardemos este momento bonito.',
  },
  {
    id: 'excited',
    emoji: '🤩',
    label: 'Emocionado',
    color: '#ffddc2',
    bodyColor: '#ffae66',
    bodyShade: '#f0873e',
    leafColor: '#5eb062',
    bubblePhrase: '¡Woooow, cuánta energía bonita! Cuéntamelo todo en tu cuaderno.',
  },
  {
    id: 'calm',
    emoji: '😌',
    label: 'Tranquilo',
    color: '#d4f2e3',
    bodyColor: '#a8e6cf',
    bodyShade: '#79cfa9',
    leafColor: '#52a36f',
    bubblePhrase: 'Respiramos despacito… qué lindo disfrutar un día en calma.',
  },
  {
    id: 'tired',
    emoji: '😴',
    label: 'Cansado',
    color: '#e7dcfb',
    bodyColor: '#d4bdf5',
    bodyShade: '#b395e3',
    leafColor: '#76b58b',
    bubblePhrase: 'Hoy hiciste suficiente. Date un descanso suavecito y mímate.',
  },
  {
    id: 'sad',
    emoji: '🥺',
    label: 'Triste',
    color: '#d4ecfc',
    bodyColor: '#a9dcf5',
    bodyShade: '#7abde3',
    leafColor: '#6bb395',
    bubblePhrase: 'Aquí estoy contigo abrazándote. Está bien sentirse sensible hoy.',
  },
  {
    id: 'stressed',
    emoji: '😣',
    label: 'Estresado',
    color: '#fbd9e5',
    bodyColor: '#f9b4c9',
    bodyShade: '#e588a6',
    leafColor: '#6cb378',
    bubblePhrase: 'Suelta todo lo que pesa en el papel; paso a paso lo resolvemos.',
  },
];

export const normalizeMoodId = (raw?: string): MoodId | undefined => {
  if (!raw) return undefined;
  if (raw === 'sleepy') return 'tired';
  return MOOD_OPTIONS.some((m) => m.id === raw) ? (raw as MoodId) : undefined;
};

export const BUILTIN_FONTS: { label: string; family: string; vibe: string }[] = [
  { label: 'Quicksand', family: '"Quicksand", sans-serif', vibe: 'Limpia & cute' },
  { label: 'Caveat', family: '"Caveat", cursive', vibe: 'Manuscrita' },
  { label: 'Patrick Hand', family: '"Patrick Hand", cursive', vibe: 'Cuaderno escolar' },
  { label: 'Architects Daughter', family: '"Architects Daughter", cursive', vibe: 'Bullet Journal' },
  { label: 'VT323', family: '"VT323", monospace', vibe: 'Retro Y2K Pixel' },
];

export const STICKY_COLORS = [
  { name: 'Mantequilla', hex: '#fff5b8' },
  { name: 'Durazno', hex: '#ffe1c6' },
  { name: 'Rosa leche', hex: '#ffdce6' },
  { name: 'Lavanda', hex: '#e9defe' },
  { name: 'Celeste', hex: '#d4f0ff' },
  { name: 'Matcha', hex: '#dff5dc' },
];

export const PAPER_COLORS = [
  { name: 'Crema', hex: '#fffdf7' },
  { name: 'Marfil', hex: '#fbf4e7' },
  { name: 'Rubor', hex: '#fff3f6' },
  { name: 'Lavanda', hex: '#f7f3ff' },
  { name: 'Cielo', hex: '#f2f9ff' },
  { name: 'Menta', hex: '#f1faf4' },
];

export interface CoverPreset {
  id: string;
  name: string;
  image?: string;
  coverColor: string;
  spineColor: string;
  claspColor: string;
  cropClass?: string;
}

export const COVER_PRESETS: CoverPreset[] = [
  {
    id: 'strawberry',
    name: 'Leche de fresa',
    image: '/src/assets/images/cover_personal_diary_1797802948524.jpg',
    coverColor: '#f8e6df',
    spineColor: '#e4b3bf',
    claspColor: '#f7dfa0',
    cropClass: 'scale-[1.2] object-center',
  },
  {
    id: 'moon-key',
    name: 'Luna & llave',
    image: '/src/assets/images/cover_secret_diary_1797802948494.jpg',
    coverColor: '#dcd5ee',
    spineColor: '#b7aadf',
    claspColor: '#f3d0df',
    cropClass: 'scale-[1.26] object-center',
  },
  {
    id: 'tulips',
    name: 'Tulipanes & té',
    image: '/src/assets/images/cover_creative_ideas_1797802948673.jpg',
    coverColor: '#fae8c8',
    spineColor: '#e5bc8d',
    claspColor: '#f5b8c2',
    cropClass: 'scale-[1.28] object-[62%_center]',
  },
  {
    id: 'instax-matcha',
    name: 'Instax & matcha',
    image: '/src/assets/images/cover_travel_cafes_1797802949828.jpg',
    coverColor: '#d4ebf2',
    spineColor: '#9ec5d8',
    claspColor: '#f7e0a8',
    cropClass: 'scale-[1.30] object-center',
  },
  {
    id: 'peach-linen',
    name: 'Lino durazno',
    coverColor: '#f7d6c2',
    spineColor: '#e3b297',
    claspColor: '#fff0d6',
  },
  {
    id: 'mint-dot',
    name: 'Menta suave',
    coverColor: '#d4ebd9',
    spineColor: '#a6cca9',
    claspColor: '#fae4a8',
  },
];

export const DEFAULT_AVATAR = '/src/assets/images/user_avatar_cute_1797802949222.jpg';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  description: string;
  swatches: string[];
  cost: number;
}

export const APP_THEMES: ThemeMeta[] = [
  {
    id: 'peach-cream',
    name: 'Durazno Crema',
    description: 'Cálido y suave como una libreta japonesa recién abierta.',
    swatches: ['#fcf6ee', '#f6bfa0', '#e58fa3', '#4a3933'],
    cost: 0,
  },
  {
    id: 'sakura',
    name: 'Sakura Milk',
    description: 'Tonos leche de fresa y pétalos de cerezo en primavera.',
    swatches: ['#fdf4f6', '#f2dce2', '#e88ca7', '#4d343d'],
    cost: 0,
  },
  {
    id: 'lavender',
    name: 'Lavanda Soñadora',
    description: 'Lila aterciopelado con notas cremosas de diario nocturno.',
    swatches: ['#f6f3fc', '#c9bdf0', '#9b82dc', '#3c3452'],
    cost: 15,
  },
  {
    id: 'matcha',
    name: 'Matcha Latte',
    description: 'Verde té sereno y papel marfil para escribir sin prisa.',
    swatches: ['#f4f7f1', '#b7e2ce', '#7cb07c', '#344332'],
    cost: 20,
  },
  {
    id: 'y2k-sky',
    name: 'Cielo Y2K',
    description: 'Celeste retro pastel inspirado en ventanas clásicas de los 2000.',
    swatches: ['#f0f6fc', '#a9d5ee', '#6eaee6', '#2c3e52'],
    cost: 25,
  },
];

export interface PageTemplateDef {
  id: string;
  name: string;
  emoji: string;
  paperType: PaperType;
  paperColor: string;
  starterContent: string;
  widgets: { type: WidgetType; x: number; y: number; data: Record<string, unknown> }[];
}

export const BUILTIN_TEMPLATES: PageTemplateDef[] = [
  {
    id: 'standard',
    name: 'Nota Estándar',
    emoji: '📝',
    paperType: 'lined',
    paperColor: '#fffdf7',
    starterContent: 'Hoy quiero recordar este momento especial:\n\n',
    widgets: [],
  },
  {
    id: 'health',
    name: 'Registro de Salud',
    emoji: '🍵',
    paperType: 'dot',
    paperColor: '#f1faf4',
    starterContent: 'Hidratación: ○ ○ ○ ○ ○ ○ ○ ○\nHoras de sueño:\nMovimiento suave del día:\n',
    widgets: [
      {
        type: 'checklist',
        x: 24,
        y: 230,
        data: {
          listTitle: 'Cómo me siento / Qué necesito',
          items: [
            { id: 'h1', text: 'Tomar un vaso de agua fresca', done: false },
            { id: 'h2', text: 'Estirar el cuello y hombros', done: false },
            { id: 'h3', text: 'Dormir antes de las 23:30', done: false },
          ],
        },
      },
      { type: 'weekdays', x: 24, y: 390, data: { selectedDays: [0, 2, 4] } },
    ],
  },
  {
    id: 'dream',
    name: 'Diario de Sueños',
    emoji: '🌙',
    paperType: 'blank',
    paperColor: '#f7f3ff',
    starterContent: 'Hora al despertar:\nLo que recuerdo del sueño:\nSensación al abrir los ojos:\n',
    widgets: [
      {
        type: 'reward',
        x: 24,
        y: 250,
        data: { reward: 'Un café tranquilo leyendo sin celular' },
      },
    ],
  },
  {
    id: 'travel',
    name: 'Diario de Viajes',
    emoji: '✈️',
    paperType: 'grid',
    paperColor: '#f2f9ff',
    starterContent: 'Lugar de hoy:\nCafé o comida favorita:\nUn sonido o aroma que quiero guardar:\n',
    widgets: [
      {
        type: 'music',
        x: 24,
        y: 250,
        data: { songTitle: 'Morning Train Lo-Fi', artist: 'Momo Radio' },
      },
    ],
  },
  {
    id: 'creative',
    name: 'Ideas Creativas',
    emoji: '🎨',
    paperType: 'dot',
    paperColor: '#fff9ea',
    starterContent: 'Paleta de inspiración:\nBoceto o concepto principal:\nSiguiente experimento:\n',
    widgets: [
      {
        type: 'focus',
        x: 24,
        y: 245,
        data: { minutes: '45', task: 'diseñar mi spread semanal' },
      },
    ],
  },
  {
    id: 'safe',
    name: 'Registro Seguro',
    emoji: '🔒',
    paperType: 'lined',
    paperColor: '#fff3f6',
    starterContent: 'Espacio privado solo para mí.\nLo que necesito soltar hoy:\n',
    widgets: [
      {
        type: 'checklist',
        x: 24,
        y: 240,
        data: {
          listTitle: 'Afirmaciones suaves',
          items: [
            { id: 's1', text: 'Estoy haciendo lo mejor que puedo', done: true },
            { id: 's2', text: 'Merezco descansar sin culpa', done: false },
          ],
        },
      },
    ],
  },
];
