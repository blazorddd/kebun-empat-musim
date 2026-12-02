// Mouse and keyboard input, mapped from client pixels to the 1280x720 field.
// Click targets: seed cards, tool buttons, beds, sell button, end day button.
import { CROPS, FIELD } from './config.js';
import { bedRect } from './render.js';

export const ACTION_END_DAY = 1;
export const ACTION_SELL = 2;

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * FIELD.width,
    y: ((clientY - rect.top) / rect.height) * FIELD.height,
  };
}

function bedAt(x, y) {
  for (let i = 0; i < 4; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function createInput(canvas, state, hooks) {
  let endDayQueued = false;
  let sellQueued = false;

  function handleClick(clientX, clientY) {
    const p = toLogical(canvas, clientX, clientY);
    state.mouse.x = p.x; state.mouse.y = p.y; state.mouse.inside = true;
    // End day button, in the message strip.
    if (p.x >= 1060 && p.x <= 1250 && p.y >= 518 && p.y <= 542) { endDayQueued = true; return; }
    // Sell button in the harvest basket.
    if (p.x >= 1120 && p.x <= 1240 && p.y >= 660 && p.y <= 696) { sellQueued = true; return; }
    // Seed cards.
    for (let i = 0; i < CROPS.length; i += 1) {
      const x = 24 + i * 110;
      if (p.x >= x && p.x <= x + 102 && p.y >= 578 && p.y <= 700) {
        state.selectedCrop = i; state.tool = 'seed';
        state.message = CROPS[i].name + ' dipilih. Klik bedengan untuk menanam.';
        hooks.onSelect();
        return;
      }
    }
    // Tool buttons.
    const toolIds = ['seed', 'can', 'harvest'];
    for (let i = 0; i < toolIds.length; i += 1) {
      const x = 700 + i * 62;
      if (p.x >= x && p.x <= x + 56 && p.y >= 578 && p.y <= 622) {
        state.tool = toolIds[i];
        state.message = toolIds[i] === 'can' ? 'Watering can siap. Klik bedengan untuk menyiram.' : toolIds[i] === 'harvest' ? 'Klik tanaman matang untuk memanen.' : 'Pilih benih, klik bedengan untuk menanam.';
        hooks.onSelect();
        return;
      }
    }
    // Beds.
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) { hooks.onBed(bed); return; }
  }

  canvas.addEventListener('click', (e) => handleClick(e.clientX, e.clientY));
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    state.mouse.x = p.x; state.mouse.y = p.y; state.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { state.mouse.inside = false; });

  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '6') {
      state.selectedCrop = Number(e.key) - 1; state.tool = 'seed';
      state.message = CROPS[state.selectedCrop].name + ' dipilih.';
      hooks.onSelect();
    } else if (e.key === 'w' || e.key === 'W') { state.tool = 'can'; state.message = 'Watering can siap.'; }
    else if (e.key === 'h' || e.key === 'H') { state.tool = 'harvest'; state.message = 'Klik tanaman matang untuk memanen.'; }
    else if (e.key === 's' || e.key === 'S') { sellQueued = true; }
    else if (e.key === ' ' || e.key === 'Enter') { endDayQueued = true; e.preventDefault(); }
    else if ((e.key === 'r' || e.key === 'R') && state.over) { hooks.onRestart(); }
  });

  return {
    takeActions() {
      let actions = 0;
      if (endDayQueued) { actions |= ACTION_END_DAY; endDayQueued = false; }
      if (sellQueued) { actions |= ACTION_SELL; sellQueued = false; }
      return actions;
    },
  };
}
