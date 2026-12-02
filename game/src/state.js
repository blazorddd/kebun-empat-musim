// Game state: one plain object, no drawing and no browser in it.
// A day is the turn. Water and fertility carry between days.
import { CROPS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, WATER_MAX, WEATHERS } from './config.js';
import { pickWeighted } from './random.js';

export function seasonForDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

export function seasonIndexForDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function makeBed() {
  return {
    crop: null, growth: 0, moisture: 0.5, fertility: 1.0,
    health: 1.0, wilt: 0, rot: 0, wateredToday: false,
    waterCountToday: 0, pest: false, dead: false, justPlanted: false,
  };
}

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function stageOf(bed) {
  if (!bed.crop) return -1;
  if (bed.dead) return 4;
  if (bed.rot > 0) return 5;
  if (bed.growth < 0.25) return 0;
  if (bed.growth < 0.5) return 1;
  if (bed.growth < 1) return 2;
  return 3;
}

export function isMature(bed) {
  return bed.crop !== null && !bed.dead && bed.rot === 0 && bed.growth >= 1;
}

export function daysLeft(bed) {
  if (!bed.crop) return 0;
  const crop = cropById(bed.crop);
  return Math.max(0, Math.ceil((1 - bed.growth) * crop.growDays));
}

export function rollWeather(random, season) {
  if (season.id === 'panas') {
    return pickWeighted(random, [
      { value: 'cerah', weight: 5 }, { value: 'panas', weight: 3 },
      { value: 'hujan', weight: 2 }, { value: 'badai', weight: 1 },
    ]);
  }
  if (season.id === 'dingin') {
    return pickWeighted(random, [
      { value: 'cerah', weight: 4 }, { value: 'hujan', weight: 3 },
      { value: 'badai', weight: 2 }, { value: 'panas', weight: 1 },
    ]);
  }
  return pickWeighted(random, [
    { value: 'cerah', weight: 6 }, { value: 'hujan', weight: 3 },
    { value: 'badai', weight: 1 }, { value: 'panas', weight: 1 },
  ]);
}

export function rollMarket(random, season) {
  const prices = {};
  for (const crop of CROPS) {
    const seasonal = crop.best === season.id ? 1.5 : 1.0;
    const jitter = 0.9 + random() * 0.3;
    prices[crop.id] = Math.max(1, Math.round(crop.sell * seasonal * jitter));
  }
  return prices;
}

export function createState(random) {
  const state = {
    random,
    day: 1,
    coins: 40,
    bestCoins: 0,
    waterTank: WATER_MAX,
    selectedCrop: 0,
    tool: 'seed',
    beds: [makeBed(), makeBed(), makeBed(), makeBed()],
    harvest: {},
    soldTotal: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    weather: 'cerah',
    market: {},
    message: 'Pilih benih, klik bedengan untuk menanam.',
    over: false,
    grade: '',
    mouse: { x: 640, y: 300, inside: false },
    animTime: 0,
    particles: [],
    popups: [],
  };
  for (const crop of CROPS) state.harvest[crop.id] = 0;
  state.market = rollMarket(random, seasonForDay(1));
  state.weather = rollWeather(random, seasonForDay(1));
  if (state.weather === 'hujan') {
    for (const bed of state.beds) bed.moisture = Math.min(1, bed.moisture + 0.3);
  }
  return state;
}

export function resetState(state) {
  const fresh = createState(state.random);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

export function seasonOf(state) {
  return seasonForDay(state.day);
}

export function weatherName(state) {
  return WEATHERS[state.weather].name;
}

export function harvestCount(state) {
  let n = 0;
  for (const id of Object.keys(state.harvest)) n += state.harvest[id];
  return n;
}

export function harvestValue(state) {
  let n = 0;
  for (const id of Object.keys(state.harvest)) n += state.harvest[id] * state.market[id];
  return n;
}

export function gradeFor(coins, harvested) {
  if (coins >= 220 && harvested >= 14) return 'Master Kebun';
  if (coins >= 160 && harvested >= 10) return 'Kebun Hebat';
  if (coins >= 110 && harvested >= 6) return 'Kebun Bagus';
  if (coins >= 70) return 'Kebun Pemula';
  return 'Kebun Belajar';
}

export { TOTAL_DAYS };
