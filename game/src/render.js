// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. Every
// plant is drawn from shapes at its growth stage, the gardener always
// carries the watering can, and the right panel is the game's paperwork:
// the season calendar, the seed shelf, the harvest baskets and the orders.
import {
  CROP_BY_ID, CROPS, FEATS, FIELD, FONT, GOAL_COINS, GOLD_CAN_COST,
  PALETTE, PANEL, SEASON_DAYS, SEASONS, TOOLS, plotRect, seasonOf,
} from './config.js';
import { stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_HELP = 'help';

/** Click zones the main loop hit-tests, in logical playfield coordinates. */
export function panelZones() {
  const zones = [];
  TOOLS.forEach((tool, i) => {
    zones.push({ kind: 'tool', id: tool.id, x: PANEL.x + 14 + i * 126, y: 208, w: 118, h: 46 });
  });
  CROPS.forEach((crop, i) => {
    const y = 268 + i * 24;
    zones.push({ kind: 'seedRow', id: crop.id, x: PANEL.x + 14, y, w: 372, h: 22 });
    zones.push({ kind: 'buy', id: crop.id, x: PANEL.x + 394, y, w: 52, h: 22 });
    zones.push({ kind: 'sell', id: crop.id, x: PANEL.x + 480, y, w: 34, h: 22 });
  });
  zones.push({ kind: 'goldcan', id: 'goldcan', x: PANEL.x + 14, y: 468, w: 500, h: 26 });
  zones.push({ kind: 'deliver', id: 'deliver', x: PANEL.x + 14, y: 556, w: 160, h: 32 });
  zones.push({ kind: 'sleep', id: 'sleep', x: PANEL.x + 186, y: 556, w: 160, h: 32 });
  zones.push({ kind: 'help', id: 'help', x: PANEL.x + 358, y: 556, w: 156, h: 32 });
  return zones;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let t = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  function text(value, x, y, size, color, align = 'left', bold = false) {
    ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawSky(state) {
    const grad = ctx.createLinearGradient(0, 0, 0, 200);
    grad.addColorStop(0, PALETTE.sky);
    grad.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, 210);
    // Sun with a slow wobble, and two drifting clouds.
    const sunX = 84 + Math.sin(t * 0.3) * 6;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(sunX, 52, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.beginPath(); ctx.arc(sunX, 52, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const [cx, cy, s] of [[300, 46, 1], [560, 30, 0.7]]) {
      const x = cx + Math.sin(t * 0.11 + cx) * 14;
      ctx.beginPath();
      ctx.arc(x, cy, 20 * s, 0, Math.PI * 2);
      ctx.arc(x + 24 * s, cy + 4 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(x - 24 * s, cy + 5 * s, 15 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.weather.id === 'rain') {
      ctx.strokeStyle = 'rgba(61,155,214,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 173 + t * 420) % 716;
        const y = (i * 97 + t * 560) % 200;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 16);
      }
      ctx.stroke();
    }
  }

  function drawLand(state) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 118, FIELD.width, FIELD.height - 118);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 26; i += 1) {
      ctx.fillRect((i * 263) % 700, 640 + (i * 37) % 60, 26, 5);
    }
    // A picket fence and the potting shed behind the beds.
    ctx.fillStyle = '#f3e3c2';
    for (let x = 12; x < 700; x += 44) ctx.fillRect(x, 104, 10, 34);
    ctx.fillRect(0, 116, 712, 7);
    ctx.fillStyle = '#b5763c';
    ctx.fillRect(596, 44, 104, 74);
    ctx.fillStyle = '#8a4f26';
    ctx.beginPath();
    ctx.moveTo(586, 46); ctx.lineTo(648, 12); ctx.lineTo(710, 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3a20';
    ctx.fillRect(632, 76, 30, 42);
    text('🌷', 612, 66, 22, PALETTE.ink, 'center');
    text('🪴', 684, 108, 20, PALETTE.ink, 'center');
    // The garden's furniture: an apple tree, a beehive, a scarecrow keeping
    // watch over the beds, a duck pond and a flower border along the path.
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(18, 128, 10, 30);
    ctx.fillStyle = '#3e8f4f';
    ctx.beginPath(); ctx.arc(23, 118, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2483d';
    for (const [ax, ay] of [[8, 108], [34, 98], [40, 126], [14, 132]]) {
      ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill();
    }
    text('🐝', 566, 132, 18, PALETTE.ink, 'center');
    ctx.fillStyle = '#f2c94c';
    roundRect(ctx, 548, 108, 34, 24, 6); ctx.fill();
    ctx.fillStyle = '#d8a812';
    ctx.fillRect(548, 116, 34, 4);
    const scx = 505; const scy = 122;
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(scx, scy - 34); ctx.lineTo(scx, scy + 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(scx - 24, scy - 14); ctx.lineTo(scx + 24, scy - 14); ctx.stroke();
    ctx.fillStyle = '#e8873a';
    roundRect(ctx, scx - 13, scy - 32, 26, 30, 6); ctx.fill();
    ctx.fillStyle = '#f2c29b';
    ctx.beginPath(); ctx.arc(scx, scy - 40, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath(); ctx.ellipse(scx, scy - 47, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fd4ea';
    ctx.beginPath(); ctx.ellipse(120, 700, 86, 16, 0, 0, Math.PI * 2); ctx.fill();
    text('🦆', 120, 706, 18, PALETTE.ink, 'center');
    for (let fx = 0; fx < 15; fx += 1) {
      text(['🌷', '🌼', '🌺'][fx % 3], 240 + fx * 30, 706, 15, PALETTE.ink, 'center');
    }
    // Seasonal dressing: blossom drift, autumn leaves or the first snow.
    const season = seasonOf(Math.min(state.day, SEASON_DAYS));
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(0, 118, 712, 10);
      for (let i = 0; i < 22; i += 1) {
        const x = (i * 149 + t * 22) % 700;
        const y = 120 + ((i * 83 + t * 36) % 560);
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    } else if (season.id === 'autumn') {
      for (let i = 0; i < 10; i += 1) {
        const x = (i * 197 + t * 16) % 700;
        const y = 130 + ((i * 67 + t * 26) % 520);
        text('🍂', x, y, 13, PALETTE.ink, 'center');
      }
    } else if (season.id === 'spring') {
      for (let i = 0; i < 8; i += 1) {
        const x = (i * 211 + t * 12) % 700;
        const y = 130 + ((i * 59 + t * 18) % 480);
        text('🌸', x, y, 12, PALETTE.ink, 'center');
      }
    }
  }

  function drawCrop(plot, rect, index) {
    const stage = stageOf(plot);
    if (stage < 0) return;
    const crop = CROP_BY_ID[plot.crop];
    const cx = rect.x + rect.w / 2;
    const base = rect.y + rect.h - 18;
    const sway = Math.sin(t * 1.6 + index * 1.7) * (stage >= 2 ? 2.2 : 0.8);
    ctx.strokeStyle = crop.leaf;
    ctx.fillStyle = crop.leaf;
    if (stage === 0) {
      ctx.fillStyle = '#e9dcc3';
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, base - 6, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.leaf;
      ctx.beginPath(); ctx.ellipse(cx, base - 14, 4, 7, -0.5, 0, Math.PI * 2); ctx.fill();
      return;
    }
    if (stage === 1) {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + sway, base - 16, cx + sway, base - 26); ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + sway + s * 9, base - 24, 10, 5, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    const h = stage === 2 ? 52 : (plot.crop === 'sunflower' || plot.crop === 'lavender' ? 84 : 62);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx + sway, base - h * 0.6, cx + sway * 1.4, base - h); ctx.stroke();
    for (const [dx, dy, r] of [[-15, -h * 0.45, 12], [14, -h * 0.6, 11], [-8, -h * 0.8, 10]]) {
      ctx.beginPath();
      ctx.ellipse(cx + sway + dx, base + dy, r, r * 0.45, dx * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 2) {
      ctx.fillStyle = crop.colour;
      ctx.globalAlpha = 0.75;
      for (const dx of [-10, 10]) { ctx.beginPath(); ctx.arc(cx + sway + dx, base - h * 0.55, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      return;
    }
    // Ripe: each crop shows its own harvest.
    ctx.fillStyle = crop.colour;
    if (plot.crop === 'carrot') {
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, base - 4, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (plot.crop === 'sunflower') {
      ctx.fillStyle = '#7a4a21';
      ctx.beginPath(); ctx.arc(cx + sway * 1.4, base - h, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.colour;
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + sway * 1.4 + Math.cos(a) * 16, base - h + Math.sin(a) * 16, 8, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (plot.crop === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(cx, base - 12, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(122,58,10,0.5)'; ctx.lineWidth = 2;
      for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(cx + dx, base - 28); ctx.lineTo(cx + dx, base + 4); ctx.stroke(); }
    } else if (plot.crop === 'corn') {
      for (const dx of [-12, 10]) {
        ctx.beginPath(); ctx.ellipse(cx + dx, base - 26, 9, 20, dx * 0.02, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3e8f4f'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx + dx - 8, base - 12); ctx.quadraticCurveTo(cx + dx, base - 30, cx + dx - 7, base - 44); ctx.stroke();
      }
    } else if (plot.crop === 'grapes') {
      for (const [dx, dy] of [[-10, -34], [8, -40], [-2, -22]]) {
        ctx.beginPath(); ctx.arc(cx + sway + dx, base + dy, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(rect.x + 10, base - 58); ctx.lineTo(rect.x + rect.w - 10, base - 58); ctx.stroke();
    } else if (plot.crop === 'lavender') {
      ctx.strokeStyle = crop.colour; ctx.lineWidth = 4;
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath(); ctx.moveTo(cx + dx, base - 20); ctx.lineTo(cx + sway + dx, base - h); ctx.stroke();
        ctx.fillStyle = crop.colour;
        ctx.beginPath(); ctx.arc(cx + sway + dx, base - h, 6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const [dx, dy] of [[-15, -h * 0.5], [12, -h * 0.72], [0, -h * 0.35]]) {
        ctx.beginPath(); ctx.arc(cx + sway + dx, base + dy, 9, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (plot.fertilized) text('✨', rect.x + rect.w - 20, rect.y + 24, 16, PALETTE.gold);
  }

  function drawBeds(state) {
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      ctx.fillStyle = '#a9743f';
      roundRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); ctx.fill();
      ctx.fillStyle = plot.moisture >= 45 ? PALETTE.soilWet : PALETTE.soil;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
      for (let line = 1; line < 4; line += 1) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + line * (r.h / 4)); ctx.lineTo(r.x + r.w - 8, r.y + line * (r.h / 4)); ctx.stroke();
      }
      if (i === state.selected) {
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
        roundRect(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 12); ctx.stroke();
      }
      drawCrop(plot, r, i);
      if (plot.weed) text('🌿', r.x + 20, r.y + 26, 20, PALETTE.ink, 'center');
      if (plot.pest) text('🐛', r.x + r.w - 20, r.y + r.h - 34, 19, PALETTE.ink, 'center');
      // Moisture meter under each bed.
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      roundRect(ctx, r.x + 8, r.y + r.h - 12, r.w - 16, 6, 3); ctx.fill();
      ctx.fillStyle = plot.moisture >= 25 ? PALETTE.water : PALETTE.bad;
      roundRect(ctx, r.x + 8, r.y + r.h - 12, (r.w - 16) * (plot.moisture / 100), 6, 3); ctx.fill();
      if (stageOf(plot) === 3) text('RIPE!', r.x + r.w / 2, r.y + 20, 15, '#ffd94d', 'center', true);
    }
  }

  function drawGardener(state) {
    const g = state.gardener;
    const bob = (g.walk % 1) < 0.5 ? 0 : 2;
    const x = g.x; const y = g.y - bob;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(x, g.y + 34, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Legs, body (overalls), head and a straw hat.
    ctx.fillStyle = '#3c6fb5';
    ctx.fillRect(x - 13, y + 12, 10, 22);
    ctx.fillRect(x + 3, y + 12, 10, 22);
    ctx.fillStyle = '#57a773';
    roundRect(ctx, x - 16, y - 18, 32, 34, 8); ctx.fill();
    ctx.fillStyle = '#f2c29b';
    ctx.beginPath(); ctx.arc(x, y - 28, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath(); ctx.ellipse(x, y - 36, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 10, y - 46, 20, 10);
    // The watering can, in hand, on the facing side.
    const canX = x + g.face * 26;
    const tilt = g.watering > 0 ? -0.5 * g.face : 0;
    ctx.save();
    ctx.translate(canX, y + 2);
    ctx.rotate(tilt);
    ctx.fillStyle = state.goldenCan ? '#f2b824' : '#3d9bd6';
    roundRect(ctx, -11, -8, 22, 17, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(g.face * 10, -4); ctx.lineTo(g.face * 20, 2); ctx.lineTo(g.face * 10, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b7cb0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -10, 8, Math.PI, 0); ctx.stroke();
    ctx.restore();
    if (g.watering > 0) {
      ctx.fillStyle = 'rgba(61,155,214,0.8)';
      for (let d = 0; d < 6; d += 1) {
        ctx.beginPath();
        ctx.arc(canX + g.face * (22 + d * 3), y + 12 + (d % 3) * 7 + Math.sin(t * 9 + d) * 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text('🧑‍🌾', x, y - 56, 1, PALETTE.ink, 'center'); // keeps the emoji font warm; invisible size
  }

  function drawHeader(state) {
    ctx.fillStyle = '#fff8e7';
    roundRect(ctx, 24, 14, 1200, 68, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, 24, 14, 1200, 68, 14); ctx.stroke();
    const season = seasonOf(Math.min(state.day, SEASON_DAYS));
    text(`Sunpatch Garden`, 44, 58, 30, PALETTE.ink, 'left', true);
    text(`📅 ${season.icon} ${season.name} · Day ${Math.min(state.day, SEASON_DAYS)} of ${SEASON_DAYS}`, 330, 58, 24, PALETTE.ink, 'left', true);
    // Calendar strip: one tick per day of the year, tinted by its season.
    const seasonTints = ['#f2a7c3', '#ffd94d', '#ef8f4d', '#a8cbe8'];
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      ctx.fillStyle = d < state.day - 1 ? seasonTints[Math.floor(d / 6)] : d === state.day - 1 ? PALETTE.accent : '#e3d9c2';
      ctx.fillRect(640 + d * 13, 30, 9, 16);
    }
    text('🌸☀️🍂❄️', 838, 68, 13, PALETTE.muted);
    text(`${state.weather.icon} ${state.weather.name}`, 640, 68, 18, PALETTE.muted);
    text(`🪙 ${state.coins}`, 1004, 58, 26, PALETTE.gold, 'left', true);
    text(`⚡ ${Math.round(state.energy)}`, 1108, 58, 22, PALETTE.ink, 'left', true);
    text(`Goal ${GOAL_COINS}🪙`, 1108, 34, 14, PALETTE.muted, 'left');
    // Day progress sliver along the header's bottom edge.
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(24, 78, 1200 * Math.min(1, state.dayTime / 20), 4);
  }

  function drawPanel(state) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16); ctx.stroke();
    const px = PANEL.x + 16;
    text('🧰 Tools — click a bed to use', px, 132, 19, PALETTE.ink, 'left', true);
    text(`Tool keys: Q plant · W water · H harvest · T tend`, px, 154, 14, PALETTE.muted);
    text(`Selected seed: ${CROP_BY_ID[state.seedId].icon} ${CROP_BY_ID[state.seedId].name} (keys 1–8 pick a seed row)`, px, 176, 15, PALETTE.ink);
    for (const zone of panelZones().filter((z) => z.kind === 'tool')) {
      const active = state.tool === zone.id;
      ctx.fillStyle = active ? '#ffd94d' : '#f1e6cb';
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 10); ctx.fill();
      if (active) { ctx.strokeStyle = PALETTE.accent; ctx.lineWidth = 3; roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 10); ctx.stroke(); }
      const tool = TOOLS.find((tl) => tl.id === zone.id);
      text(`${tool.icon} ${tool.name}`, zone.x + zone.w / 2, zone.y + 30, 18, PALETTE.ink, 'center', active);
    }
    text('🌰 Seed shelf (click row to choose · Buy +2)      🧺 Harvest (Sell)', px, 262, 15, PALETTE.ink, 'left', true);
    CROPS.forEach((crop, i) => {
      const y = 268 + i * 24;
      if (state.seedId === crop.id) {
        ctx.fillStyle = 'rgba(255,217,77,0.45)';
        roundRect(ctx, PANEL.x + 12, y - 1, 500, 24, 7); ctx.fill();
      }
      text(`${crop.icon} ${crop.name}`, PANEL.x + 18, y + 17, 15, PALETTE.ink);
      text(`seeds ×${state.seeds[crop.id]}`, PANEL.x + 196, y + 17, 14, PALETTE.muted);
      text(`grows ${Math.round(crop.grow / 10)}d`, PANEL.x + 292, y + 17, 13, PALETTE.muted);
      ctx.fillStyle = '#e8f3e2'; roundRect(ctx, PANEL.x + 394, y, 52, 22, 7); ctx.fill();
      text(`-${crop.seedCost}🪙`, PANEL.x + 420, y + 16, 13, PALETTE.ink, 'center');
      text(`×${state.harvest[crop.id]}`, PANEL.x + 466, y + 17, 14, PALETTE.ink, 'center');
      ctx.fillStyle = '#fdf0d5'; roundRect(ctx, PANEL.x + 480, y, 34, 22, 7); ctx.fill();
      text(`+${crop.sell}`, PANEL.x + 497, y + 16, 12, PALETTE.gold, 'center', true);
    });
    // The Golden Can upgrade strip.
    ctx.fillStyle = state.goldenCan ? '#ffe98a' : '#f7ecd2';
    roundRect(ctx, PANEL.x + 14, 468, 500, 26, 8); ctx.fill();
    text(state.goldenCan
      ? '🏆 Golden Can equipped — every watering fills the bed!'
      : `✨ Golden Can upgrade — ${GOLD_CAN_COST}🪙: watering fills a bed completely (click to buy)`,
    px, 486, 14, PALETTE.ink, 'left', !state.goldenCan);
    text('📋 Market orders — harvest the basket, then Deliver', px, 512, 15, PALETTE.ink, 'left', true);
    // Up to two open orders (plus a just-delivered one) above the buttons.
    const shown = [...state.orders.filter((o) => o.done).slice(-1), ...state.orders.filter((o) => !o.done)].slice(0, 2);
    shown.forEach((order, i) => {
      const crop = CROP_BY_ID[order.crop];
      const have = Math.min(state.harvest[order.crop], order.count);
      const line = order.done
        ? `✅ ${crop.icon} ×${order.count} delivered (+${order.reward}🪙)`
        : `${crop.icon} ${crop.name} ×${order.count}  (have ${have})  → +${order.reward}🪙  by Day ${order.due}`;
      text(line, px, 530 + i * 18, 14, order.done ? PALETTE.good : PALETTE.ink);
    });
    for (const zone of panelZones().filter((z) => ['deliver', 'sleep', 'help'].includes(z.kind))) {
      ctx.fillStyle = zone.kind === 'sleep' ? '#bcd8f5' : zone.kind === 'deliver' ? '#cdeecf' : '#f1e6cb';
      roundRect(ctx, zone.x, zone.y, zone.w, zone.h, 10); ctx.fill();
      const label = zone.kind === 'sleep' ? '🌙 Sleep (next day)' : zone.kind === 'deliver' ? '🚚 Deliver orders' : '❓ How to play';
      text(label, zone.x + zone.w / 2, zone.y + 22, 16, PALETTE.ink, 'center', true);
    }
    text(`Harvested ${state.harvestedTotal} · Orders ${state.ordersDone} · Earned ${state.earnedTotal}🪙 · Feats ${state.feats.length}/${FEATS.length} ${state.feats.map((id) => FEATS.find((f) => f.id === id)?.icon ?? '').join('')}`, px, 612, 14, PALETTE.muted);
    text('Move: arrows / WASD · Space: use tool on the yellow bed · N: sleep', px, 636, 13, PALETTE.muted);
    text('Dry, weedy or pest-eaten crops barely grow — tend them!', px, 658, 13, PALETTE.muted);
  }

  function drawMessage(state) {
    if (state.messageTime <= 0) return;
    ctx.fillStyle = 'rgba(51,48,42,0.88)';
    roundRect(ctx, 36, 664, 660, 42, 10); ctx.fill();
    text(state.message, 52, 692, 17, '#fff8e7');
  }

  function drawButterflies() {
    ctx.fillStyle = '#e879c6';
    for (const [bx, by] of [[180, 210], [520, 160]]) {
      const x = bx + Math.sin(t * 0.9 + bx) * 26;
      const y = by + Math.cos(t * 1.3 + bx) * 12;
      const flap = Math.abs(Math.sin(t * 8 + bx)) * 5;
      ctx.beginPath(); ctx.ellipse(x - 5, y, 6, 3 + flap * 0.4, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 5, y, 6, 3 + flap * 0.4, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function panel(title, lines, prompt, w = 640) {
    const h = 150 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 20;
    ctx.fillStyle = 'rgba(30,28,22,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 18); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 18); ctx.stroke();
    text(title, FIELD.width / 2, y + 64, 40, PALETTE.ink, 'center', true);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 108 + i * 30, 20, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 26, 21, PALETTE.accent, 'center', true);
  }

  /** Paint one frame. */
  function draw(state, screen, best) {
    t += 1 / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#79b657';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawLand(state);
    drawBeds(state);
    drawButterflies();
    drawGardener(state);
    drawHeader(state);
    drawPanel(state);
    drawMessage(state);
    if (screen === SCREEN_TITLE) {
      panel('🌻 Sunpatch Garden 🌷', [
        'One garden, four seasons: a cosy year of growing.',
        '8 crops, 15 beds, weather, pests and market orders.',
        'Unlock 8 garden feats, buy the Golden Can, reach 300 coins!',
        `Best score so far: ${best}`,
      ], 'Press Space or click anywhere to start');
    } else if (screen === SCREEN_PAUSED) {
      panel('Paused', ['The garden waits, the weeds (mostly) wait too.'], 'Press P to keep gardening');
    } else if (screen === SCREEN_HELP) {
      panel('How to play', [
        '1. Pick a seed row (keys 1–8), tool Plant (Q), click a bed.',
        '2. Water (W) — crops grow only in moist, tended soil.',
        '3. Tend (T) clears pests and weeds, or fertilises a crop.',
        '4. Harvest (H) ripe crops, Sell them or Deliver orders.',
        '5. Sleep (N) ends the day: overnight growth, new weather.',
        '6. Seasons turn every 6 days — winter grows slowly!',
      ], 'Press P or click to return', 720);
    } else if (screen === SCREEN_OVER) {
      const featLine = state.feats.length > 0
        ? `Garden feats ${state.feats.length}/${FEATS.length}: ${state.feats.map((id) => FEATS.find((f) => f.id === id)?.icon ?? '').join(' ')}`
        : 'No feats this year — the garden believes in you anyway.';
      panel(state.won ? '🏆 A Blooming Year!' : '🌻 The Year Ends', [
        `Coins in hand: ${state.coins}   ·   Goal: ${GOAL_COINS}`,
        `Harvested ${state.harvestedTotal} crops · Orders delivered ${state.ordersDone}`,
        `Total earned ${state.earnedTotal} coins · Best score ${best}`,
        featLine,
        state.won ? 'The village feast is saved — Sunpatch shines!' : 'So close! Earlier orders and a Golden Can next year.',
      ], 'Press Space or click to garden again');
    }
  }

  return { draw, view };
}
