// Sunnybrook Hollow — crop and season definitions.
// Every crop is an original invention: its own name, look, schedule and payoff.
// Grow time is counted in days; a crop only grows on a day it was watered.

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', bonus: 'dewberry', blurb: 'Gentle rain — Dewberries thrive.' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', bonus: 'sunpetal', blurb: 'Long sunny days — Sunpetals thrive.' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#f7c98b', bonus: 'corn', blurb: 'Golden harvest light — Golden Corn thrives.' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#d7e9f5', bonus: 'frostmelon', blurb: 'Crisp frost — Frost Melons thrive.' },
];

export const DAYS_PER_SEASON = 7;
export const SEASON_COUNT = SEASONS.length;

export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', seedCost: 5, sellPrice: 12, growDays: 2, yield: 2,
    season: 'summer', seedColor: '#8a5a2b', sprout: '#6abe30', bloom: '#ffd21f', petal: '#ff9d00',
    desc: 'Fast and sunny. 2 days, sells 12c.',
  },
  dewberry: {
    id: 'dewberry', name: 'Dewberry', seedCost: 8, sellPrice: 22, growDays: 3, yield: 2,
    season: 'spring', seedColor: '#5b3a6e', sprout: '#4da64d', bloom: '#b678e8', petal: '#7b3fb0',
    desc: 'Sweet spring berries. 3 days, sells 22c.',
  },
  pepper: {
    id: 'pepper', name: 'Ember Pepper', seedCost: 12, sellPrice: 34, growDays: 4, yield: 2,
    season: 'summer', seedColor: '#7a1f1f', sprout: '#3f9e4d', bloom: '#e8442e', petal: '#ff6b35',
    desc: 'Slow heat, big payoff. 4 days, sells 34c.',
  },
  turnip: {
    id: 'turnip', name: 'Moon Turnip', seedCost: 10, sellPrice: 26, growDays: 3, yield: 3,
    season: 'autumn', seedColor: '#e8e0f0', sprout: '#5fae5f', bloom: '#e9e4f5', petal: '#b9a7d9',
    desc: 'Grows under autumn moons. 3 days, yields 3.',
  },
  corn: {
    id: 'corn', name: 'Golden Corn', seedCost: 15, sellPrice: 45, growDays: 5, yield: 2,
    season: 'autumn', seedColor: '#c9a227', sprout: '#4da64d', bloom: '#f7d154', petal: '#e8b400',
    desc: 'Tall and golden. 5 days, sells 45c.',
  },
  frostmelon: {
    id: 'frostmelon', name: 'Frost Melon', seedCost: 20, sellPrice: 65, growDays: 6, yield: 2,
    season: 'winter', seedColor: '#2e6b6b', sprout: '#6fae8f', bloom: '#9fe8d4', petal: '#4fc9a8',
    desc: 'The winter prize. 6 days, sells 65c.',
  },
};

export const CROP_ORDER = ['sunpetal', 'dewberry', 'pepper', 'turnip', 'corn', 'frostmelon'];

/** The crop the current season favours: +1 yield and +50% sell price. */
export function seasonBonusCrop(seasonId) {
  const season = SEASONS.find((s) => s.id === seasonId);
  return season ? season.bonus : null;
}

/** True when the crop is the one the given season favours. */
export function isBonusCrop(cropId, seasonId) {
  return seasonBonusCrop(seasonId) === cropId;
}

/** Sell price of one harvested crop, with the season bonus applied. */
export function sellPriceOf(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  return seasonBonusCrop(seasonId) === cropId ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

/** Yield of one harvest, with the season bonus applied. */
export function yieldOf(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  return seasonBonusCrop(seasonId) === cropId ? crop.yield + 1 : crop.yield;
}
