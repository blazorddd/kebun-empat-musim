// Every tuning number and colour in one place. Logical playfield is 1280x720.
// Palettes are warm and earthy and change with the season. All art is flat
// vector drawn in code, no outside images, no AI art, no pixel art.
export const FIELD = { width: 1280, height: 720 };
export const TOTAL_DAYS = 28;
export const DAYS_PER_SEASON = 7;
export const WATER_MAX = 8;

export const SEASONS = [
  { id: 'semi', name: 'SEMI', label: 'Semi', skyTop: '#8fd4f0', skyBot: '#dff7c8', ground: '#5ec24a', leaf: '#3f9a2e', accent: '#f2c94c', pill: '#8ed081' },
  { id: 'panas', name: 'PANAS', label: 'Panas', skyTop: '#ffd23e', skyBot: '#fff3c4', ground: '#6fbf3f', leaf: '#2f7d1e', accent: '#ef7d1a', pill: '#ffd23e' },
  { id: 'gugur', name: 'GUGUR', label: 'Gugur', skyTop: '#ffb36b', skyBot: '#ffe9b8', ground: '#7cc24a', leaf: '#c95a1e', accent: '#c94f2e', pill: '#f2a65a' },
  { id: 'dingin', name: 'DINGIN', label: 'Dingin', skyTop: '#a8c8ea', skyBot: '#e8f3fa', ground: '#79b98a', leaf: '#4a7a8a', accent: '#7fb3d5', pill: '#8fc3e8' },
];

export const WEATHERS = {
  cerah: { name: 'Cerah', icon: 'matahari', dry: 0.15 },
  hujan: { name: 'Hujan', icon: 'hujan', dry: -0.3 },
  panas: { name: 'Gelombang Panas', icon: 'panas', dry: 0.35 },
  badai: { name: 'Badai', icon: 'badai', dry: 0.1 },
};

export const PESTS = {
  semi: { name: 'Kutu', icon: 'kutu' },
  panas: { name: 'Belalang', icon: 'belalang' },
  gugur: { name: 'Siput', icon: 'siput' },
  dingin: { name: 'Ngengat Beku', icon: 'ngengat' },
};

// Six real vegetables. Numbers stay exactly as tuned (balance unchanged),
// only names and art changed to real plants.
// growth is in days at ideal water. bestSeason pays 1.5x and grows 1.25x.
export const CROPS = [
  { id: 'stroberi', name: 'Stroberi', short: 'STROBERI', cost: 4, growDays: 2, sell: 9, best: 'semi', waterNeed: 0.3, stem: '#3f7d2e', fruit: '#e23b2e', shape: 'stroberi', note: 'Cepat, murah' },
  { id: 'selada', name: 'Selada', short: 'SELADA', cost: 3, growDays: 2, sell: 7, best: 'semi', waterNeed: 0.4, stem: '#2f8a3a', fruit: '#2fae4e', shape: 'selada', note: 'Cepat, hemat' },
  { id: 'tomat', name: 'Tomat', short: 'TOMAT', cost: 6, growDays: 3, sell: 14, best: 'panas', waterNeed: 0.5, stem: '#3f7d2e', fruit: '#e23b2e', shape: 'tomat', note: 'Manis di Panas' },
  { id: 'wortel', name: 'Wortel', short: 'WORTEL', cost: 5, growDays: 3, sell: 12, best: 'gugur', waterNeed: 0.35, stem: '#5b8a2e', fruit: '#ef7d1a', shape: 'wortel', note: 'Kuat di Gugur' },
  { id: 'matahari', name: 'Bunga Matahari', short: 'MATAHARI', cost: 8, growDays: 4, sell: 20, best: 'gugur', waterNeed: 0.5, stem: '#4e5a8a', fruit: '#f2c94c', shape: 'matahari', note: 'Lambat, mahal' },
  { id: 'bungapink', name: 'Bunga Pink', short: 'BUNGA PINK', cost: 7, growDays: 4, sell: 18, best: 'dingin', waterNeed: 0.4, stem: '#3f7d2e', fruit: '#e87aa0', shape: 'bungapink', note: 'Usir hama' },
];

export const PALETTE = {
  panel: '#2e4a2b',
  panel2: '#3a5a35',
  cream: '#fdf6e3',
  ink: '#22331f',
  soil: '#6e4423',
  soilDark: '#5a3418',
  soilLight: '#8a5a30',
  bedEdge: '#8a5a2e',
  gold: '#f2c94c',
  red: '#e23b2e',
  white: '#ffffff',
  muted: '#d8e6c8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'kebun-empat-musim.best';
