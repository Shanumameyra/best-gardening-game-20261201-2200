// shots.js — screenshot staging: deterministic garden states chosen by
// ?shot=1..4 in the URL, so the screenshots are real renders of this code
// showing the game at its best. Each preset sets season, day, weather,
// coins, seeds, harvest and every plot by hand — no randomness.

import { CROPS } from "./crops.js";

// Fill a plot: tilled, crop at a growth fraction, moisture 0..2, weed?
function setPlot(state, col, row, cropId, fraction, moisture, weed = false) {
  const plot = state.plots[row * 6 + col];
  plot.tilled = true;
  plot.moisture = moisture;
  plot.weed = weed;
  if (cropId) {
    plot.crop = cropId;
    plot.progress = CROPS[cropId].days * fraction;
    plot.regrown = false;
  } else {
    plot.crop = null;
    plot.progress = 0;
  }
}

const SHOT1 = [
  // Spring morning, beds at every stage, watering can in hand.
  ["radish", 1.0], ["carrot", 0.66], ["corn", 0.5], ["tomato", 0.75], ["berry", 0.4], ["pumpkin", 0.33],
  ["carrot", 1.0], ["radish", 0.5], ["tomato", 1.0], ["corn", 0.25], ["pumpkin", 0.66], ["berry", 0.8],
  ["corn", 0.75], ["berry", 1.0], ["radish", 0.25], ["pumpkin", 0.5], ["carrot", 0.33], ["tomato", 0.5],
  ["tomato", 0.25], ["pumpkin", 1.0], ["berry", 0.6], ["radish", 0.75], ["corn", 1.0], ["carrot", 0.5],
];

const SHOT3 = [
  // Autumn harvest day: most beds ripe and ready.
  ["pumpkin", 1.0], ["tomato", 1.0], ["corn", 1.0], ["berry", 1.0], ["carrot", 1.0], ["radish", 1.0],
  ["tomato", 1.0], ["pumpkin", 1.0], ["carrot", 1.0], ["corn", 1.0], ["radish", 1.0], ["berry", 1.0],
  ["corn", 0.9], ["berry", 1.0], ["pumpkin", 1.0], ["tomato", 1.0], ["radish", 1.0], ["carrot", 1.0],
  ["carrot", 1.0], ["radish", 1.0], ["tomato", 0.9], ["pumpkin", 1.0], ["berry", 1.0], ["corn", 1.0],
];

const SHOT4 = [
  // Winter morning: hardy beds under frost, a few ripe holdouts.
  ["carrot", 1.0], ["radish", 0.5], ["corn", 0.75], ["tomato", 0.5], ["berry", 0.25], ["pumpkin", 1.0],
  ["radish", 0.75], ["carrot", 0.5], ["tomato", 1.0], ["corn", 0.5], ["pumpkin", 0.75], ["berry", 0.5],
  ["corn", 0.25], ["berry", 0.75], ["radish", 1.0], ["pumpkin", 0.5], ["carrot", 0.75], ["tomato", 0.25],
  ["tomato", 0.5], ["pumpkin", 0.75], ["berry", 1.0], ["radish", 0.5], ["corn", 1.0], ["carrot", 0.25],
];

export function applyShotPreset(state, shot) {
  const layout = shot === 3 ? SHOT3 : shot === 4 ? SHOT4 : SHOT1;
  if (shot === 1) {
    state.season = 0; // Spring
    state.day = 3;
    state.weather = "sunny";
    state.coins = 86;
    state.earnedThisSeason = 86;
    state.selectedTool = "can";
    state.selectedSeed = "radish";
    state.seeds = { radish: 4, carrot: 3, corn: 2, tomato: 2, berry: 1, pumpkin: 1 };
    state.harvest = { radish: 2, carrot: 1, corn: 0, tomato: 0, berry: 0, pumpkin: 0 };
  } else if (shot === 2) {
    // Summer afternoon, mid-watering: reuse the spring layout at summer
    // growth with the can in hand and wet soil everywhere.
    state.season = 1; // Summer
    state.day = 5;
    state.weather = "sunny";
    state.coins = 142;
    state.earnedThisSeason = 142;
    state.selectedTool = "can";
    state.selectedSeed = "corn";
    state.seeds = { radish: 2, carrot: 2, corn: 3, tomato: 2, berry: 1, pumpkin: 1 };
    state.harvest = { radish: 4, carrot: 3, corn: 2, tomato: 1, berry: 0, pumpkin: 0 };
  } else if (shot === 3) {
    state.season = 2; // Autumn
    state.day = 8;
    state.weather = "cloudy";
    state.coins = 248;
    state.earnedThisSeason = 248;
    state.selectedTool = "harvest";
    state.selectedSeed = "pumpkin";
    state.seeds = { radish: 1, carrot: 1, corn: 1, tomato: 1, berry: 1, pumpkin: 2 };
    state.harvest = { radish: 6, carrot: 5, corn: 4, tomato: 3, berry: 2, pumpkin: 2 };
  } else {
    state.season = 3; // Winter
    state.day = 2;
    state.weather = "cloudy";
    state.coins = 310;
    state.earnedThisSeason = 96;
    state.selectedTool = "seeds";
    state.selectedSeed = "carrot";
    state.seeds = { radish: 3, carrot: 4, corn: 2, tomato: 1, berry: 1, pumpkin: 1 };
    state.harvest = { radish: 8, carrot: 6, corn: 5, tomato: 4, berry: 3, pumpkin: 2 };
  }
  layout.forEach(([cropId, fraction], i) => {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const moisture = shot === 2 ? 2 : (i % 3 === 0 ? 2 : i % 3 === 1 ? 1 : 0);
    setPlot(state, col, row, cropId, fraction, moisture);
  });
  // One weedy bed in shot 1 to show the shovel's job; one empty tilled bed
  // in shot 4 to show the hoe's job.
  if (shot === 1) {
    const w = state.plots[3 * 6 + 5];
    w.crop = null;
    w.weed = true;
    w.moisture = 0;
  }
  if (shot === 4) {
    const e = state.plots[0 * 6 + 4];
    e.crop = null;
    e.progress = 0;
    e.moisture = 1;
  }
  state.totalEarned = state.coins;
  state.totalHarvested = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  state.message = "";
}

export function shotFromUrl() {
  try {
    const n = Number(new URLSearchParams(window.location.search).get("shot"));
    return n >= 1 && n <= 4 ? n : 0;
  } catch (err) {
    return 0;
  }
}
