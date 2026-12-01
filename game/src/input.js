// Sunnybrook Hollow — mouse and keyboard input.
// Clicks are routed by the layout render.js computes: seed rows and buy
// buttons, the tool belt, the top bar, and the garden beds themselves.

import { CROP_ORDER, CROPS } from './crops.js';
import { computeLayout, plotAt } from './render.js';
import {
  TOOLS, buySeed, clearPlot, dismissSummary, endDay, harvestPlot, isMature,
  plantSeed, sellHarvest, setToast, waterPlot,
} from './state.js';
import { playClick, playCoin, playError, playHarvest, playPlant, playSeason, playDayEnd, playWater, playWeed } from './audio.js';

function inside(rect, x, y) {
  return rect && x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1280;
  const y = ((event.clientY - rect.top) / rect.height) * 720;
  return { x, y };
}

/** Handle one click at canvas coordinates (1280x720 space). */
export function handleClick(state, x, y) {
  const layout = computeLayout(state);

  // Overlays eat the click first.
  if (state.showTitle) {
    state.showTitle = false;
    playClick();
    return;
  }
  if (state.showHelp) {
    state.showHelp = false;
    playClick();
    return;
  }
  if (state.showYearEnd || state.daySummary) {
    dismissSummary(state);
    playClick();
    return;
  }

  // Top bar: mute, help, end day.
  if (inside(layout.muteButton, x, y)) {
    state.muted = !state.muted;
    playClick();
    return;
  }
  if (inside(layout.helpButton, x, y)) {
    state.showHelp = true;
    playClick();
    return;
  }
  if (inside(layout.endDayButton, x, y)) {
    doEndDay(state);
    return;
  }

  // Seed pouch: buy buttons first, then row selection.
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(layout.buyButtons[i], x, y)) {
      if (buySeed(state, CROP_ORDER[i])) playCoin();
      else playError();
      return;
    }
  }
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    if (inside(layout.seedRows[i], x, y)) {
      state.selectedSeed = CROP_ORDER[i];
      state.tool = TOOLS.SEED;
      playClick();
      return;
    }
  }

  // Sell button.
  if (inside(layout.sellButton, x, y)) {
    if (sellHarvest(state) > 0) playCoin();
    else playError();
    return;
  }

  // Tool belt.
  if (inside(layout.toolButtons.can, x, y)) {
    state.tool = TOOLS.CAN;
    playClick();
    return;
  }
  if (inside(layout.toolButtons.seed, x, y)) {
    state.tool = TOOLS.SEED;
    playClick();
    return;
  }
  if (inside(layout.toolButtons.shovel, x, y)) {
    state.tool = TOOLS.SHOVEL;
    playClick();
    return;
  }
  if (inside(layout.toolButtons.help, x, y)) {
    state.showHelp = true;
    playClick();
    return;
  }
  if (inside(layout.toolButtons.mute, x, y)) {
    state.muted = !state.muted;
    playClick();
    return;
  }

  // Garden beds.
  const plotIndex = plotAt(x, y);
  if (plotIndex >= 0) {
    const plot = state.plots[plotIndex];
    if (state.tool === TOOLS.CAN) {
      if (waterPlot(state, plotIndex)) playWater();
      else playError();
      return;
    }
    if (state.tool === TOOLS.SHOVEL) {
      const hadWeed = state.plots[plotIndex].weed;
      if (clearPlot(state, plotIndex)) {
        if (hadWeed) playWeed();
        else playClick();
      } else playError();
      return;
    }
    // Seed tool: harvest a mature crop, else plant.
    if (plot.crop && isMature(plot)) {
      if (harvestPlot(state, plotIndex) > 0) playHarvest();
      return;
    }
    if (plot.weed) {
      setToast(state, 'A weed blocks this bed — use the shovel (X).');
      playError();
      return;
    }
    if (plot.crop) {
      setToast(state, `${CROPS[plot.crop].name} is still growing — water it!`);
      playError();
      return;
    }
    if (plantSeed(state, plotIndex)) playPlant();
    else playError();
  }
}

export function doEndDay(state) {
  const summary = endDay(state);
  if (summary.seasonChanged) playSeason();
  else playDayEnd();
}

export function handleKey(state, key) {
  if (key === 'Escape' && state.showHelp) {
    state.showHelp = false;
    return;
  }
  if (state.showTitle) {
    state.showTitle = false;
    return;
  }
  if (state.showYearEnd || state.daySummary) {
    dismissSummary(state);
    return;
  }
  const lower = key.toLowerCase();
  if (lower === ' ' || lower === 'enter') {
    doEndDay(state);
    return;
  }
  if (lower === 'w') {
    state.tool = TOOLS.CAN;
    playClick();
    return;
  }
  if (lower === 'x') {
    state.tool = TOOLS.SHOVEL;
    playClick();
    return;
  }
  if (lower === 'h') {
    state.showHelp = true;
    playClick();
    return;
  }
  if (lower === 'm') {
    state.muted = !state.muted;
    playClick();
    return;
  }
  const digit = parseInt(lower, 10);
  if (digit >= 1 && digit <= CROP_ORDER.length) {
    state.selectedSeed = CROP_ORDER[digit - 1];
    state.tool = TOOLS.SEED;
    playClick();
  }
}
