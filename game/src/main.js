// Boot and the one loop: input is read on click, the day advances on End Day,
// and the renderer paints the garden every frame with a slow ambient time.
// ?seed=N fixes weather, pests and market. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { createRandom } from './random.js';
import { createState } from './state.js';
import { clickBed, endDay, sellAll } from './rules.js';
import { ACTION_END_DAY, ACTION_SELL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';
import { playCoin, playDay, playHarvest, playPlant, playWater } from './sound.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(createRandom(seed));
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    state.animTime = name === 'play' ? 1.2 : name === 'end' ? 0.8 : 0.6;
    renderer.draw(state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, state, {
    onSelect() { },
    onBed(index) {
      const before = state.harvestedTotal;
      const coinsBefore = state.coins;
      const ok = clickBed(state, index);
      if (!ok) return;
      if (state.tool === 'can') playWater();
      else if (state.harvestedTotal > before) playHarvest();
      else if (state.coins < coinsBefore) playPlant();
      announce(state.message);
    },
    onRestart() {
      const fresh = createState(createRandom(seed));
      for (const key of Object.keys(fresh)) state[key] = fresh[key];
      announce('Kebun baru dimulai. Hari 1.');
    },
  });
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    state.animTime += dt;
    for (const p of state.particles) { p.y += p.vy; p.life -= dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const pop of state.popups) pop.life -= dt;
    state.popups = state.popups.filter((p) => p.life > 0);
    const actions = input.takeActions();
    if (actions & ACTION_END_DAY && !state.over) {
      if (endDay(state)) { playDay(); announce(state.message); }
    }
    if (actions & ACTION_SELL) {
      const before = state.coins;
      sellAll(state);
      if (state.coins > before) playCoin();
      announce(state.message);
    }
    renderer.draw(state, state.over ? SCREEN_OVER : SCREEN_PLAY);
  }
  announce('Kebun Empat Musim. Pilih benih, klik bedengan untuk menanam, lalu akhiri hari.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
