// Sunpatch Garden — every tuning number, crop and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** The garden beds: 5 columns by 3 rows of soil plots on the left of the panel. */
export const GRID = { cols: 5, rows: 3, x: 36, y: 148, w: 118, h: 148, gapX: 14, gapY: 16 };
export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.w + GRID.gapX),
    y: GRID.y + row * (GRID.h + GRID.gapY),
    w: GRID.w,
    h: GRID.h,
  };
}
export const PLOT_COUNT = GRID.cols * GRID.rows;

/** The right-hand panel: calendar on top, then tools, seeds, harvest and orders. */
export const PANEL = { x: 716, y: 96, w: 528, h: 588 };

export const SEASON_DAYS = 24;
export const DAY_SECONDS = 20;
export const START_COINS = 45;
export const START_ENERGY = 100;
export const GOAL_COINS = 300;

/**
 * The six crops. grow is in "growth points": a watered, weed-free plot gains
 * about 1 point a second, so a carrot is ready in roughly half a minute of
 * tended play or after a good night's sleep in the day summary.
 * stages are drawn 0..3 (seed, sprout, growing, ripe).
 */
export const CROPS = [
  { id: 'carrot', name: 'Carrot', icon: '🥕', seedCost: 3, sell: 9, grow: 26, thirst: 0.55, colour: '#f28c28', leaf: '#3e9b4f' },
  { id: 'tomato', name: 'Tomato', icon: '🍅', seedCost: 5, sell: 15, grow: 40, thirst: 0.8, colour: '#e2483d', leaf: '#357a3d' },
  { id: 'berry', name: 'Strawberry', icon: '🍓', seedCost: 6, sell: 17, grow: 46, thirst: 0.9, colour: '#e83e6b', leaf: '#2f8f4e' },
  { id: 'sunflower', name: 'Sunflower', icon: '🌻', seedCost: 4, sell: 13, grow: 36, thirst: 0.45, colour: '#f6c945', leaf: '#4a9e57' },
  { id: 'pumpkin', name: 'Pumpkin', icon: '🎃', seedCost: 8, sell: 26, grow: 62, thirst: 0.7, colour: '#ef7d1a', leaf: '#3c8a46' },
  { id: 'lavender', name: 'Lavender', icon: '💜', seedCost: 7, sell: 22, grow: 54, thirst: 0.35, colour: '#9b7ed9', leaf: '#6a9a6f' },
  { id: 'corn', name: 'Corn', icon: '🌽', seedCost: 6, sell: 19, grow: 50, thirst: 0.65, colour: '#f7d038', leaf: '#4f9e4d' },
  { id: 'grapes', name: 'Grapes', icon: '🍇', seedCost: 9, sell: 28, grow: 66, thirst: 0.75, colour: '#7d4fc9', leaf: '#3f7d44' },
];

/** The year in one garden: four seasons of six days, each with its own sky. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', growth: 1.05 },
  { id: 'summer', name: 'Summer', icon: '☀️', growth: 1.2 },
  { id: 'autumn', name: 'Autumn', icon: '🍂', growth: 1.0 },
  { id: 'winter', name: 'Winter', icon: '❄️', growth: 0.72 },
];
export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / 6))];
}

/** Garden feats: small triumphs the game celebrates and the end screen lists. */
export const FEATS = [
  { id: 'first', name: 'First Harvest', icon: '🌱' },
  { id: 'full', name: 'Full Garden — all 15 beds planted', icon: '🌼' },
  { id: 'orders3', name: 'Market Friend — 3 orders delivered', icon: '🚚' },
  { id: 'rich', name: 'Golden Purse — 200 coins banked', icon: '👛' },
  { id: 'harvest20', name: 'Basket Brimming — 20 crops harvested', icon: '🧺' },
  { id: 'pest', name: 'Pest Patrol — 5 pests cleared', icon: '🐞' },
  { id: 'rainbow', name: 'Rainbow Beds — 6 crop kinds at once', icon: '🌈' },
  { id: 'goldcan', name: 'Golden Can owner', icon: '🏆' },
];
export const GOLD_CAN_COST = 60;
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'seed', name: 'Plant', icon: '🌱', key: '1-6 seeds below' },
  { id: 'water', name: 'Water', icon: '💧', key: 'W' },
  { id: 'harvest', name: 'Harvest', icon: '🧺', key: 'H' },
  { id: 'tend', name: 'Tend', icon: '🧤', key: 'T' },
];
export const FERTILIZER_COST = 4;

export const WEATHERS = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', growth: 1.15, dry: 1.15 },
  { id: 'cloudy', name: 'Cloudy', icon: '⛅', growth: 1.0, dry: 0.8 },
  { id: 'rain', name: 'Rain', icon: '🌧️', growth: 0.95, dry: -2.4 },
  { id: 'breezy', name: 'Breezy', icon: '🍃', growth: 1.05, dry: 1.0 },
];

export const PALETTE = {
  sky: '#aee3f5',
  skyLow: '#e8f7e9',
  grass: '#79c25f',
  grassDark: '#5da34a',
  soil: '#8a5a33',
  soilDark: '#6f4525',
  soilWet: '#5d3a20',
  panel: '#fff8e7',
  panelEdge: '#d9b878',
  ink: '#33302a',
  muted: '#7a7264',
  accent: '#e8873a',
  good: '#2f9e5f',
  bad: '#d84a3a',
  water: '#3d9bd6',
  gold: '#c9930a',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const BEST_KEY = 'sunpatch-garden.best';
