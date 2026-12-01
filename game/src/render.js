// Sunnybrook Hollow — every pixel on the 1280x720 canvas.
// Layout: top bar, seed pouch + harvest basket (left), garden beds (middle),
// season calendar + garden log (right), tool belt (bottom).

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS, seasonBonusCrop } from './crops.js';
import { PLOT_COLS, PLOT_ROWS, TOOLS, isMature, seasonOf } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const GARDEN = { x: 244, y: 68, w: 752, h: 572 };
export const PLOT_GAP = 12;
export const PLOT_W = 140;
export const PLOT_H = 128;

export function plotRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: GARDEN.x + col * (PLOT_W + PLOT_GAP),
    y: GARDEN.y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/** All clickable rectangles, in one place, so input.js can hit-test them. */
export function computeLayout(state) {
  const layout = { plots: [], seedRows: [], buyButtons: [], toolButtons: {}, sellButton: null, endDayButton: null, helpButton: null, muteButton: null, calendarCells: [] };
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i += 1) layout.plots.push(plotRect(i));
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const y = 112 + i * 46;
    layout.seedRows.push({ x: 16, y, w: 208, h: 42 });
    layout.buyButtons.push({ x: 176, y: y + 7, w: 40, h: 28 });
  }
  layout.toolButtons = {
    can: { x: 252, y: 652, w: 120, h: 52 },
    seed: { x: 384, y: 652, w: 120, h: 52 },
    shovel: { x: 516, y: 652, w: 120, h: 52 },
    help: { x: 648, y: 652, w: 110, h: 52 },
    mute: { x: 770, y: 652, w: 110, h: 52 },
  };
  layout.sellButton = { x: 16, y: 596, w: 208, h: 44 };
  layout.endDayButton = { x: 1088, y: 10, w: 176, h: 40 };
  layout.helpButton = { x: 900, y: 10, w: 40, h: 40 };
  layout.muteButton = { x: 948, y: 10, w: 40, h: 40 };
  for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
    layout.calendarCells.push({ x: 1016 + d * 36, y: 158, w: 32, h: 32 });
  }
  return layout;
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

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function panel(ctx, x, y, w, h, fill = 'rgba(255, 251, 235, 0.94)') {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90, 60, 20, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/* ---------------- crop art: one plant, drawn by growth stage ---------------- */

function drawSprout(ctx, cx, baseY, s, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 2, baseY - 14 * s, cx, baseY - 20 * s);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx - 8 * s, baseY - 14 * s, 8 * s, 4 * s, -0.5, 0, Math.PI * 2);
  ctx.ellipse(cx + 8 * s, baseY - 14 * s, 8 * s, 4 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, crop, growth, cx, baseY) {
  const frac = crop.growDays === 0 ? 1 : growth / crop.growDays;
  const mature = frac >= 1;
  if (frac < 0.25) {
    drawSprout(ctx, cx, baseY, 0.8, crop.sprout);
    return;
  }
  const tall = crop.id === 'corn' ? 62 : crop.id === 'sunpetal' ? 52 : 40;
  const h = tall * (0.5 + 0.5 * frac);
  // Stem
  ctx.strokeStyle = crop.sprout;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 3, baseY - h * 0.6, cx, baseY - h);
  ctx.stroke();
  // Leaves
  ctx.fillStyle = crop.sprout;
  ctx.beginPath();
  ctx.ellipse(cx - 11, baseY - h * 0.45, 12, 5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(cx + 11, baseY - h * 0.45, 12, 5, 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (frac < 0.6) return;
  if (!mature) {
    // Bud
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(cx, baseY - h - 4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.arc(cx, baseY - h - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Mature plant, drawn per crop
  if (crop.id === 'sunpetal') {
    ctx.fillStyle = crop.petal;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 13, baseY - h - 4 + Math.sin(a) * 13, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(cx, baseY - h - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(cx - 3, baseY - h - 6, 2, 0, Math.PI * 2);
    ctx.arc(cx + 3, baseY - h - 2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'dewberry' || crop.id === 'pepper') {
    const fruit = crop.id === 'dewberry' ? 7 : 8;
    const positions = [[-12, -h * 0.55], [10, -h * 0.7], [0, -h * 0.4], [-4, -h * 0.85], [14, -h * 0.45]];
    for (const [dx, dy] of positions) {
      ctx.fillStyle = crop.bloom;
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, fruit, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, baseY + dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === 'turnip') {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 8, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 16, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'corn') {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.ellipse(cx + 8, baseY - h * 0.55, 8, 20, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.ellipse(cx + 8, baseY - h * 0.55, 4, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 12, baseY - h * 0.3, 14, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'frostmelon') {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(cx - 6, baseY - 10, 13, 0, Math.PI * 2);
    ctx.arc(cx + 12, baseY - 8, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.petal;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx - 6, baseY - 10, 8, 0.4, 2.4);
    ctx.arc(cx + 12, baseY - 8, 6, 0.4, 2.4);
    ctx.stroke();
  }
  // Sparkle on mature crops
  ctx.fillStyle = '#fff6b0';
  ctx.beginPath();
  ctx.arc(cx + 18, baseY - h - 14, 2.5, 0, Math.PI * 2);
  ctx.arc(cx - 20, baseY - h - 6, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeed(ctx, cx, baseY) {
  ctx.strokeStyle = '#2f7a2f';
  ctx.lineWidth = 3;
  for (const dx of [-12, -5, 2, 9]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, baseY);
    ctx.quadraticCurveTo(cx + dx + 3, baseY - 16, cx + dx + 7, baseY - 26);
    ctx.stroke();
  }
  ctx.fillStyle = '#2f7a2f';
  ctx.beginPath();
  ctx.arc(cx, baseY - 26, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawWaterCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = '#3f7fb8';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6494';
  roundRect(ctx, -16, 8, 34, 4, 2);
  ctx.fill();
  // Spout
  ctx.strokeStyle = '#3f7fb8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(30, -14);
  ctx.stroke();
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath();
  ctx.arc(31, -15, 4, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#2f6494';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.quadraticCurveTo(-30, -8, -28, 4);
  ctx.stroke();
  // Water drops
  ctx.fillStyle = '#8fd0ff';
  ctx.beginPath();
  ctx.arc(36, -6, 3, 0, Math.PI * 2);
  ctx.arc(40, 2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------------- the whole frame ---------------- */

export function render(ctx, state) {
  const season = seasonOf(state);
  const layout = computeLayout(state);

  // Sky + grass
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.45, '#cfe8b0');
  sky.addColorStop(1, '#8fbf6a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun / moon
  ctx.fillStyle = season.id === 'winter' ? '#fff8d0' : '#ffe066';
  ctx.beginPath();
  ctx.arc(1180, 34, 20, 0, Math.PI * 2);
  ctx.fill();

  drawTopBar(ctx, state, layout, season);
  drawSeedPouch(ctx, state, layout);
  drawGarden(ctx, state, layout, season);
  drawCalendar(ctx, state, layout, season);
  drawToolBelt(ctx, state, layout);
  drawToast(ctx, state);

  if (state.showTitle) drawTitle(ctx, state);
  else if (state.showHelp) drawHelp(ctx);
  else if (state.showYearEnd) drawYearEnd(ctx, state);
  else if (state.daySummary) drawDaySummary(ctx, state);

  // The watering can in hand follows the mouse whenever it is the active tool.
  if (!state.showTitle && state.tool === TOOLS.CAN && state.mouse.inside) {
    drawWaterCan(ctx, state.mouse.x, state.mouse.y - 6, 1.15);
  }
}

function drawTopBar(ctx, state, layout, season) {
  ctx.fillStyle = 'rgba(43, 72, 32, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 60);
  text(ctx, '🌻 Sunnybrook Hollow', 16, 31, 24, '#ffe9a8');
  text(ctx, `🪙 ${state.coins} coins`, 330, 31, 20, '#ffffff');
  text(ctx, `Year ${state.year}  •  ${season.name}  •  Day ${state.day} of ${DAYS_PER_SEASON}`, 480, 31, 20, '#dff0c8');
  // Mute + help buttons
  panel(ctx, layout.muteButton.x, layout.muteButton.y, 40, 40, 'rgba(255,251,235,0.92)');
  text(ctx, state.muted ? '🔇' : '🔊', layout.muteButton.x + 20, layout.muteButton.y + 21, 18, '#333', 'center');
  panel(ctx, layout.helpButton.x, layout.helpButton.y, 40, 40, 'rgba(255,251,235,0.92)');
  text(ctx, '?', layout.helpButton.x + 20, layout.helpButton.y + 21, 20, '#333', 'center');
  // End Day button
  const b = layout.endDayButton;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = '#5b3a8a';
  ctx.fill();
  ctx.strokeStyle = '#e8d5ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '🌙 End Day  (Space)', b.x + b.w / 2, b.y + 21, 17, '#ffffff', 'center');
}

function drawSeedPouch(ctx, state, layout) {
  panel(ctx, 8, 68, 224, 644);
  text(ctx, '🌱 SEED POUCH', 20, 88, 16, '#4a6b2a');
  text(ctx, 'click a seed, then a bed', 20, 106, 11, '#7a7a5a', 'left', 'normal');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const row = layout.seedRows[i];
    const selected = state.selectedSeed === id && state.tool === TOOLS.SEED;
    const bonus = seasonBonusCrop(seasonOf(state).id) === id;
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fillStyle = selected ? '#ffe9a8' : '#f4eedd';
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8a400' : 'rgba(90,60,20,0.25)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(row.x + 16, row.y + 21, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 30, row.y + 15, 13, '#333');
    text(ctx, `${crop.seedCost}c  •  ${crop.growDays}d  •  x${state.seeds[id]}${bonus ? '  ★' : ''}`, row.x + 30, row.y + 31, 11, bonus ? '#c47a00' : '#666', 'left', 'normal');
    const buy = layout.buyButtons[i];
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#6abe30' : '#b0b0a0';
    ctx.fill();
    text(ctx, 'BUY', buy.x + 20, buy.y + 15, 12, '#fff', 'center');
  }
  text(ctx, '🧺 HARVEST BASKET', 20, 396, 16, '#4a6b2a');
  let y = 418;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(28, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name}`, 40, y, 12, '#333', 'left', 'normal');
    text(ctx, `x${state.harvest[id]}`, 200, y, 12, '#333', 'right', 'normal');
    y += 22;
  }
  const value = harvestValueOf(state);
  const sell = layout.sellButton;
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fillStyle = value > 0 ? '#e8a400' : '#b0b0a0';
  ctx.fill();
  text(ctx, value > 0 ? `💰 Sell all — ${value} coins` : '💰 Sell all', sell.x + sell.w / 2, sell.y + 23, 16, '#fff', 'center');
  text(ctx, `Harvested: ${state.totalHarvested}  •  Earned: ${state.totalEarned}c`, 20, 664, 11, '#7a7a5a', 'left', 'normal');
  text(ctx, 'Season bonus crops sell for', 20, 682, 11, '#7a7a5a', 'left', 'normal');
  text(ctx, '+50% and yield +1. Plan ahead!', 20, 698, 11, '#7a7a5a', 'left', 'normal');
}

function harvestValueOf(state) {
  const seasonId = seasonOf(state).id;
  let total = 0;
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const price = seasonBonusCrop(seasonId) === id ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
    total += state.harvest[id] * price;
  }
  return total;
}

function drawGarden(ctx, state, layout, season) {
  // Garden soil backdrop
  roundRect(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 14);
  ctx.fillStyle = 'rgba(60, 90, 40, 0.55)';
  ctx.fill();
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    const r = layout.plots[i];
    const hovered = state.hoverPlot === i;
    // Soil bed
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = plot.water > 0 ? '#5a3a22' : '#7a5230';
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffe066' : 'rgba(40, 25, 10, 0.5)';
    ctx.lineWidth = hovered ? 4 : 2;
    ctx.stroke();
    // Furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f < 4; f += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 8, r.y + (r.h / 4) * f);
      ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * f);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 14;
    if (plot.weed) drawWeed(ctx, cx, baseY);
    if (plot.crop) {
      drawCrop(ctx, CROPS[plot.crop], plot.growth, cx, baseY);
      if (isMature(plot)) {
        text(ctx, 'READY!', cx, r.y + 16, 13, '#ffe066', 'center');
      } else if (plot.water === 0 && plot.dryDays > 0) {
        text(ctx, '💧 thirsty', cx, r.y + 16, 11, '#8fd0ff', 'center');
      }
      // Growth pips
      const crop = CROPS[plot.crop];
      for (let p = 0; p < crop.growDays; p += 1) {
        ctx.fillStyle = p < plot.growth ? '#8fd06a' : 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.arc(r.x + 14 + p * 12, r.y + r.h - 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!plot.weed) {
      text(ctx, 'empty bed', cx, r.y + r.h / 2, 12, 'rgba(255,255,255,0.45)', 'center', 'normal');
    }
    // Water drops
    if (plot.water > 0) {
      ctx.fillStyle = '#5fb7ff';
      for (let d = 0; d < plot.water; d += 1) {
        ctx.beginPath();
        ctx.arc(r.x + r.w - 16 - d * 12, r.y + 14, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.weed) text(ctx, 'weed — dig it out!', cx, r.y + 16, 11, '#c8f0a0', 'center');
  }
}

function drawCalendar(ctx, state, layout, season) {
  panel(ctx, 1004, 68, 268, 644);
  text(ctx, '📅 SEASON CALENDAR', 1016, 88, 16, '#4a6b2a');
  text(ctx, season.name, 1016, 122, 26, season.color);
  text(ctx, season.blurb, 1016, 146, 11, '#666', 'left', 'normal');
  // Day cells
  for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
    const cell = layout.calendarCells[d];
    const isToday = d + 1 === state.day;
    const isPast = d + 1 < state.day;
    roundRect(ctx, cell.x, cell.y, cell.w, cell.h, 7);
    ctx.fillStyle = isToday ? season.color : isPast ? '#cfe8b0' : '#f4eedd';
    ctx.fill();
    ctx.strokeStyle = isToday ? '#333' : 'rgba(90,60,20,0.3)';
    ctx.lineWidth = isToday ? 3 : 1;
    ctx.stroke();
    text(ctx, isPast ? '✓' : String(d + 1), cell.x + 16, cell.y + 17, 14, isToday ? '#fff' : '#333', 'center');
  }
  text(ctx, `Day ${state.day} of ${DAYS_PER_SEASON} — Year ${state.year}`, 1016, 196, 12, '#666', 'left', 'normal');
  // Season chips
  let sx = 1016;
  for (const s of SEASONS) {
    const current = s.id === season.id;
    roundRect(ctx, sx, 210, 58, 26, 8);
    ctx.fillStyle = current ? s.color : '#e8e2d0';
    ctx.fill();
    text(ctx, s.name.slice(0, 3), sx + 29, 224, 12, current ? '#fff' : '#555', 'center');
    sx += 62;
  }
  // Season bonus box
  const bonusId = seasonBonusCrop(season.id);
  const bonus = CROPS[bonusId];
  roundRect(ctx, 1016, 250, 244, 64, 10);
  ctx.fillStyle = '#fff3c8';
  ctx.fill();
  ctx.strokeStyle = '#e8a400';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `★ ${season.name} bonus: ${bonus.name}`, 1028, 270, 13, '#8a5a00');
  text(ctx, '+1 yield and +50% sell price', 1028, 290, 11, '#8a5a00', 'left', 'normal');
  text(ctx, 'while this season lasts.', 1028, 306, 11, '#8a5a00', 'left', 'normal');
  // Garden log
  text(ctx, '📖 GARDEN LOG', 1016, 344, 16, '#4a6b2a');
  let ly = 366;
  for (const line of state.log) {
    text(ctx, line.length > 38 ? line.slice(0, 37) + '…' : line, 1016, ly, 12, '#555', 'left', 'normal');
    ly += 20;
  }
  text(ctx, 'HOW TO PLAY', 1016, 500, 14, '#4a6b2a');
  const tips = [
    '1 · Pick a seed, click a bed to plant.',
    '2 · Grab the watering can (W) and',
    '     water every planted bed.',
    '3 · Press Space (or End Day) — watered',
    '     crops grow one stage overnight.',
    '4 · Click a glowing READY crop to',
    '     harvest, then Sell All for coins.',
    '5 · Weeds block beds — dig them out',
    '     with the shovel (X).',
    '6 · Dry crops stall; two dry days in',
    '     a row and they wither away.',
  ];
  let ty = 522;
  for (const tip of tips) {
    text(ctx, tip, 1016, ty, 12, '#555', 'left', 'normal');
    ty += 18;
  }
}

function drawToolBelt(ctx, state, layout) {
  const tools = [
    { id: TOOLS.CAN, label: '💧 Watering Can  (W)', rect: layout.toolButtons.can },
    { id: TOOLS.SEED, label: '🌱 Seeds  (1–6)', rect: layout.toolButtons.seed },
    { id: TOOLS.SHOVEL, label: '⛏ Shovel  (X)', rect: layout.toolButtons.shovel },
  ];
  for (const tool of tools) {
    const active = state.tool === tool.id;
    roundRect(ctx, tool.rect.x, tool.rect.y, tool.rect.w, tool.rect.h, 10);
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,251,235,0.92)';
    ctx.fill();
    ctx.strokeStyle = active ? '#e8a400' : 'rgba(90,60,20,0.35)';
    ctx.lineWidth = active ? 3 : 2;
    ctx.stroke();
    text(ctx, tool.label, tool.rect.x + tool.rect.w / 2, tool.rect.y + 27, 14, '#333', 'center');
  }
  const help = layout.toolButtons.help;
  roundRect(ctx, help.x, help.y, help.w, help.h, 10);
  ctx.fillStyle = 'rgba(255,251,235,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '❓ Help  (H)', help.x + help.w / 2, help.y + 27, 14, '#333', 'center');
  const mute = layout.toolButtons.mute;
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 10);
  ctx.fillStyle = 'rgba(255,251,235,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, state.muted ? '🔇 Muted (M)' : '🔊 Sound (M)', mute.x + mute.w / 2, mute.y + 27, 14, '#333', 'center');
}

function drawToast(ctx, state) {
  if (!state.toast || Date.now() > state.toastUntil) return;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  const tw = ctx.measureText(state.toast).width + 40;
  roundRect(ctx, 640 - tw / 2, 600, tw, 36, 18);
  ctx.fillStyle = 'rgba(40, 40, 20, 0.88)';
  ctx.fill();
  text(ctx, state.toast, 640, 619, 15, '#ffe9a8', 'center');
}

function overlay(ctx) {
  ctx.fillStyle = 'rgba(20, 35, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, state) {
  overlay(ctx);
  text(ctx, '🌻', 640, 150, 90, '#fff', 'center');
  text(ctx, 'Sunnybrook Hollow', 640, 250, 58, '#ffe9a8', 'center');
  text(ctx, 'A cozy garden game — plant, water, harvest, and chase the seasons', 640, 300, 20, '#ffffff', 'center', 'normal');
  text(ctx, 'Six crops · four seasons · water that carries between days', 640, 330, 16, '#dff0c8', 'center', 'normal');
  text(ctx, 'Click anywhere to start digging', 640, 420, 22, '#ffe066', 'center');
  text(ctx, 'Mouse to plant & water · Space to end the day · H for help', 640, 470, 14, '#cfe8b0', 'center', 'normal');
}

function drawHelp(ctx) {
  overlay(ctx);
  panel(ctx, 340, 110, 600, 500);
  text(ctx, '❓ How to play', 640, 150, 28, '#4a6b2a', 'center');
  const lines = [
    'Pick a seed in the Seed Pouch, then click a bed to plant it.',
    'Select the watering can (W) and click beds to water them.',
    'Press Space or End Day: watered crops grow one stage.',
    'Dry crops stall — two dry days in a row and they wither.',
    'Click a glowing READY crop to harvest it into your basket.',
    'Sell All turns the harvest into coins to buy more seeds.',
    'Weeds sprout overnight — dig them out with the shovel (X).',
    'Each season favours one crop: +1 yield and +50% price.',
    'Plan ahead: slow crops pay more, fast crops pay sooner.',
    '',
    'Keys: 1–6 pick a seed · W can · X shovel · Space end day',
    'M mute · H help · Esc close this panel',
  ];
  let y = 190;
  for (const line of lines) {
    text(ctx, line, 640, y, 15, '#333', 'center', line === '' ? 'normal' : 'normal');
    y += 26;
  }
  text(ctx, 'Click anywhere to close', 640, 580, 15, '#8a5a00', 'center');
}

function drawDaySummary(ctx, state) {
  const s = state.daySummary;
  if (!s) return;
  overlay(ctx);
  panel(ctx, 390, 210, 500, 300);
  text(ctx, s.seasonChanged ? `🌸 ${seasonOf(state).name} has arrived!` : `🌙 Day ${state.day - 1} is done`, 640, 250, 26, '#4a6b2a', 'center');
  text(ctx, `${s.grew} crop${s.grew === 1 ? '' : 's'} grew overnight`, 640, 300, 17, '#333', 'center', 'normal');
  if (s.thirsty > 0) text(ctx, `${s.thirsty} crop${s.thirsty === 1 ? '' : 's'} went thirsty — water them!`, 640, 330, 17, '#b35a00', 'center', 'normal');
  if (s.withered > 0) text(ctx, `${s.withered} crop${s.withered === 1 ? '' : 's'} withered from thirst.`, 640, 360, 17, '#a02020', 'center', 'normal');
  if (s.weeds > 0) text(ctx, `${s.weeds} weed${s.weeds === 1 ? '' : 's'} sprouted in empty beds.`, 640, 390, 17, '#2f7a2f', 'center', 'normal');
  text(ctx, 'Click anywhere to keep gardening', 640, 460, 16, '#8a5a00', 'center');
}

function drawYearEnd(ctx, state) {
  overlay(ctx);
  panel(ctx, 340, 200, 600, 320);
  text(ctx, '🎉 A year in the garden!', 640, 250, 30, '#4a6b2a', 'center');
  text(ctx, `Year ${state.year - 1} is complete.`, 640, 300, 18, '#333', 'center', 'normal');
  text(ctx, `You planted ${state.totalPlanted} seeds and harvested ${state.totalHarvested} crops,`, 640, 330, 17, '#333', 'center', 'normal');
  text(ctx, `earning ${state.totalEarned} coins along the way.`, 640, 360, 17, '#333', 'center', 'normal');
  text(ctx, `Year ${state.year} begins — a fresh Spring awaits!`, 640, 400, 17, '#4a6b2a', 'center', 'normal');
  text(ctx, 'Click anywhere to keep gardening', 640, 480, 16, '#8a5a00', 'center');
}
