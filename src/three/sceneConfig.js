export const CARD_CONFIG = {
  width: 6.4,
  height: 4.35,
  depth: 0.24,
  cornerRadius: 0.38,
  bevelThickness: 0.055,
  bevelSize: 0.045,
};

export const STORY_DURATION = 44.0;

export const CHAPTERS = [
  {
    id: 'garden',
    index: 0,
    time: 0,
    title: 'Moonlit Garden',
    subtitle: 'Where every petal glows beneath the silver moon',
    accent: '#a9c8ff',
  },
  {
    id: 'fireflies',
    index: 1,
    time: 8.5,
    title: 'Firefly Whisper',
    subtitle: 'Golden sparks drifting over velvet blooms',
    accent: '#ffd875',
  },
  {
    id: 'butterflies',
    index: 2,
    time: 16.5,
    title: 'Iridescent Wings',
    subtitle: 'Luminous butterflies awakening in the dark',
    accent: '#88eeff',
  },
  {
    id: 'heart',
    index: 3,
    time: 24.5,
    title: 'Heart of Blooms',
    subtitle: 'Eighteen thousand flowers drawn to one center',
    accent: '#ff8fb8',
  },
  {
    id: 'portrait',
    index: 4,
    time: 33.0,
    title: 'Blooming Into You',
    subtitle: 'Every petal painted in your light',
    accent: '#ffc4de',
  },
];

export const PORTRAIT_MODES = {
  crop: {
    id: 'crop',
    label: 'Portrait Focus',
    url: '/portrait.jpg',
    cropMask: true,
  },
  full: {
    id: 'full',
    label: 'Full Photo',
    url: '/portrait-full.jpg',
    cropMask: false,
  },
};
