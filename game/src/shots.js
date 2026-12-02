// Deterministic screenshot scenes behind ?shot=start|play|end with seed=1.
// Each scene plays the real rules forward with a simple autopilot: plant the
// beds, water every day, harvest when mature, sell regularly, replant with a
// rotating crop. Same seed always gives the same frame.
import { CROPS } from './config.js';
import { clickBed, endDay, harvestBed, plantBed, sellAll, waterBed } from './rules.js';
import { isMature } from './state.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const ROTATION = [0, 1, 2, 3, 4, 5, 2, 4, 0, 3, 1, 5];

function autopilotDay(state, dayIndex) {
  // Harvest mature beds first, then plant empty beds, then water all.
  for (let i = 0; i < 4; i += 1) {
    if (isMature(state.beds[i])) harvestBed(state, i);
  }
  for (let i = 0; i < 4; i += 1) {
    if (!state.beds[i].crop && !state.beds[i].dead) {
      const want = ROTATION[(dayIndex * 4 + i) % ROTATION.length];
      const crop = CROPS[want];
      if (state.coins >= crop.cost) {
        state.selectedCrop = want; state.tool = 'seed';
        plantBed(state, i);
      }
    }
    if (state.beds[i].dead) clickBed(state, i);
  }
  for (let i = 0; i < 4; i += 1) {
    if (state.beds[i].crop) waterBed(state, i);
  }
  if (dayIndex % 4 === 3) sellAll(state);
  endDay(state);
}

function runDays(state, count) {
  for (let d = 0; d < count; d += 1) {
    if (state.over) break;
    autopilotDay(state, d);
  }
}

export function stageShot(name, state) {
  // Fresh state is created by the caller; reset the random sequence by
  // replaying from day 1. The caller passes a state built with seed 1.
  if (name === 'play') {
    runDays(state, 9);
    state.tool = 'can';
    state.mouse = { x: 663, y: 200, inside: true };
    state.animTime = 1.2;
    state.popups = []; state.particles = [];
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    runDays(state, 28);
    if (!state.over) {
      // Sell what is left and finish the year.
      sellAll(state);
      while (!state.over) endDay(state);
    }
    state.tool = 'harvest';
    state.mouse = { x: 640, y: 300, inside: false };
    state.animTime = 0.8;
    state.popups = []; state.particles = [];
    return { screen: SCREEN_OVER };
  }
  // start: two days in, beds at several stages, one bed already mature.
  runDays(state, 2);
  state.tool = 'can';
  state.mouse = { x: 663, y: 200, inside: true };
  state.animTime = 0.6;
  state.popups = []; state.particles = [];
  return { screen: SCREEN_PLAY };
}
