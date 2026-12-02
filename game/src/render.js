// Drawing only: flat vector art in code, seasonal palettes, big readable HUD.
// Logical size is 1280x720 and the canvas scales to the window.
import { CROPS, FIELD, PALETTE, SEASONS } from './config.js';
import { cropById, daysLeft, harvestCount, harvestValue, isMature, seasonOf, stageOf } from './state.js';

export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const BED_W = 480;
const BED_H = 210;
const BED_X = [120, 660];
const BED_Y = [74, 302];

export function bedRect(index) {
  return { x: BED_X[index % 2], y: BED_Y[Math.floor(index / 2)], w: BED_W, h: BED_H };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = (weight || '700') + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// A real pointed leaf: two curves meeting at a tip, with a centre vein.
function drawLeaf(ctx, x, y, angle, len, wid, color, vein) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wid, -len * 0.45, 0, -len);
  ctx.quadraticCurveTo(-wid, -len * 0.45, 0, 0);
  ctx.fill();
  ctx.strokeStyle = vein || 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -len + 5); ctx.stroke();
  ctx.restore();
}

function fruitBall(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.arc(x, y + r * 0.55, r * 0.45, 0, Math.PI); ctx.fill();
}

function drawPlant(ctx, crop, stage, cx, cy, scale, wilt, rot) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  // Soft shadow on the soil.
  ctx.fillStyle = 'rgba(60,30,10,0.20)';
  ctx.beginPath(); ctx.ellipse(0, 12, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (stage === 0) {
    ctx.fillStyle = '#7a4f2c';
    ctx.beginPath(); ctx.ellipse(0, 8, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a3a1a';
    ctx.beginPath(); ctx.ellipse(0, 6, 20, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(-10, 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -6); ctx.stroke();
    ctx.restore(); return;
  }
  const stemColor = wilt || rot ? '#8a6d3b' : crop.stem;
  const leafColor = wilt ? '#b08a3e' : rot ? '#c9a227' : crop.stem;
  const leafLight = wilt || rot ? leafColor : '#5cb85c';
  const bend = wilt ? 16 : 0;
  if (stage === 1) {
    ctx.strokeStyle = stemColor; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -12); ctx.stroke();
    drawLeaf(ctx, -2, -10, -0.7, 18, 7, leafColor);
    drawLeaf(ctx, 2, -10, 0.7, 18, 7, leafLight);
    drawLeaf(ctx, 0, -14, 0, 16, 6, leafColor);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(0, -18, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); return;
  }
  // Stage 2: taller stem, more pointed leaves, small fruit buds.
  ctx.strokeStyle = stemColor; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(bend, -12, bend + 2, -34); ctx.stroke();
  drawLeaf(ctx, -4, -12, -1.0, 24, 9, leafColor);
  drawLeaf(ctx, 4, -16, 1.0, 24, 9, leafLight);
  drawLeaf(ctx, -2, -26, -0.5, 20, 8, leafLight);
  drawLeaf(ctx, 2, -28, 0.5, 20, 8, leafColor);
  drawLeaf(ctx, 0, -32, 0, 18, 7, leafColor);
  if (stage === 2) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(bend + 8, -36, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bend - 8, -30, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); return;
  }
  // Stage 3, mature: each crop has its own detailed fruit cluster.
  ctx.strokeStyle = stemColor; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(bend, -16, bend + 2, -40); ctx.stroke();
  drawLeaf(ctx, -6, -14, -1.1, 26, 10, leafColor);
  drawLeaf(ctx, 6, -18, 1.1, 26, 10, leafLight);
  drawLeaf(ctx, -4, -30, -0.6, 22, 8, leafLight);
  drawLeaf(ctx, 4, -32, 0.6, 22, 8, leafColor);
  if (crop.shape === 'stroberi') {
    // Strawberry: small red berries clustered among green leaves,
    // with a tiny white flower on top.
    drawLeaf(ctx, bend - 2, -44, -0.3, 18, 7, leafColor);
    drawLeaf(ctx, bend + 4, -38, 0.4, 16, 7, leafLight);
    fruitBall(ctx, bend - 12, -40, 7, crop.fruit);
    fruitBall(ctx, bend + 10, -44, 7, crop.fruit);
    fruitBall(ctx, bend + 2, -52, 6, crop.fruit);
    fruitBall(ctx, bend - 4, -30, 6, crop.fruit);
    fruitBall(ctx, bend + 14, -30, 5, crop.fruit);
    ctx.fillStyle = '#fdf6e3';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(bend + 16 + Math.cos(a) * 4, -58 + Math.sin(a) * 4, 3.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath(); ctx.arc(bend + 16, -58, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'selada') {
    // Lettuce: a big rosette of broad green leaves, light heart inside.
    for (let i = 0; i < 8; i += 1) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.45;
      drawLeaf(ctx, bend, -32, a, 28, 11, i % 2 ? leafLight : leafColor);
    }
    drawLeaf(ctx, bend, -28, -0.5, 20, 8, '#7ed67e');
    drawLeaf(ctx, bend, -28, 0.5, 20, 8, '#7ed67e');
    drawLeaf(ctx, bend, -30, 0, 22, 9, '#a8e6a8');
  } else if (crop.shape === 'tomat') {
    // Tomato: big round red fruit clustered like the mockup, with
    // green calyx stars on top of each fruit.
    drawLeaf(ctx, bend - 2, -44, -0.3, 18, 7, leafColor);
    for (const [ox, oy, r] of [[-13, -40, 12], [12, -44, 13], [0, -56, 11], [-14, -28, 10], [14, -28, 9]]) {
      fruitBall(ctx, bend + ox, oy, r, crop.fruit);
      ctx.fillStyle = '#3f7d2e';
      ctx.beginPath(); ctx.moveTo(bend + ox, oy - r - 2); ctx.lineTo(bend + ox - 4, oy - r + 3); ctx.lineTo(bend + ox + 4, oy - r + 3); ctx.closePath(); ctx.fill();
    }
  } else if (crop.shape === 'wortel') {
    // Carrot: leafy green top, orange root tips showing at the soil line.
    drawLeaf(ctx, -8, -16, -0.9, 28, 8, leafColor);
    drawLeaf(ctx, 8, -16, 0.9, 28, 8, leafLight);
    drawLeaf(ctx, 0, -24, 0, 30, 8, leafColor);
    drawLeaf(ctx, -3, -20, -0.4, 24, 7, leafLight);
    drawLeaf(ctx, 3, -20, 0.4, 24, 7, leafColor);
    for (const [ox, oy] of [[-14, 2], [0, 6], [14, 2]]) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.moveTo(bend + ox, oy - 6); ctx.lineTo(bend + ox + 9, oy + 10); ctx.lineTo(bend + ox - 9, oy + 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c95a00'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(bend + ox - 4, oy + 2); ctx.lineTo(bend + ox + 4, oy + 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bend + ox - 4, oy + 6); ctx.lineTo(bend + ox + 4, oy + 6); ctx.stroke();
    }
  } else if (crop.shape === 'matahari') {
    // Sunflower: tall stalk, broad leaves, one big yellow head with a
    // brown centre and petals all around.
    ctx.strokeStyle = stemColor; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(bend + 2, -58); ctx.stroke();
    drawLeaf(ctx, -4, -20, -1.2, 30, 10, leafColor);
    drawLeaf(ctx, 4, -32, 1.2, 30, 10, leafLight);
    const hx = bend + 2;
    const hy = -62;
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 16, hy + Math.sin(a) * 16, 7, 12, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6b4220';
    ctx.beginPath(); ctx.arc(hx, hy, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath(); ctx.arc(hx - 3, hy - 3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 4, hy + 3, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 2, hy - 5, 2, 0, Math.PI * 2); ctx.fill();
  } else {
    // Pink flower: four pink blooms with petals and yellow hearts.
    for (const [ox, oy] of [[-14, -44], [12, -50], [0, -60], [2, -34]]) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(bend + ox + Math.cos(a) * 7, oy + Math.sin(a) * 7, 6, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(bend + ox, oy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawCan(ctx, x, y, scale) {
  const s = scale || 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // Big detailed watering can: ribbed body, rim, handle, long spout,
  // sprinkler rose with holes, and clear falling droplets.
  ctx.fillStyle = '#2f6aa8';
  roundRect(ctx, -36, -20, 62, 42, 12); ctx.fill();
  ctx.fillStyle = '#3b7dc4';
  roundRect(ctx, -34, -18, 58, 38, 10); ctx.fill();
  ctx.fillStyle = '#5aa3e0';
  roundRect(ctx, -30, -16, 10, 34, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-14, -14); ctx.lineTo(-14, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-2, -14); ctx.lineTo(-2, 14); ctx.stroke();
  ctx.fillStyle = '#2f6aa8';
  ctx.beginPath(); ctx.ellipse(-5, -18, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath(); ctx.ellipse(-5, -19, 24, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Spout with rose head.
  ctx.fillStyle = '#2f6aa8';
  ctx.beginPath(); ctx.moveTo(24, -10); ctx.lineTo(58, -34); ctx.lineTo(62, -26); ctx.lineTo(26, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3b7dc4';
  ctx.beginPath(); ctx.moveTo(24, -8); ctx.lineTo(54, -30); ctx.lineTo(57, -25); ctx.lineTo(26, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5aa3e0';
  ctx.beginPath(); ctx.arc(62, -32, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f4e79';
  for (const [dx, dy] of [[-3, -3], [3, -3], [0, 0], [-3, 3], [3, 3]]) {
    ctx.beginPath(); ctx.arc(62 + dx, -32 + dy, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // Handle.
  ctx.strokeStyle = '#2f6aa8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-8, -16, 18, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  ctx.strokeStyle = '#5aa3e0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-8, -16, 18, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  // Falling droplets, each with a highlight.
  for (let i = 0; i < 5; i += 1) {
    const dx = 66 + i * 5;
    const dy = -18 + i * 11;
    ctx.fillStyle = '#4aa3df';
    ctx.beginPath(); ctx.ellipse(dx, dy, 3.5, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(dx - 1, dy - 2, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFlower(ctx, x, y, color, scale) {
  const s = scale || 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const FLOWER_COLORS = ['#e87aa0', '#f2b705', '#e23b2e', '#b678e8', '#f5f0e6'];

// Small gardener with a straw hat, drawn in code. He stands in the garden
// paths and holds the watering can when the can tool is active.
function drawGardener(ctx, x, y, scale, withCan) {
  const s = scale || 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // Boots and legs.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-14, -12, 11, 12);
  ctx.fillRect(3, -12, 11, 12);
  ctx.fillStyle = '#2f5a2e';
  ctx.fillRect(-13, -26, 10, 15);
  ctx.fillRect(3, -26, 10, 15);
  // Green shirt.
  ctx.fillStyle = '#3f7d2e';
  roundRect(ctx, -17, -48, 34, 24, 8); ctx.fill();
  // Arm to the can.
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12, -42); ctx.lineTo(26, -34); ctx.stroke();
  // Head.
  ctx.fillStyle = '#e8b88a';
  ctx.beginPath(); ctx.arc(0, -58, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22331f';
  ctx.beginPath(); ctx.arc(-4, -59, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4, -59, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22331f'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -54, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#e8c84a';
  ctx.beginPath(); ctx.ellipse(0, -66, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -67, 10, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#a8763e';
  ctx.fillRect(-10, -68, 20, 3);
  if (withCan) drawCan(ctx, 40, -28, 0.55);
  ctx.restore();
}

function drawTuft(ctx, x, y, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (const [dx, h] of [[-6, 10], [0, 14], [6, 10]]) {
    ctx.beginPath(); ctx.moveTo(x + dx * 0.5, y); ctx.lineTo(x + dx, y - h); ctx.stroke();
  }
}

function drawClover(ctx, x, y, color) {
  ctx.fillStyle = color;
  for (const [dx, dy] of [[-5, -2], [5, -2], [0, 4]]) {
    ctx.beginPath(); ctx.arc(x + dx, y + dy, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPond(ctx) {
  // Corner pond, truly irregular like the mockup: bulges, a notch, and
  // a narrow tail, with lily pads, a pink lotus, reeds and stones.
  ctx.save();
  ctx.fillStyle = '#3f7dc4';
  ctx.beginPath();
  ctx.moveTo(76, 106);
  ctx.bezierCurveTo(96, 96, 118, 110, 126, 132);
  ctx.bezierCurveTo(134, 152, 118, 162, 122, 182);
  ctx.bezierCurveTo(126, 204, 132, 224, 112, 242);
  ctx.bezierCurveTo(96, 258, 104, 272, 84, 276);
  ctx.bezierCurveTo(62, 280, 48, 264, 40, 244);
  ctx.bezierCurveTo(30, 220, 34, 200, 30, 180);
  ctx.bezierCurveTo(26, 158, 40, 146, 38, 128);
  ctx.bezierCurveTo(36, 112, 56, 112, 76, 106);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4aa3df';
  ctx.beginPath();
  ctx.moveTo(76, 118);
  ctx.bezierCurveTo(92, 110, 108, 120, 114, 136);
  ctx.bezierCurveTo(120, 152, 108, 162, 112, 180);
  ctx.bezierCurveTo(116, 200, 120, 218, 104, 232);
  ctx.bezierCurveTo(92, 244, 96, 258, 82, 262);
  ctx.bezierCurveTo(66, 264, 56, 252, 50, 236);
  ctx.bezierCurveTo(42, 216, 46, 198, 42, 180);
  ctx.bezierCurveTo(38, 160, 50, 150, 48, 134);
  ctx.bezierCurveTo(46, 122, 60, 122, 76, 118);
  ctx.closePath(); ctx.fill();
  // Ripples.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(78, 180, 24, 38, 0, 0.4, 2.0); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(78, 206, 16, 26, 0, 0.6, 2.2); ctx.stroke();
  // Lily pads.
  ctx.fillStyle = '#3f7d2e';
  ctx.beginPath(); ctx.ellipse(64, 214, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(94, 168, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Pink lotus flower.
  drawFlower(ctx, 78, 240, '#e87aa0', 0.9);
  drawFlower(ctx, 92, 196, '#f2b705', 0.7);
  // Reeds at the pond edge.
  ctx.strokeStyle = '#3f7d2e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(38, 128); ctx.lineTo(38, 104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(112, 126); ctx.lineTo(112, 100); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(120, 140); ctx.lineTo(124, 118); ctx.stroke();
  ctx.fillStyle = '#6b4a2f';
  roundRect(ctx, 34, 92, 8, 16, 4); ctx.fill();
  roundRect(ctx, 108, 88, 8, 16, 4); ctx.fill();
  roundRect(ctx, 120, 106, 8, 14, 4); ctx.fill();
  // Stones around the pond.
  ctx.fillStyle = '#b8b0a0';
  ctx.beginPath(); ctx.ellipse(30, 268, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(122, 262, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(132, 142, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a8070';
  ctx.beginPath(); ctx.ellipse(32, 266, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Mockup tilt: beds are strong parallelograms, top edge shifted right far.
const BED_SLANT = 88;
function paraPath(ctx, x, y, w, h, slant) {
  ctx.beginPath();
  ctx.moveTo(x + slant, y);
  ctx.lineTo(x + w + slant, y);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
}
// Horizontal offset of the sheared bed at a given y.
function slantAt(r, y) {
  return BED_SLANT * (1 - (y - r.y) / r.h);
}

function drawBush(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x - r * 0.5, y + r * 0.2, r * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.5, y + r * 0.2, r * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - r * 0.35, r * 0.75, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(x - r * 0.4, y - r * 0.2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.45, y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - r * 0.5, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.55, r * 0.25, 0, Math.PI * 2); ctx.fill();
}

function drawBed(ctx, state, index) {
  const r = bedRect(index);
  const bed = state.beds[index];
  const crop = bed.crop ? cropById(bed.crop) : null;
  const stage = stageOf(bed);
  const mature = isMature(bed);
  ctx.save();
  if (mature) {
    ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 5;
    paraPath(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, BED_SLANT); ctx.stroke();
  }
  // Wooden frame, sheared like the mockup beds, with a darker bottom
  // shadow for depth.
  ctx.fillStyle = '#c08a4e';
  paraPath(ctx, r.x, r.y, r.w, r.h, BED_SLANT); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  paraPath(ctx, r.x + 4, r.y + r.h - 12, r.w - 8, 8, 0); ctx.fill();
  ctx.fillStyle = PALETTE.soil;
  paraPath(ctx, r.x + 10, r.y + 10, r.w - 20, r.h - 20, BED_SLANT * 0.9); ctx.fill();
  // Furrows, following the shear.
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i += 1) {
    const y = r.y + 14 + i * 40;
    const off = slantAt(r, y);
    ctx.beginPath(); ctx.moveTo(r.x + 20 + off, y); ctx.lineTo(r.x + r.w - 20 + off, y); ctx.stroke();
  }
  // Rich soil texture: dark speckles, light crumbs and tiny pebbles.
  for (let i = 0; i < 28; i += 1) {
    const py = r.y + 62 + ((i * 61 + index * 29) % (r.h - 84));
    const px = r.x + 22 + ((i * 97 + index * 53) % (r.w - 44)) + slantAt(r, py);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,235,200,0.35)' : 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(px, py, i % 3 === 0 ? 3 : 4, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 6; i += 1) {
    const py = r.y + 66 + ((i * 47 + index * 31) % (r.h - 96));
    const px = r.x + 40 + ((i * 173 + index * 71) % (r.w - 80)) + slantAt(r, py);
    ctx.fillStyle = '#d8c8a8';
    ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // Colourful corner flowers, Garden Life style: bright blooms at the
  // edge of every bed, drawn in code, never copied art.
  const flowerY = r.y + r.h - 56;
  const flowerOff = slantAt(r, flowerY);
  drawFlower(ctx, r.x + 24 + flowerOff, flowerY, FLOWER_COLORS[index % FLOWER_COLORS.length], 0.9);
  drawFlower(ctx, r.x + r.w - 24 + flowerOff, flowerY, FLOWER_COLORS[(index + 2) % FLOWER_COLORS.length], 0.9);
  // Wooden frame: plank lines and corner pegs on the bed edge.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  const topOff = slantAt(r, r.y + 7);
  const botOff = slantAt(r, r.y + r.h - 7);
  ctx.beginPath(); ctx.moveTo(r.x + 10 + topOff, r.y + 7); ctx.lineTo(r.x + r.w - 10 + topOff, r.y + 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r.x + 10 + botOff, r.y + r.h - 7); ctx.lineTo(r.x + r.w - 10 + botOff, r.y + r.h - 7); ctx.stroke();
  ctx.fillStyle = '#6b4220';
  for (const [px, py] of [[r.x + 8, r.y + 8], [r.x + r.w - 16, r.y + 8], [r.x + 8, r.y + r.h - 16], [r.x + r.w - 16, r.y + r.h - 16]]) {
    ctx.beginPath(); ctx.arc(px + 4 + slantAt(r, py + 4), py + 4, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Crop: dense neat rows like the mockup, 3 columns x 2 rows of one crop,
  // each plant a full bush, with small decorative sprouts between them so
  // almost no bare soil shows.
  if (crop) {
    const cx = r.x + r.w / 2 - 40;
    const scale = stage === 3 ? 1.35 : stage === 2 ? 1.15 : stage === 1 ? 0.95 : 0.9;
    const rows = [
      { cy: r.y + 112, s: 0.8, dx: 0 },
      { cy: r.y + 156, s: 1.0, dx: 75 },
    ];
    for (const row of rows) {
      const off = slantAt(r, row.cy);
      for (const dx of [-150, 0, 150]) {
        drawPlant(ctx, crop, stage, cx + dx + row.dx + off, row.cy, scale * row.s, bed.dead || bed.wilt >= 2, bed.rot > 0);
      }
      // Decorative sprouts filling every gap between the main plants,
      // from the first sprout stage on so young beds look full too.
      if (stage >= 1) {
        const sproutY = row.cy + 12;
        const sproutOff = slantAt(r, sproutY);
        const sproutXs = row.dx === 0 ? [cx - 75, cx + 75, cx + 225] : [cx - 150, cx, cx + 150];
        for (const sx of sproutXs) {
          drawPlant(ctx, crop, 1, sx + sproutOff, sproutY, 0.55, false, false);
        }
      }
    }
    if (mature) {
      ctx.fillStyle = '#f2c94c';
      const off = slantAt(r, r.y + 112);
      for (let i = 0; i < 4; i += 1) {
        const a = state.animTime * 2 + i * 1.7;
        const px = cx + off + Math.cos(a) * 52;
        const py = r.y + 112 - 40 + Math.sin(a) * 28;
        ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (bed.pest) {
      ctx.fillStyle = '#e23b2e';
      const off = slantAt(r, r.y + 52);
      roundRect(ctx, r.x + r.w - 150 + off, r.y + 52, 132, 28, 8); ctx.fill();
      text(ctx, 'HAMA!', r.x + r.w - 84 + off, r.y + 67, 16, '#fff', '800', 'center');
    }
  } else {
    text(ctx, bed.dead ? 'LAYU, KLIK UNTUK BERSIHKAN' : 'KOSONG, KLIK UNTUK MENANAM', r.x + r.w / 2 + slantAt(r, r.y + 108), r.y + 108, 20, '#d8c8a8', '700', 'center');
  }
  // Bed header, following the shear. Opaque enough that tall plants
  // (sunflowers) do not show through it.
  const headOff = slantAt(r, r.y + 31);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, r.x + 12 + headOff, r.y + 12, 330, 36, 8); ctx.fill();
  text(ctx, 'BEDENGAN ' + (index + 1), r.x + 26 + headOff, r.y + 31, 19, '#fff', '800');
  if (crop) text(ctx, crop.name.toUpperCase(), r.x + 190 + headOff, r.y + 31, 17, crop.fruit, '800');
  // Status line on the right.
  let status = 'KOSONG';
  if (bed.dead) status = 'LAYU';
  else if (bed.rot > 0) status = 'BUSUK';
  else if (crop) status = mature ? 'SIAP PANEN' : daysLeft(bed) + ' HARI LAGI';
  text(ctx, status, r.x + r.w - 18 + headOff, r.y + 31, 18, mature ? '#f2c94c' : '#fdf6e3', '800', 'right');
  // Water and soil bars, thin and quiet so the plants stay the star.
  const barY = r.y + r.h - 30;
  const barOff = slantAt(r, barY + 5);
  text(ctx, 'AIR', r.x + 18 + barOff, barY + 5, 13, '#bfe3f2', '800');
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, r.x + 52 + barOff, barY, 120, 10, 5); ctx.fill();
  ctx.fillStyle = '#4aa3df'; roundRect(ctx, r.x + 52 + barOff, barY, 120 * bed.moisture, 10, 5); ctx.fill();
  text(ctx, 'TANAH', r.x + 192 + barOff, barY + 5, 13, '#d8e6c8', '800');
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, r.x + 248 + barOff, barY, 100, 10, 5); ctx.fill();
  ctx.fillStyle = '#7fae5a'; roundRect(ctx, r.x + 248 + barOff, barY, 100 * bed.fertility, 10, 5); ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || FIELD.width;
    const h = canvas.clientHeight || FIELD.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  function draw(state, screen) {
    resize();
    const season = seasonOf(state);
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, season.skyTop);
    grad.addColorStop(1, season.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Lush grass field behind the beds, Garden Life style: bright green
    // framing in the gaps, with colourful flowers in the paths.
    ctx.fillStyle = season.ground;
    ctx.fillRect(0, 54, FIELD.width, 666);
    // Wooden deck framing the garden, wide like the mockup.
    ctx.fillStyle = '#a8763e';
    ctx.fillRect(0, 54, FIELD.width, 20);
    ctx.fillRect(0, 54, 28, 496);
    ctx.fillRect(0, 530, FIELD.width, 20);
    ctx.fillRect(1252, 54, 28, 496);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
    for (let x = 40; x < 1280; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 54); ctx.lineTo(x, 74); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, 530); ctx.lineTo(x, 550); ctx.stroke();
    }
    for (let y = 110; y < 550; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(28, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(1252, y); ctx.lineTo(1280, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let i = 0; i < 40; i += 1) {
      const px = (i * 173) % 1280;
      const py = 76 + ((i * 89) % 440);
      ctx.beginPath(); ctx.ellipse(px, py, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 4; i += 1) {
      const fy = 140 + i * 110;
      const rowTop = fy < 290 ? 74 : 302;
      const fx = 628 + 88 * (1 - (fy - rowTop) / 210);
      drawFlower(ctx, fx, fy, FLOWER_COLORS[i % FLOWER_COLORS.length], 1.0);
      drawFlower(ctx, 1240, fy, FLOWER_COLORS[(i + 3) % FLOWER_COLORS.length], 0.8);
    }
    drawFlower(ctx, 36, 330, '#e87aa0', 0.8);
    drawFlower(ctx, 36, 440, '#f2b705', 0.8);
    drawPond(ctx);
    // Round bushes in the grass below the pond, mockup style.
    drawBush(ctx, 70, 350, 34, '#3f9a2e');
    drawBush(ctx, 100, 440, 26, '#4e9a3d');
    // Stone path down the middle gap, following the sheared channel.
    for (let i = 0; i < 12; i += 1) {
      const py = 82 + i * 36;
      const rowTop = py < 290 ? 74 : 302;
      const off = 88 * (1 - (py - rowTop) / 210);
      const px = 628 + off - 17;
      ctx.fillStyle = i % 2 ? '#d8c8a8' : '#c8b898';
      roundRect(ctx, px, py, 34, 22, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1.5;
      roundRect(ctx, px, py, 34, 22, 8); ctx.stroke();
    }
    for (let i = 0; i < 14; i += 1) {
      const px = 150 + i * 82;
      ctx.fillStyle = i % 2 ? '#d8c8a8' : '#c8b898';
      roundRect(ctx, px, 284, 56, 14, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 1.5;
      roundRect(ctx, px, 284, 56, 14, 7); ctx.stroke();
    }
    // Grass tufts and clover along the paths, kept inside the gaps so
    // they never cover the beds.
    for (let i = 0; i < 8; i += 1) {
      const ty = 100 + ((i * 97) % 380);
      const rowTop = ty < 290 ? 74 : 302;
      const off = 88 * (1 - (ty - rowTop) / 210);
      drawTuft(ctx, 628 + off - 17 + ((i * 11) % 14), ty, season.leaf);
    }
    for (let i = 0; i < 12; i += 1) {
      drawClover(ctx, 219 + i * 82, 291, '#3f9a2e');
    }
    // Top bar, thin and floating like the mockup HUD: big gold coin,
    // calendar plus DAY, and 4 coloured season pills with icons.
    ctx.fillStyle = '#2c4a7c';
    roundRect(ctx, 12, 6, 1256, 48, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2;
    roundRect(ctx, 12, 6, 1256, 48, 12); ctx.stroke();
    // Coins.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(256, 30, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(256, 30, 12, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'K', 256, 31, 16, '#5a3a00', '800', 'center');
    text(ctx, String(state.coins), 278, 30, 28, '#fff', '800');
    // Calendar icon and DAY.
    ctx.fillStyle = '#fff';
    roundRect(ctx, 387, 16, 26, 28, 4); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    roundRect(ctx, 387, 16, 26, 9, 4); ctx.fill();
    ctx.fillStyle = '#22331f';
    ctx.fillRect(392, 12, 3, 7);
    ctx.fillRect(405, 12, 3, 7);
    text(ctx, String(Math.min(state.day, 28)), 400, 34, 13, '#22331f', '800', 'center');
    text(ctx, 'DAY ' + Math.min(state.day, 28), 422, 30, 24, '#fff', '800');
    // Season pills with icons, like the mockup.
    let sx = 560;
    for (let i = 0; i < SEASONS.length; i += 1) {
      const s = SEASONS[i];
      const active = season.id === s.id;
      ctx.fillStyle = active ? s.pill : 'rgba(255,255,255,0.16)';
      roundRect(ctx, sx, 10, 110, 36, 10); ctx.fill();
      if (active) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        roundRect(ctx, sx, 10, 110, 36, 10); ctx.stroke();
      }
      const iconX = sx + 22;
      const iconY = 28;
      if (s.id === 'semi') {
        drawFlower(ctx, iconX, iconY, '#e87aa0', 0.6);
      } else if (s.id === 'panas') {
        ctx.fillStyle = active ? '#c98a00' : '#fff';
        ctx.beginPath(); ctx.arc(iconX, iconY, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = active ? '#c98a00' : '#fff'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k += 1) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          ctx.beginPath(); ctx.moveTo(iconX + Math.cos(a) * 9, iconY + Math.sin(a) * 9); ctx.lineTo(iconX + Math.cos(a) * 12, iconY + Math.sin(a) * 12); ctx.stroke();
        }
      } else if (s.id === 'gugur') {
        drawLeaf(ctx, iconX, iconY + 4, 0.6, 14, 6, active ? '#b4552d' : '#fff');
      } else {
        ctx.strokeStyle = active ? '#22331f' : '#fff'; ctx.lineWidth = 2;
        for (let k = 0; k < 3; k += 1) {
          const a = (k / 3) * Math.PI;
          ctx.beginPath(); ctx.moveTo(iconX - Math.cos(a) * 8, iconY - Math.sin(a) * 8); ctx.lineTo(iconX + Math.cos(a) * 8, iconY + Math.sin(a) * 8); ctx.stroke();
        }
      }
      text(ctx, s.name, sx + 66, 28, 13, active ? '#22331f' : '#fff', '800', 'center');
      sx += 122;
    }
    // Beds.
    for (let i = 0; i < 4; i += 1) drawBed(ctx, state, i);
    // Rain / heat overlay.
    if (state.weather === 'hujan') {
      ctx.strokeStyle = 'rgba(120,170,220,0.7)'; ctx.lineWidth = 3;
      for (let i = 0; i < 24; i += 1) {
        const x = (i * 53 + 20) % 1280;
        const y = 90 + ((i * 37 + Math.floor(state.animTime * 120)) % 400);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 22); ctx.stroke();
      }
    }
    if (state.weather === 'panas') {
      // Heatwave is shown by the gold sky and the PANAS label in the
      // message strip, so no lines are drawn over the beds.
    }
    // Message strip with the weather and the End Day button.
    ctx.fillStyle = 'rgba(60,35,15,0.92)';
    roundRect(ctx, 24, 516, 1232, 28, 8); ctx.fill();
    text(ctx, state.message, 40, 531, 17, '#fdf6e3', '600');
    const weatherLabel = state.weather === 'hujan' ? 'HUJAN' : state.weather === 'panas' ? 'PANAS' : state.weather === 'badai' ? 'BADAI' : 'CERAH';
    text(ctx, weatherLabel, 1040, 531, 15, PALETTE.gold, '800', 'right');
    ctx.fillStyle = '#e23b2e';
    roundRect(ctx, 1060, 518, 190, 24, 6); ctx.fill();
    text(ctx, 'AKHIRI HARI', 1155, 531, 15, '#fff', '800', 'center');
    // Bottom panel, warm wood like the mockup hotbar, floating inset bar.
    ctx.fillStyle = '#8a5a2e';
    roundRect(ctx, 12, 548, 1256, 162, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 606); ctx.lineTo(1268, 606); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, 664); ctx.lineTo(1268, 664); ctx.stroke();
    text(ctx, 'BENIH (klik, lalu klik bedengan)', 24, 566, 15, '#f2d8a8', '700');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const x = 24 + i * 110;
      const y = 578;
      const selected = state.selectedCrop === i;
      ctx.fillStyle = selected ? '#fff7d6' : PALETTE.cream;
      roundRect(ctx, x, y, 102, 122, 10); ctx.fill();
      if (selected) { ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 4; roundRect(ctx, x, y, 102, 122, 10); ctx.stroke(); }
      drawPlant(ctx, crop, 3, x + 51, y + 38, 0.7, false, false);
      text(ctx, crop.short, x + 51, y + 72, 15, PALETTE.ink, '800', 'center');
      text(ctx, crop.cost + ' koin, ' + crop.growDays + ' hari', x + 51, y + 90, 12, '#5a6a55', '600', 'center');
      const best = SEASONS.find((s) => s.id === crop.best);
      text(ctx, 'jual ' + state.market[crop.id] + ' - ' + best.name, x + 51, y + 106, 12, '#7a4a12', '700', 'center');
    }
    // Tools: watering can and harvest.
    const toolX = 700;
    text(ctx, 'ALAT', toolX, 566, 16, '#f2d8a8', '700');
    const tools = [
      { id: 'seed', label: 'TANAM' },
      { id: 'can', label: 'SIRAM' },
      { id: 'harvest', label: 'PANEN' },
    ];
    for (let i = 0; i < tools.length; i += 1) {
      const t = tools[i];
      const x = toolX + i * 62;
      const active = state.tool === t.id;
      ctx.fillStyle = active ? PALETTE.gold : 'rgba(255,255,255,0.16)';
      roundRect(ctx, x, 578, 56, 44, 8); ctx.fill();
      text(ctx, t.label, x + 28, 600, 13, active ? '#22331f' : '#fff', '800', 'center');
    }
    // Water tank.
    text(ctx, 'AIR: ' + state.waterTank + ' / 8', toolX, 640, 17, '#bfe3f2', '800');
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i < state.waterTank ? '#4aa3df' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(toolX + 12 + i * 20, 662, 8, 0, Math.PI * 2); ctx.fill();
    }
    drawCan(ctx, toolX + 120, 688, 0.6);
    // Harvest basket, with the goal inside it.
    const bx = 900;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, bx, 562, 356, 138, 12); ctx.fill();
    text(ctx, 'KERANJANG PANEN: ' + harvestCount(state) + ' BUAH', bx + 16, 586, 18, '#fff', '800');
    let hx = bx + 16;
    for (const crop of CROPS) {
      const n = state.harvest[crop.id];
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(hx + 10, 612, 10, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'x' + n, hx + 26, 612, 16, '#fff', '700');
      hx += 56;
    }
    text(ctx, 'Nilai jual: ' + harvestValue(state) + ' koin', bx + 16, 646, 17, PALETTE.gold, '800');
    text(ctx, 'TARGET: 200 KOIN', bx + 16, 688, 14, PALETTE.gold, '800');
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, bx + 220, 660, 120, 36, 10); ctx.fill();
    text(ctx, 'JUAL SEMUA', bx + 280, 678, 15, '#22331f', '800', 'center');
    // The gardener, big and clear on the grass: he follows the cursor
    // with the can when the can tool is active, and waits at the
    // crossroads otherwise.
    if (screen !== SCREEN_OVER) {
      if (state.tool === 'can' && state.mouse.inside && state.mouse.y < 500) {
        drawGardener(ctx, state.mouse.x, state.mouse.y + 10, 1.5, true);
      } else {
        drawGardener(ctx, 700, 293, 1.3, state.tool === 'can');
      }
    }
    // Particles.
    ctx.fillStyle = '#4aa3df';
    for (const p of state.particles) {
      const r = bedRect(p.bed);
      ctx.beginPath(); ctx.arc(r.x + r.w / 2 + p.x, r.y + 60 + p.y, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Popups.
    for (const pop of state.popups) {
      const r = bedRect(pop.bed);
      text(ctx, pop.text, r.x + r.w / 2, r.y + 60, 20, PALETTE.gold, '800', 'center');
    }
    if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(20,30,18,0.72)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.fillStyle = PALETTE.cream;
      roundRect(ctx, 340, 150, 600, 420, 18); ctx.fill();
      text(ctx, 'PANEN RAYA SELESAI', 640, 210, 36, PALETTE.ink, '800', 'center');
      text(ctx, state.grade, 640, 262, 30, '#b4552d', '800', 'center');
      text(ctx, 'Koin akhir: ' + state.coins, 640, 318, 26, PALETTE.ink, '700', 'center');
      text(ctx, 'Total panen: ' + state.harvestedTotal + ' buah', 640, 356, 26, PALETTE.ink, '700', 'center');
      text(ctx, 'Total terjual: ' + state.soldTotal + ' koin', 640, 394, 26, PALETTE.ink, '700', 'center');
      text(ctx, '28 hari, 4 musim, 6 tanaman.', 640, 432, 20, '#5a6a55', '600', 'center');
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, 520, 470, 240, 56, 12); ctx.fill();
      text(ctx, 'MAIN LAGI (R)', 640, 499, 20, '#22331f', '800', 'center');
    }
  }
  return { draw, resize };
}
