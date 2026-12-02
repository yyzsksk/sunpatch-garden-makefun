// Sunpatch Garden's rules and state, with no drawing and no browser in it:
// beds, crops, soil moisture, weeds, weather, the day/season calendar,
// market orders, coins, energy and score. step() advances one fixed step;
// the action methods are what a click or a key press calls, and each one
// returns a short event string so the caller can play a sound and announce
// what happened without the world knowing about screens.
import {
  CROP_BY_ID, CROPS, DAY_SECONDS, FEATS, FERTILIZER_COST, GOAL_COINS,
  GOLD_CAN_COST, PLOT_COUNT, SEASON_DAYS, START_COINS, START_ENERGY,
  WEATHERS, seasonOf,
} from './config.js';
import { pick } from './random.js';

export const EVENT_NONE = '';
export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_TEND = 'tend';
export const EVENT_BUY = 'buy';
export const EVENT_DENIED = 'denied';
export const EVENT_DAY = 'day';
export const EVENT_ORDER = 'order';
export const EVENT_OVER = 'over';

function emptyPlot() {
  return {
    crop: null, growth: 0, moisture: 35, weed: false, fertilized: false,
    pest: false, sparkle: 0,
  };
}

/** Growth stage 0..3 for a plot, or -1 when the bed is empty. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const need = CROP_BY_ID[plot.crop].grow;
  return Math.min(3, Math.floor((plot.growth / need) * 3.999));
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(emptyPlot());

  const seeds = {};
  const harvest = {};
  for (const crop of CROPS) {
    seeds[crop.id] = 0;
    harvest[crop.id] = 0;
  }
  seeds.carrot = 4;
  seeds.tomato = 3;
  seeds.sunflower = 2;

  const state = {
    plots, seeds, harvest,
    coins: START_COINS,
    energy: START_ENERGY,
    day: 1,
    dayTime: 0,
    weather: WEATHERS[0],
    tool: 'water',
    seedId: 'carrot',
    orders: [],
    ordersDone: 0,
    harvestedTotal: 0,
    earnedTotal: 0,
    spentTotal: 0,
    pestsCleared: 0,
    goldenCan: false,
    feats: [],
    selected: 6,
    gardener: { x: 330, y: 618, face: 1, watering: 0, walk: 0 },
    message: 'Welcome to Sunpatch! Plant seeds, water them, harvest when ripe.',
    messageTime: 6,
    over: false,
    won: false,
    rainTime: 0,
  };

  function newOrder() {
    const crop = pick(random, CROPS);
    const count = 2 + Math.floor(random() * 3);
    const reward = Math.round(count * CROP_BY_ID[crop.id].sell * 1.6);
    return { crop: crop.id, count, reward, due: state.day + 4 + Math.floor(random() * 3), done: false };
  }

  function reset() {
    for (let i = 0; i < PLOT_COUNT; i += 1) plots[i] = emptyPlot();
    for (const crop of CROPS) { seeds[crop.id] = 0; harvest[crop.id] = 0; }
    seeds.carrot = 4; seeds.tomato = 3; seeds.sunflower = 2;
    state.coins = START_COINS;
    state.energy = START_ENERGY;
    state.day = 1;
    state.dayTime = 0;
    state.weather = WEATHERS[0];
    state.tool = 'water';
    state.seedId = 'carrot';
    state.orders = [newOrder(), newOrder()];
    state.ordersDone = 0;
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
    state.spentTotal = 0;
    state.pestsCleared = 0;
    state.goldenCan = false;
    state.feats = [];
    state.selected = 6;
    state.gardener.x = 330; state.gardener.y = 618;
    state.gardener.watering = 0;
    state.message = 'Welcome to Sunpatch! Plant seeds, water them, harvest when ripe.';
    state.messageTime = 6;
    state.over = false;
    state.won = false;
  }

  function say(text, seconds = 4) {
    state.message = text;
    state.messageTime = seconds;
  }

  /** Award a garden feat once; the celebration replaces the plain message. */
  function award(id) {
    if (state.feats.includes(id)) return false;
    const feat = FEATS.find((f) => f.id === id);
    if (!feat) return false;
    state.feats.push(id);
    say(`${feat.icon} FEAT UNLOCKED: ${feat.name}!`, 5);
    return true;
  }

  function checkFeats() {
    if (state.harvestedTotal >= 1) award('first');
    if (state.plots.every((p) => p.crop)) award('full');
    if (state.ordersDone >= 3) award('orders3');
    if (state.coins >= 200) award('rich');
    if (state.harvestedTotal >= 20) award('harvest20');
    if (state.pestsCleared >= 5) award('pest');
    if (new Set(state.plots.map((p) => p.crop).filter(Boolean)).size >= 6) award('rainbow');
  }

  function spendEnergy(amount) {
    if (state.energy < amount) {
      say('Too tired! Press N or click Sleep to start a fresh day. 🌙');
      return false;
    }
    state.energy -= amount;
    return true;
  }

  /** Plant the selected seed in plot `index`. */
  function plant(index) {
    const plot = plots[index];
    if (plot.crop) { say('That bed is already growing something.'); return EVENT_DENIED; }
    if (seeds[state.seedId] <= 0) {
      say(`No ${CROP_BY_ID[state.seedId].name} seeds left — buy more in the panel.`);
      return EVENT_DENIED;
    }
    if (!spendEnergy(4)) return EVENT_DENIED;
    seeds[state.seedId] -= 1;
    plot.crop = state.seedId;
    plot.growth = 0;
    plot.weed = false;
    plot.pest = false;
    plot.fertilized = false;
    plot.sparkle = 0.6;
    say(`Planted ${CROP_BY_ID[state.seedId].name}. Keep its soil moist! 🌱`);
    checkFeats();
    return EVENT_PLANT;
  }

  /** Water plot `index` with the can the gardener is holding. */
  function water(index) {
    const plot = plots[index];
    if (!spendEnergy(2)) return EVENT_DENIED;
    plot.moisture = Math.min(100, plot.moisture + (state.goldenCan ? 85 : 45));
    state.gardener.watering = 0.7;
    if (plot.crop) say(`${CROP_BY_ID[plot.crop].name} watered. 💧`);
    else say('The soil drinks it in. 💧');
    return EVENT_WATER;
  }

  /** Harvest a ripe plot; a green one is left alone with a hint. */
  function harvestPlot(index) {
    const plot = plots[index];
    if (!plot.crop) { say('Nothing to harvest in an empty bed.'); return EVENT_DENIED; }
    if (stageOf(plot) < 3) { say('Not ripe yet — it needs more water and sunshine.'); return EVENT_DENIED; }
    if (!spendEnergy(3)) return EVENT_DENIED;
    const crop = CROP_BY_ID[plot.crop];
    harvest[plot.crop] += 1;
    state.harvestedTotal += 1;
    const bonus = plot.fertilized ? Math.ceil(crop.sell * 0.5) : 0;
    plot.crop = null; plot.growth = 0; plot.weed = false; plot.pest = false; plot.fertilized = false; plot.sparkle = 0.8;
    say(`Harvested ${crop.name}! Sell it or fill an order.${bonus ? ' (Fertilised beds sell for more.)' : ''} 🧺`);
    checkFeats();
    return EVENT_HARVEST;
  }

  /** Tend: clear a pest first, then weeds, else fertilise a growing crop. */
  function tend(index) {
    const plot = plots[index];
    if (plot.pest) {
      if (!spendEnergy(3)) return EVENT_DENIED;
      plot.pest = false;
      state.pestsCleared += 1;
      say('Pests shooed away with a ladybird escort! 🐞');
      checkFeats();
      return EVENT_TEND;
    }
    if (plot.weed) {
      if (!spendEnergy(3)) return EVENT_DENIED;
      plot.weed = false;
      say('Weeds pulled! The crop can breathe again. 🧤');
      return EVENT_TEND;
    }
    if (plot.crop && !plot.fertilized) {
      if (state.coins < FERTILIZER_COST) { say(`Fertiliser costs ${FERTILIZER_COST} coins.`); return EVENT_DENIED; }
      if (!spendEnergy(2)) return EVENT_DENIED;
      state.coins -= FERTILIZER_COST;
      state.spentTotal += FERTILIZER_COST;
      plot.fertilized = true;
      say('Fertilised! This harvest will sell for half again as much. ✨');
      return EVENT_TEND;
    }
    say('Nothing to tend here right now.');
    return EVENT_DENIED;
  }

  /** Use the currently selected tool on a plot (click / Space behaviour). */
  function useTool(index) {
    state.selected = index;
    if (state.tool === 'seed') return plant(index);
    if (state.tool === 'water') return water(index);
    if (state.tool === 'harvest') return harvestPlot(index);
    return tend(index);
  }

  /** Buy one seed packet of `cropId` from the panel shop. */
  function buySeed(cropId) {
    const crop = CROP_BY_ID[cropId];
    if (state.coins < crop.seedCost) { say(`Not enough coins for ${crop.name} seeds.`); return EVENT_DENIED; }
    state.coins -= crop.seedCost;
    state.spentTotal += crop.seedCost;
    seeds[cropId] += 2;
    state.seedId = cropId;
    state.tool = 'seed';
    say(`Bought 2 ${crop.name} seeds. Click an empty bed to plant!`);
    return EVENT_BUY;
  }

  /** Buy the Golden Can upgrade: every watering after this fills the bed. */
  function buyGoldenCan() {
    if (state.goldenCan) { say('The Golden Can already hangs by the shed door.'); return EVENT_DENIED; }
    if (state.coins < GOLD_CAN_COST) { say(`The Golden Can costs ${GOLD_CAN_COST} coins.`); return EVENT_DENIED; }
    state.coins -= GOLD_CAN_COST;
    state.spentTotal += GOLD_CAN_COST;
    state.goldenCan = true;
    award('goldcan');
    return EVENT_BUY;
  }

  /** Sell one harvested item of `cropId` at the plain market price. */
  function sellHarvest(cropId) {
    if (harvest[cropId] <= 0) return EVENT_DENIED;
    harvest[cropId] -= 1;
    const price = CROP_BY_ID[cropId].sell;
    state.coins += price;
    state.earnedTotal += price;
    say(`Sold ${CROP_BY_ID[cropId].name} for ${price} coins. 🪙`);
    checkOrders();
    return EVENT_BUY;
  }

  /** Hand in any order whose basket the harvest inventory now covers. */
  function checkOrders() {
    for (const order of state.orders) {
      if (order.done) continue;
      if (harvest[order.crop] >= order.count) {
        harvest[order.crop] -= order.count;
        order.done = true;
        state.coins += order.reward;
        state.earnedTotal += order.reward;
        state.ordersDone += 1;
        say(`Order delivered! +${order.reward} coins bonus. 🎉`, 5);
        checkFeats();
        return EVENT_ORDER;
      }
    }
    return EVENT_NONE;
  }

  /** Deliver orders explicitly (the Deliver button / D key). */
  function deliverOrders() {
    const before = state.ordersDone;
    const result = checkOrders();
    if (state.ordersDone === before) say('No order is ready yet — check the baskets on the right.');
    return result;
  }

  /** End the day: overnight growth, fresh weather, energy back, new orders. */
  function nextDay() {
    for (const plot of plots) {
      if (!plot.crop) continue;
      if (plot.moisture >= 25 && !plot.weed) {
        plot.growth += CROP_BY_ID[plot.crop].grow * 0.45;
      } else if (plot.moisture >= 25) {
        plot.growth += CROP_BY_ID[plot.crop].grow * 0.2;
      }
      plot.moisture = Math.max(8, plot.moisture - 22);
    }
    state.day += 1;
    state.dayTime = 0;
    state.energy = START_ENERGY;
    state.weather = pick(random, WEATHERS);
    if (state.weather.id === 'rain') {
      for (const plot of plots) plot.moisture = Math.min(100, plot.moisture + 55);
    }
    for (const order of state.orders) {
      if (!order.done && order.due < state.day) {
        order.crop = pick(random, CROPS).id;
        order.count = 2;
        order.reward = Math.round(2 * CROP_BY_ID[order.crop].sell * 1.6);
        order.due = state.day + 4;
        say('An order expired and a new customer arrived instead.');
      }
    }
    while (state.orders.filter((o) => !o.done).length < 2) state.orders.push(newOrder());
    if (state.day > SEASON_DAYS) {
      state.over = true;
      state.won = state.coins + state.earnedTotal >= GOAL_COINS || state.coins >= GOAL_COINS;
      say(state.won ? 'Season complete — the garden paid off! 🏆' : 'Season complete! Every garden teaches something. 🌻', 10);
      return EVENT_OVER;
    }
    say(`Day ${state.day}: ${state.weather.icon} ${state.weather.name}. ${state.weather.id === 'rain' ? 'Rain watered every bed!' : 'A new day in Sunpatch.'}`);
    return EVENT_DAY;
  }

  /** One fixed step: growth, drying, weeds, the clock and the gardener. */
  function step(dt, moveX, moveY) {
    if (state.over) return EVENT_NONE;
    state.dayTime += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    if (state.gardener.watering > 0) state.gardener.watering -= dt;
    const g = state.gardener;
    if (moveX !== 0 || moveY !== 0) {
      g.x = Math.max(30, Math.min(690, g.x + moveX * 230 * dt));
      g.y = Math.max(120, Math.min(668, g.y + moveY * 190 * dt));
      if (moveX !== 0) g.face = moveX > 0 ? 1 : -1;
      g.walk += dt * 9;
    }
    const weather = state.weather;
    for (const plot of plots) {
      if (plot.sparkle > 0) plot.sparkle -= dt;
      plot.moisture = Math.max(0, Math.min(100, plot.moisture - weather.dry * CROP_BY_ID[plot.crop ?? 'carrot'].thirst * dt * 1.6));
      if (!plot.crop || stageOf(plot) >= 3) continue;
      if (plot.moisture >= 25) {
        const rate = weather.growth * seasonOf(state.day).growth
          * (plot.weed ? 0.35 : 1) * (plot.pest ? 0.3 : 1) * (plot.fertilized ? 1.25 : 1);
        plot.growth += rate * dt;
      }
      if (!plot.weed && random() < dt * 0.006) plot.weed = true;
      if (!plot.pest && random() < dt * 0.0035) {
        plot.pest = true;
        say(`Aphids on the ${CROP_BY_ID[plot.crop].name}! Tend the bed (T) to clear them. 🐛`, 5);
      }
    }
    if (state.dayTime >= DAY_SECONDS) return nextDay();
    return EVENT_NONE;
  }

  /** Score for the end screen: coins banked plus everything earned. */
  function score() {
    return state.coins + state.ordersDone * 25 + state.harvestedTotal * 2 + state.feats.length * 15;
  }

  reset();
  return { state, reset, step, plant, water, harvestPlot, tend, useTool, buySeed, sellHarvest, buyGoldenCan, deliverOrders, nextDay, score };
}
