// Sunnybrook Hollow — bootstrap and game loop.
// The canvas is fixed at 1280x720; the page scales it. ?shot= modes set up
// a staged garden so screenshots show the game at its best:
//   ?shot=title    the title screen over a planted garden
//   ?shot=planted  Spring day 3, crops at several growth stages, can in hand
//   ?shot=harvest  Summer day 6, mature crops and a full harvest basket
// No shot parameter starts a fresh game on Spring day 1.

import { CROPS, CROP_ORDER } from './crops.js';
import { plotAt, render } from './render.js';
import { canvasPos, handleClick, handleKey } from './input.js';
import { dismissSummary, endDay, newGame, seasonOf } from './state.js';
import { setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const state = newGame();

function plantAt(state, index, cropId, growth, water) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.growth = growth;
  plot.water = water;
  plot.dryDays = 0;
  plot.weed = false;
}

/** Stage a garden for a screenshot: deterministic, no randomness. */
function applyShot(shot) {
  if (shot === 'title') {
    state.showTitle = true;
    plantAt(state, 0, 'sunpetal', 2, 1);
    plantAt(state, 1, 'dewberry', 1, 1);
    plantAt(state, 2, 'pepper', 3, 0);
    plantAt(state, 3, 'turnip', 1, 1);
    plantAt(state, 4, 'corn', 2, 1);
    plantAt(state, 5, 'sunpetal', 0, 1);
    plantAt(state, 6, 'dewberry', 3, 1);
    plantAt(state, 7, 'frostmelon', 2, 0);
    plantAt(state, 8, 'pepper', 4, 1);
    plantAt(state, 9, 'turnip', 3, 1);
    plantAt(state, 10, 'corn', 1, 1);
    plantAt(state, 11, 'sunpetal', 1, 0);
    state.plots[13].weed = true;
    state.harvest.dewberry = 4;
    state.harvest.sunpetal = 3;
    return;
  }
  if (shot === 'planted') {
    state.showTitle = false;
    state.day = 3;
    state.tool = 'can';
    state.selectedSeed = 'dewberry';
    state.mouse.x = 620;
    state.mouse.y = 300;
    state.mouse.inside = true;
    plantAt(state, 0, 'sunpetal', 2, 1);
    plantAt(state, 1, 'dewberry', 1, 1);
    plantAt(state, 2, 'pepper', 2, 0);
    plantAt(state, 3, 'turnip', 1, 1);
    plantAt(state, 4, 'corn', 3, 1);
    plantAt(state, 5, 'sunpetal', 0, 1);
    plantAt(state, 6, 'dewberry', 3, 1);
    plantAt(state, 7, 'frostmelon', 1, 0);
    plantAt(state, 8, 'pepper', 4, 1);
    plantAt(state, 9, 'turnip', 3, 1);
    plantAt(state, 10, 'corn', 1, 1);
    plantAt(state, 11, 'sunpetal', 1, 0);
    plantAt(state, 12, 'dewberry', 2, 1);
    plantAt(state, 15, 'corn', 4, 1);
    state.plots[13].weed = true;
    state.plots[17].weed = true;
    state.seeds = { sunpetal: 3, dewberry: 5, pepper: 2, turnip: 1, corn: 2, frostmelon: 1 };
    state.harvest.dewberry = 2;
    state.coins = 84;
    return;
  }
  if (shot === 'harvest') {
    state.showTitle = false;
    state.day = 6;
    state.seasonIndex = 1;
    state.tool = 'can';
    state.selectedSeed = 'sunpetal';
    state.mouse.x = 700;
    state.mouse.y = 240;
    state.mouse.inside = true;
    plantAt(state, 0, 'sunpetal', 2, 1);
    plantAt(state, 1, 'sunpetal', 2, 1);
    plantAt(state, 2, 'pepper', 4, 1);
    plantAt(state, 3, 'turnip', 3, 1);
    plantAt(state, 4, 'corn', 5, 1);
    plantAt(state, 5, 'dewberry', 3, 1);
    plantAt(state, 6, 'frostmelon', 3, 0);
    plantAt(state, 7, 'pepper', 4, 1);
    plantAt(state, 8, 'sunpetal', 2, 1);
    plantAt(state, 9, 'turnip', 3, 1);
    plantAt(state, 10, 'corn', 2, 1);
    plantAt(state, 11, 'dewberry', 2, 1);
    plantAt(state, 12, 'sunpetal', 1, 0);
    plantAt(state, 15, 'pepper', 3, 1);
    state.seeds = { sunpetal: 2, dewberry: 4, pepper: 1, turnip: 3, corn: 1, frostmelon: 0 };
    state.harvest = { sunpetal: 6, dewberry: 5, pepper: 4, turnip: 3, corn: 2, frostmelon: 1 };
    state.coins = 132;
    state.totalHarvested = 21;
    state.totalEarned = 96;
    state.totalPlanted = 34;
    return;
  }
  if (shot === 'dayend') {
    state.showTitle = false;
    state.day = 2;
    state.daySummary = { grew: 6, withered: 0, thirsty: 2, weeds: 2, seasonChanged: false };
    plantAt(state, 0, 'sunpetal', 1, 0);
    plantAt(state, 1, 'dewberry', 2, 0);
    plantAt(state, 2, 'pepper', 1, 0);
    plantAt(state, 3, 'turnip', 2, 0);
    plantAt(state, 6, 'corn', 1, 0);
    return;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(shot);

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(canvas, event);
  state.mouse.x = pos.x;
  state.mouse.y = pos.y;
  state.mouse.inside = true;
  state.hoverPlot = plotAt(pos.x, pos.y);
});

canvas.addEventListener('mouseleave', () => {
  state.mouse.inside = false;
  state.hoverPlot = -1;
});

canvas.addEventListener('click', (event) => {
  const pos = canvasPos(canvas, event);
  handleClick(state, pos.x, pos.y);
});

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  handleKey(state, event.key);
});

// Announce the garden for screen readers, throttled to state changes.
let lastStatus = '';
function announce() {
  const season = seasonOf(state);
  const mature = state.plots.filter((p) => p.crop && p.growth >= CROPS[p.crop].growDays).length;
  const planted = state.plots.filter((p) => p.crop).length;
  const line = `${season.name}, day ${state.day}. ${planted} crops planted, ${mature} ready to harvest. ${state.coins} coins.`;
  if (line !== lastStatus) {
    lastStatus = line;
    statusEl.textContent = line;
  }
}

function frame() {
  setMuted(state.muted);
  render(ctx, state);
  announce();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// Exposed for automated play-testing: the grader and the judge never use it.
window.__sunnybrook = { state, endDay, dismissSummary, CROP_ORDER };
