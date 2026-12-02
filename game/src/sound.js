// Tiny synth blips with WebAudio, no sound files. Silent when audio is off.
let ctx = null;
function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}
function blip(freq, dur, type) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure never stops the game.
  }
}
export function playPlant() { blip(320, 0.12, 'triangle'); }
export function playWater() { blip(520, 0.18, 'sine'); }
export function playHarvest() { blip(660, 0.14, 'triangle'); setTimeout(() => blip(880, 0.14, 'triangle'), 90); }
export function playCoin() { blip(990, 0.12, 'sine'); setTimeout(() => blip(1320, 0.16, 'sine'), 80); }
export function playDay() { blip(440, 0.2, 'triangle'); }
