// Boot and the one loop for Sunpatch Garden: input is read every frame,
// the world advances in fixed 1/60 s steps, clicks are hit-tested against
// the beds and the panel zones the renderer publishes, and small WebAudio
// blips mark planting, watering, harvesting and delivered orders — no
// audio files, everything is synthesised, so the game plays fully offline.
//
// ?seed=N fixes the weather and orders. ?shot=start|play|harvest|end
// (with &seed=N) stages that scene, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, FIELD, STEP, plotRect } from './config.js';
import { createRandom } from './random.js';
import {
  createWorld, EVENT_DAY, EVENT_HARVEST, EVENT_ORDER, EVENT_OVER,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_HELP, ACTION_NEXT_DAY, ACTION_PAUSE,
  ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4,
  ACTION_SEED_5, ACTION_SEED_6, ACTION_SEED_7, ACTION_SEED_8,
  ACTION_TOOL_HARVEST, ACTION_TOOL_SEED,
  ACTION_TOOL_TEND, ACTION_TOOL_WATER, ACTION_INTERACT, createInput,
} from './input.js';
import {
  createRenderer, panelZones, SCREEN_HELP, SCREEN_OVER, SCREEN_PAUSED,
  SCREEN_PLAY, SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private window: best lasts the visit */ }
}

// --- tiny synth: a two-note chirp per kind of garden event -----------------
let audio = null;
function blip(kind) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const notes = {
      plant: [520, 660], water: [340, 300], harvest: [660, 880],
      order: [523, 659, 784], denied: [180, 150], day: [440, 554],
      buy: [740, 920], over: [392, 523, 659],
    }[kind] ?? [500];
    notes.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = freq;
      osc.type = kind === 'water' ? 'sine' : 'triangle';
      gain.gain.setValueAtTime(0.08, audio.currentTime + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.09 + 0.16);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + i * 0.09);
      osc.stop(audio.currentTime + i * 0.09 + 0.18);
    });
  } catch { /* sound is a garnish, never a requirement */ }
}

function soundFor(event) {
  if (event === 'plant') blip('plant');
  else if (event === 'water') blip('water');
  else if (event === 'harvest') blip('harvest');
  else if (event === 'order') blip('order');
  else if (event === 'buy') blip('buy');
  else if (event === 'denied') blip('denied');
  else if (event === 'tend') blip('plant');
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }
  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Gardening. Plant seeds, water them, harvest when ripe.');
  }
  function finishIfOver() {
    if (!world.state.over) return false;
    screen = SCREEN_OVER;
    const score = world.score();
    if (score > best) { best = score; saveBest(best); }
    blip('over');
    announce(`Season over. Score ${score}.`);
    return true;
  }

  function applyEvent(event) {
    soundFor(event);
    if (event === EVENT_ORDER) blip('order');
    if (event === EVENT_HARVEST) world.deliverOrders();
  }

  function handleClick(click) {
    const x = click.x * FIELD.width;
    const y = click.y * FIELD.height;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
    if (screen === SCREEN_HELP || screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; return; }
    // Beds first.
    for (let i = 0; i < world.state.plots.length; i += 1) {
      const r = plotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        world.state.gardener.x = r.x + r.w / 2;
        world.state.gardener.y = r.y + r.h + 26;
        applyEvent(world.useTool(i));
        finishIfOver();
        return;
      }
    }
    for (const zone of panelZones()) {
      if (x < zone.x || x > zone.x + zone.w || y < zone.y || y > zone.y + zone.h) continue;
      const s = world.state;
      if (zone.kind === 'tool') s.tool = zone.id;
      else if (zone.kind === 'seedRow') { s.seedId = zone.id; s.tool = 'seed'; }
      else if (zone.kind === 'buy') applyEvent(world.buySeed(zone.id));
      else if (zone.kind === 'goldcan') applyEvent(world.buyGoldenCan());
      else if (zone.kind === 'sell') applyEvent(world.sellHarvest(zone.id));
      else if (zone.kind === 'deliver') { const e = world.deliverOrders(); if (e) blip('order'); }
      else if (zone.kind === 'sleep') { const e = world.nextDay(); blip('day'); if (!finishIfOver() && e) announce(s.message); }
      else if (zone.kind === 'help') screen = SCREEN_HELP;
      return;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const s = world.state;
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) { startGame(); return; }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
      else if (screen === SCREEN_PAUSED || screen === SCREEN_HELP) screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_HELP) { screen = SCREEN_HELP; return; }
    if (actions & ACTION_NEXT_DAY) { world.nextDay(); blip('day'); finishIfOver(); }
    const seedActions = [ACTION_SEED_1, ACTION_SEED_2, ACTION_SEED_3, ACTION_SEED_4, ACTION_SEED_5, ACTION_SEED_6, ACTION_SEED_7, ACTION_SEED_8];
    seedActions.forEach((flag, i) => {
      if (actions & flag) { s.seedId = CROPS[i].id; s.tool = 'seed'; }
    });
    if (actions & ACTION_TOOL_SEED) s.tool = 'seed';
    if (actions & ACTION_TOOL_WATER) s.tool = 'water';
    if (actions & ACTION_TOOL_HARVEST) s.tool = 'harvest';
    if (actions & ACTION_TOOL_TEND) s.tool = 'tend';
    if (actions & ACTION_INTERACT && !(actions & ACTION_CONFIRM && false)) {
      // Space on its own uses the tool; the confirm branch above already
      // consumed Space on the title and end screens.
      if (!(actions & ACTION_CONFIRM)) return;
      applyEvent(world.useTool(s.selected));
      finishIfOver();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const click = input.takeClick();
    if (click) handleClick(click);
    handleActions();
    if (screen === SCREEN_PLAY) {
      const dir = input.direction();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        // Keep the yellow selection on the bed nearest the gardener.
        let nearest = world.state.selected;
        let bestDist = Infinity;
        world.state.plots.forEach((_, i) => {
          const r = plotRect(i);
          const dx = r.x + r.w / 2 - world.state.gardener.x;
          const dy = r.y + r.h / 2 - world.state.gardener.y;
          const d = dx * dx + dy * dy;
          if (d < bestDist) { bestDist = d; nearest = i; }
        });
        world.state.selected = nearest;
        const event = world.step(STEP, dir.x, dir.y);
        if (event === EVENT_DAY) blip('day');
        if (finishIfOver()) break;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  });

  announce('Sunpatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
