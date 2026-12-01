// Sunnybrook Hollow — game state: plots, inventory, calendar, tools.
// The whole game is one plain object; every mutation goes through the
// functions here so the day-end flow and the shop stay consistent.

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, seasonBonusCrop, yieldOf } from './crops.js';

export const PLOT_COLS = 5;
export const PLOT_ROWS = 4;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;

export const TOOLS = { CAN: 'can', SEED: 'seed', SHOVEL: 'shovel' };

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, weed: false, dryDays: 0 };
}

export function newGame() {
  const state = {
    coins: 60,
    day: 1,
    seasonIndex: 0,
    year: 1,
    tool: TOOLS.SEED,
    selectedSeed: 'sunpetal',
    seeds: { sunpetal: 4, dewberry: 2, pepper: 0, turnip: 0, corn: 0, frostmelon: 0 },
    harvest: { sunpetal: 0, dewberry: 0, pepper: 0, turnip: 0, corn: 0, frostmelon: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    totalHarvested: 0,
    totalEarned: 0,
    totalPlanted: 0,
    log: ['Welcome to Sunnybrook Hollow!'],
    daySummary: null,
    showTitle: true,
    showHelp: false,
    showYearEnd: false,
    mouse: { x: 640, y: 360, inside: false },
    hoverPlot: -1,
    toast: '',
    toastUntil: 0,
    muted: false,
    rngSeed: 20261201,
  };
  return state;
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

export function seasonDayLabel(state) {
  return `Day ${state.day} of ${DAYS_PER_SEASON}`;
}

/** Deterministic pseudo-random: the garden's weeds and weather never need Math.random. */
export function nextRand(state) {
  state.rngSeed = (state.rngSeed * 1103515245 + 12345) % 2147483648;
  return state.rngSeed / 2147483648;
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
}

export function setToast(state, text) {
  state.toast = text;
  state.toastUntil = Date.now() + 2200;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedCost) {
    setToast(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  state.tool = TOOLS.SEED;
  addLog(state, `Bought 1 ${crop.name} seed for ${crop.seedCost}c.`);
  return true;
}

export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.crop) return false;
  if (plot.weed) return false;
  const cropId = state.selectedSeed;
  if (state.seeds[cropId] <= 0) {
    setToast(state, `No ${CROPS[cropId].name} seeds left — buy more!`);
    return false;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.water = 0;
  plot.dryDays = 0;
  state.totalPlanted += 1;
  addLog(state, `Planted ${CROPS[cropId].name}.`);
  return true;
}

export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || plot.water >= 2) return false;
  plot.water += 1;
  if (plot.crop) plot.dryDays = 0;
  return true;
}

export function clearPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return false;
  if (plot.weed) {
    plot.weed = false;
    addLog(state, 'Pulled a weed.');
    return true;
  }
  if (plot.crop) {
    plot.crop = null;
    plot.growth = 0;
    plot.water = 0;
    addLog(state, 'Dug up a crop.');
    return true;
  }
  return false;
}

export function isMature(plot) {
  return plot.crop !== null && plot.growth >= CROPS[plot.crop].growDays;
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !isMature(plot)) return 0;
  const cropId = plot.crop;
  const got = yieldOf(cropId, seasonOf(state).id);
  state.harvest[cropId] += got;
  state.totalHarvested += got;
  plot.crop = null;
  plot.growth = 0;
  plot.water = 0;
  addLog(state, `Harvested ${got} ${CROPS[cropId].name}${got > 1 ? 's' : ''}.`);
  return got;
}

export function harvestValue(state) {
  const seasonId = seasonOf(state).id;
  let total = 0;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const price = seasonBonusCrop(seasonId) === id ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
    total += state.harvest[id] * price;
  }
  return total;
}

export function sellHarvest(state) {
  const value = harvestValue(state);
  if (value <= 0) {
    setToast(state, 'Nothing to sell yet — harvest a crop first!');
    return 0;
  }
  for (const id of CROP_ORDER) state.harvest[id] = 0;
  state.coins += value;
  state.totalEarned += value;
  addLog(state, `Sold the harvest for ${value} coins!`);
  return value;
}

/**
 * End the day: watered crops grow one stage, thirsty ones stall and count a
 * dry day (two dry days in a row and the crop withers), weeds sprout, and the
 * calendar advances. Returns a summary of what happened.
 */
export function endDay(state) {
  let grew = 0;
  let withered = 0;
  let thirsty = 0;
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.water > 0) {
      plot.water -= 1;
      plot.growth = Math.min(plot.growth + 1, CROPS[plot.crop].growDays);
      plot.dryDays = 0;
      grew += 1;
    } else {
      plot.dryDays += 1;
      thirsty += 1;
      if (plot.dryDays >= 2) {
        addLog(state, `A ${CROPS[plot.crop].name} withered from thirst.`);
        plot.crop = null;
        plot.growth = 0;
        plot.dryDays = 0;
        withered += 1;
      }
    }
  }
  // Weeds: a couple of empty plots sprout them each night.
  const empty = state.plots.map((p, i) => (p.crop === null && !p.weed ? i : -1)).filter((i) => i >= 0);
  const weedCount = empty.length > 0 ? 1 + Math.floor(nextRand(state) * 2) : 0;
  for (let n = 0; n < weedCount && empty.length > 0; n += 1) {
    const pick = empty.splice(Math.floor(nextRand(state) * empty.length), 1)[0];
    state.plots[pick].weed = true;
  }

  state.day += 1;
  let seasonChanged = false;
  if (state.day > DAYS_PER_SEASON) {
    state.day = 1;
    state.seasonIndex += 1;
    seasonChanged = true;
    if (state.seasonIndex >= SEASONS.length) {
      state.seasonIndex = 0;
      state.year += 1;
      state.showYearEnd = true;
    }
  }
  const summary = { grew, withered, thirsty, weeds: weedCount, seasonChanged };
  state.daySummary = summary;
  addLog(state, seasonChanged
    ? `A new season begins: ${seasonOf(state).name}!`
    : `Day ${state.day} — ${grew} crop${grew === 1 ? '' : 's'} grew.`);
  return summary;
}

export function dismissSummary(state) {
  state.daySummary = null;
  state.showYearEnd = false;
}
