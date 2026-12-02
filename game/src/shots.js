// The screenshot scenes behind ?shot=start|play|harvest|end. Each one sets
// up a real garden by calling the world's own actions and growth, so the
// frame is what an actual game looks like: beds at several growth stages,
// the gardener holding the watering can, a stocked seed shelf and harvest
// baskets, orders on the board and the season calendar in the header.
import { CROP_BY_ID, WEATHERS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function grow(world, index, cropId, fraction, moisture, extras = {}) {
  const plot = world.state.plots[index];
  plot.crop = cropId;
  plot.growth = CROP_BY_ID[cropId].grow * fraction;
  plot.moisture = moisture;
  plot.weed = Boolean(extras.weed);
  plot.fertilized = Boolean(extras.fertilized);
}

/** A lived-in mid-season garden: every stage from seed to ripe on show. */
function dressGarden(world) {
  const s = world.state;
  grow(world, 0, 'carrot', 1.0, 62);
  grow(world, 1, 'tomato', 0.55, 74);
  grow(world, 2, 'sunflower', 1.0, 58);
  grow(world, 3, 'berry', 0.3, 81);
  grow(world, 4, 'pumpkin', 0.7, 66, { fertilized: true });
  grow(world, 5, 'tomato', 1.0, 70);
  grow(world, 6, 'carrot', 0.35, 48, { weed: true });
  grow(world, 7, 'lavender', 1.0, 52);
  grow(world, 8, 'sunflower', 0.15, 88);
  grow(world, 9, 'berry', 1.0, 77);
  grow(world, 10, 'pumpkin', 0.08, 92);
  grow(world, 11, 'carrot', 0.8, 60);
  grow(world, 12, 'lavender', 0.45, 69);
  grow(world, 13, 'tomato', 0.2, 84);
  // Plot 14 stays freshly tilled and empty, ready for the next sowing.
  s.seeds.carrot = 3; s.seeds.tomato = 2; s.seeds.berry = 4;
  s.seeds.sunflower = 1; s.seeds.pumpkin = 2; s.seeds.lavender = 3;
  s.harvest.carrot = 2; s.harvest.tomato = 1; s.harvest.sunflower = 3;
  s.harvest.berry = 2; s.harvest.pumpkin = 0; s.harvest.lavender = 1;
  s.orders = [
    { crop: 'berry', count: 3, reward: 82, due: 11, done: false },
    { crop: 'carrot', count: 2, reward: 29, due: 9, done: false },
  ];
  s.selected = 1;
  s.gardener.x = 210; s.gardener.y = 330; s.gardener.face = 1;
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'play') {
    dressGarden(world);
    s.day = 7; s.dayTime = 8; s.weather = WEATHERS[0];
    s.coins = 128; s.energy = 76; s.harvestedTotal = 9; s.earnedTotal = 96; s.ordersDone = 1;
    s.tool = 'water';
    s.gardener.watering = 0.7;
    s.message = 'Tomatoes watered. The strawberries are nearly ripe! 💧';
    s.messageTime = 999;
    return { screen: SCREEN_PLAY, best: 214 };
  }
  if (name === 'harvest') {
    dressGarden(world);
    s.day = 15; s.dayTime = 12; s.weather = WEATHERS[3];
    s.coins = 236; s.energy = 58; s.harvestedTotal = 21; s.earnedTotal = 212; s.ordersDone = 3;
    s.harvest.berry = 3;
    s.orders = [
      { crop: 'berry', count: 3, reward: 82, due: 18, done: false },
      { crop: 'carrot', count: 2, reward: 29, due: 17, done: false },
    ];
    s.tool = 'harvest';
    s.selected = 9;
    s.gardener.x = 470; s.gardener.y = 500;
    s.message = 'Strawberries are RIPE — harvest them to fill the market order! 🍓';
    s.messageTime = 999;
    return { screen: SCREEN_PLAY, best: 214 };
  }
  if (name === 'end') {
    dressGarden(world);
    s.day = 25; s.coins = 342; s.energy = 100; s.harvestedTotal = 34;
    s.earnedTotal = 388; s.ordersDone = 6; s.over = true; s.won = true;
    s.message = '';
    s.messageTime = 0;
    return { screen: SCREEN_OVER, best: world.score() };
  }
  // start: a fresh spring morning over a young garden, title panel on top.
  grow(world, 1, 'sunflower', 0.3, 70);
  grow(world, 5, 'carrot', 0.55, 64);
  grow(world, 7, 'tomato', 0.12, 80);
  grow(world, 11, 'lavender', 0.4, 58);
  s.day = 1; s.weather = WEATHERS[0];
  s.messageTime = 0;
  return { screen: SCREEN_TITLE, best: 0 };
}
