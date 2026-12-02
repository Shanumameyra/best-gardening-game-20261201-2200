// crops.js — every crop Sunny Acres can grow: its schedule, price and season.
// Each crop is an original Sunny Acres variety with its own look and timing.

export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"];

export const CROPS = {
  radish: {
    id: "radish",
    name: "Ember Radish",
    days: 2,
    seedCost: 3,
    sellPrice: 8,
    favouriteSeason: 0, // Spring
    sproutColor: "#7bc96f",
    leafColor: "#3f9e4d",
    fruitColor: "#e4574f",
    blurb: "Fast and fiery. Ready in 2 days.",
  },
  carrot: {
    id: "carrot",
    name: "Mooncarrot",
    days: 3,
    seedCost: 5,
    sellPrice: 14,
    favouriteSeason: 2, // Autumn
    sproutColor: "#8fd07a",
    leafColor: "#2f8f3e",
    fruitColor: "#ff8c2e",
    blurb: "Sweetest after a cool night. 3 days.",
  },
  corn: {
    id: "corn",
    name: "Golden Corn",
    days: 4,
    seedCost: 8,
    sellPrice: 22,
    favouriteSeason: 1, // Summer
    sproutColor: "#9ad67f",
    leafColor: "#3a9e4d",
    fruitColor: "#ffd23e",
    blurb: "Tall, sunny and proud. 4 days.",
  },
  tomato: {
    id: "tomato",
    name: "Ruby Tomato",
    days: 4,
    seedCost: 10,
    sellPrice: 18,
    favouriteSeason: 1, // Summer
    regrows: true, // one bonus harvest after the first
    sproutColor: "#86cf6e",
    leafColor: "#2e7d32",
    fruitColor: "#e5382e",
    blurb: "Pick it once and it fruits again. 4 days.",
  },
  berry: {
    id: "berry",
    name: "Starberry",
    days: 5,
    seedCost: 14,
    sellPrice: 34,
    favouriteSeason: 0, // Spring
    sproutColor: "#7cc46a",
    leafColor: "#357a38",
    fruitColor: "#b04df0",
    blurb: "Star-shaped berries, worth the wait. 5 days.",
  },
  pumpkin: {
    id: "pumpkin",
    name: "Cloud Pumpkin",
    days: 6,
    seedCost: 18,
    sellPrice: 48,
    favouriteSeason: 2, // Autumn
    sproutColor: "#8fce72",
    leafColor: "#2f7d33",
    fruitColor: "#ff7a1a",
    blurb: "The big one. Six days of patience.",
  },
};

export const CROP_ORDER = ["radish", "carrot", "corn", "tomato", "berry", "pumpkin"];

// Growth stage of a crop from its progress (0..days): 0 seed, 1 sprout,
// 2 growing, 3 budding, 4 mature and ready to pick.
export function growthStage(crop, progress) {
  if (progress >= crop.days) return 4;
  const f = progress / crop.days;
  if (f < 0.25) return 0;
  if (f < 0.5) return 1;
  if (f < 0.75) return 2;
  return 3;
}

// A crop grows at full speed in its favourite season, half speed otherwise,
// and winter halves everything again.
export function growthRate(crop, seasonIndex) {
  let rate = seasonIndex === crop.favouriteSeason ? 1 : 0.5;
  if (seasonIndex === 3) rate *= 0.5; // Winter frost
  return rate;
}

// Sell price, doubled when the crop is in its favourite season.
export function sellPrice(crop, seasonIndex) {
  return crop.sellPrice * (seasonIndex === crop.favouriteSeason ? 2 : 1);
}
