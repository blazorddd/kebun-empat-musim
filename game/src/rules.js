// The rules: plant, water, harvest, sell, pests, weather and end of day.
// Growth each day depends on water carried from earlier days, soil fertility,
// season bonus and health. No water means wilt, too much water means rot.
import { CROPS, TOTAL_DAYS, WATER_MAX } from './config.js';
import { cropById, gradeFor, isMature, rollMarket, rollWeather, seasonForDay } from './state.js';

export function hasBungaPink(state) {
  return state.beds.some((b) => b.crop === 'bungapink' && !b.dead);
}

export function plantBed(state, index) {
  const bed = state.beds[index];
  if (!bed || state.over) return false;
  if (bed.dead) {
    bed.dead = false; bed.crop = null; bed.growth = 0; bed.health = 1; bed.wilt = 0; bed.rot = 0; bed.pest = false;
    state.message = 'Bedengan dibersihkan. Siap ditanam lagi.';
    return true;
  }
  if (bed.crop) { state.message = 'Bedengan ini sudah ada tanaman.'; return false; }
  const crop = CROPS[state.selectedCrop];
  if (state.coins < crop.cost) { state.message = 'Koin tidak cukup untuk benih ' + crop.name + '.'; return false; }
  state.coins -= crop.cost;
  bed.crop = crop.id; bed.growth = 0; bed.health = 1; bed.wilt = 0; bed.rot = 0; bed.pest = false; bed.justPlanted = true;
  state.plantedTotal += 1;
  state.message = crop.name + ' ditanam. Siram hari ini supaya tumbuh.';
  state.popups.push({ x: 0, y: 0, bed: index, text: '+' + crop.short, life: 1 });
  return true;
}

export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed || state.over) return false;
  if (state.waterTank <= 0) { state.message = 'Tangki air habis. Tunggu hari baru.'; return false; }
  state.waterTank -= 1;
  bed.waterCountToday += 1;
  bed.wateredToday = true;
  bed.moisture = Math.min(1, bed.moisture + 0.4);
  if (bed.waterCountToday >= 3) {
    bed.rot = 1; bed.health = Math.max(0.3, bed.health - 0.25);
    state.message = 'Terlalu banyak air, tanaman mulai busuk. Jangan siram lagi hari ini.';
  } else if (bed.crop) {
    state.message = 'Disiram. Tanah bedengan ' + (index + 1) + ' lembap.';
  } else {
    state.message = 'Tanah dibasahi. Tanam benih di sini.';
  }
  for (let i = 0; i < 10; i += 1) {
    state.particles.push({ bed: index, x: Math.random() * 40 - 20, y: 0, vy: 2 + Math.random() * 2, life: 0.6 });
  }
  return true;
}

export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed || state.over) return false;
  if (!isMature(bed)) {
    if (bed.crop) state.message = 'Belum matang. Tunggu ' + Math.max(0, Math.ceil((1 - bed.growth) * cropById(bed.crop).growDays)) + ' hari lagi.';
    else state.message = 'Bedengan kosong. Tanam dulu.';
    return false;
  }
  const crop = cropById(bed.crop);
  const yieldCount = bed.health >= 0.8 ? 2 : 1;
  state.harvest[crop.id] += yieldCount;
  state.harvestedTotal += yieldCount;
  state.message = 'Panen ' + crop.name + ' x' + yieldCount + '. Jual di pasar untuk koin.';
  bed.crop = null; bed.growth = 0; bed.health = 1; bed.wilt = 0; bed.rot = 0; bed.pest = false;
  bed.fertility = Math.max(0.4, bed.fertility - 0.15);
  bed.moisture = Math.max(0.2, bed.moisture - 0.1);
  state.popups.push({ x: 0, y: 0, bed: index, text: 'PANEN x' + yieldCount, life: 1.2 });
  return true;
}

export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROPS) {
    const n = state.harvest[crop.id];
    if (n > 0) { total += n * state.market[crop.id]; count += n; state.harvest[crop.id] = 0; }
  }
  if (count === 0) { state.message = 'Keranjang panen kosong. Panen dulu.'; return 0; }
  state.coins += total;
  state.soldTotal += total;
  state.message = 'Dijual ' + count + ' panen, dapat ' + total + ' koin. Harga musim: ' + seasonForDay(state.day).name + '.';
  return total;
}

export function clickBed(state, index) {
  if (state.tool === 'can') return waterBed(state, index);
  if (state.tool === 'harvest') return harvestBed(state, index);
  const bed = state.beds[index];
  if (bed && isMature(bed)) return harvestBed(state, index);
  return plantBed(state, index);
}

function applyPests(state, season) {
  const pestChance = hasBungaPink(state) ? 0.08 : 0.22;
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    if (!bed.crop || bed.dead) continue;
    if (state.random() < pestChance) {
      bed.pest = true; bed.health = Math.max(0.3, bed.health - 0.18);
      state.message = 'Hama ' + season.id + ' menyerang bedengan ' + (i + 1) + '. Tanam Bunga Pink untuk mengusirnya.';
    } else {
      bed.pest = false;
    }
  }
}

export function endDay(state) {
  if (state.over) return false;
  const season = seasonForDay(state.day);
  for (const bed of state.beds) {
    if (!bed.crop || bed.dead) {
      bed.fertility = Math.min(1, bed.fertility + 0.05);
      bed.waterCountToday = 0; bed.wateredToday = false; bed.justPlanted = false;
      continue;
    }
    const crop = cropById(bed.crop);
    const seasonBonus = crop.best === season.id ? 1.25 : 1.0;
    const waterFactor = bed.moisture >= crop.waterNeed ? 1 : Math.max(0.2, bed.moisture / crop.waterNeed);
    const growthStep = (1 / crop.growDays) * waterFactor * seasonBonus * bed.health * bed.fertility;
    bed.growth = Math.min(1.2, bed.growth + growthStep);
    if (bed.moisture < crop.waterNeed * 0.5) {
      bed.wilt += 1; bed.health = Math.max(0.3, bed.health - 0.15);
      if (bed.wilt >= 3) { bed.dead = true; state.message = 'Tanaman di satu bedengan layu dan mati karena tidak disiram.'; }
    } else {
      bed.wilt = 0;
    }
    if (bed.rot > 0) bed.health = Math.max(0.3, bed.health - 0.1);
    const dry = state.weather === 'hujan' ? -0.3 : state.weather === 'panas' ? 0.35 : 0.15;
    bed.moisture = Math.max(0, Math.min(1, bed.moisture - dry + (state.weather === 'hujan' ? 0.3 : 0)));
    bed.waterCountToday = 0; bed.wateredToday = false; bed.justPlanted = false;
  }
  applyPests(state, season);
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.grade = gradeFor(state.coins, state.harvestedTotal);
    state.message = 'Panen raya selesai. ' + state.grade + '!';
    return true;
  }
  const nextSeason = seasonForDay(state.day);
  state.weather = rollWeather(state.random, nextSeason);
  state.market = rollMarket(state.random, nextSeason);
  state.waterTank = WATER_MAX;
  if (state.weather === 'hujan') {
    for (const bed of state.beds) bed.moisture = Math.min(1, bed.moisture + 0.3);
  }
  const mature = state.beds.filter(isMature).length;
  state.message = 'Hari ' + state.day + ' (' + nextSeason.name + ', ' + state.weather + ').' + (mature > 0 ? ' ' + mature + ' tanaman siap panen.' : ' Siram tanamanmu.');
  return true;
}
