// state.js — the garden's state: plots, soil, calendar, weather and coins.
// One clear job: hold the truth of the game and the rules that change it.

import { CROPS, CROP_ORDER, SEASONS, growthRate, sellPrice } from "./crops.js";

export const COLS = 6;
export const ROWS = 4;
export const DAYS_PER_SEASON = 10;

export const WEATHERS = {
  sunny: { label: "Sunny", icon: "☀", rain: false },
  cloudy: { label: "Cloudy", icon: "☁", rain: false },
  rainy: { label: "Rainy", icon: "🌧", rain: true },
};

export function newPlot() {
  return {
    tilled: false,
    moisture: 0, // 0 dry, 1 damp, 2 wet
    crop: null, // crop id or null
    progress: 0, // days of growth banked
    weed: false,
    regrown: false, // tomato second harvest already taken
  };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(newPlot());
  return {
    season: 0, // 0 Spring
    day: 1, // 1..DAYS_PER_SEASON
    weather: "sunny",
    coins: 40,
    earnedThisSeason: 0,
    seasonGoal: 150,
    totalEarned: 0,
    totalHarvested: 0,
    seeds: { radish: 3, carrot: 2, corn: 1, tomato: 0, berry: 0, pumpkin: 0 },
    harvest: { radish: 0, carrot: 0, corn: 0, tomato: 0, berry: 0, pumpkin: 0 },
    plots,
    selectedTool: "can",
    selectedSeed: "radish",
    dayCount: 1,
    message: "",
    messageAt: 0,
    seasonSummary: null, // { season, earned, goal, met } shown at season end
    startedAt: Date.now(),
  };
}

export function seasonName(state) {
  return SEASONS[state.season];
}

export function weatherOf(state) {
  return WEATHERS[state.weather];
}

// Roll tomorrow's weather. Rain is rarer; a rainy day waters every plot.
export function rollWeather(random) {
  const r = random();
  if (r < 0.15) return "rainy";
  if (r < 0.4) return "cloudy";
  return "sunny";
}

// --- Tool actions (each returns a short feedback string or null) ---

export function useHoe(state, plot) {
  if (plot.crop || plot.weed) return null;
  if (plot.tilled) return null;
  plot.tilled = true;
  return "Tilled a fresh bed.";
}

export function useShovel(state, plot) {
  if (plot.weed) {
    plot.weed = false;
    return "Weed cleared.";
  }
  if (plot.crop) return null;
  if (plot.tilled) {
    plot.tilled = false;
    plot.moisture = 0;
    return "Bed smoothed back to grass.";
  }
  return null;
}

export function useCan(state, plot) {
  if (!plot.tilled || plot.crop === null) return null;
  if (plot.moisture >= 2) return null;
  plot.moisture = 2;
  return "Watered.";
}

export function plantSeed(state, plot) {
  const cropId = state.selectedSeed;
  if (!plot.tilled || plot.crop !== null || plot.weed) return null;
  if ((state.seeds[cropId] || 0) <= 0) return "No " + CROPS[cropId].name + " seeds left — buy more.";
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.progress = 0;
  plot.regrown = false;
  return "Planted " + CROPS[cropId].name + ".";
}

export function harvestPlot(state, plot) {
  if (!plot.crop) return null;
  const crop = CROPS[plot.crop];
  if (plot.progress < crop.days) return "Not ripe yet — give it more days.";
  const price = sellPrice(crop, state.season);
  state.coins += price;
  state.totalEarned += price;
  state.earnedThisSeason += price;
  state.totalHarvested += 1;
  state.harvest[plot.crop] = (state.harvest[plot.crop] || 0) + 1;
  let msg = "Harvested " + crop.name + " +" + price + " coins.";
  if (crop.regrows && !plot.regrown) {
    // A tomato fruits a second time: back to budding, one more harvest.
    plot.progress = crop.days * 0.6;
    plot.regrown = true;
    msg += " It will fruit again!";
  } else {
    plot.crop = null;
    plot.progress = 0;
    plot.regrown = false;
  }
  return msg;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) return "Not enough coins for " + crop.name + " seeds.";
  state.coins -= crop.seedCost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return "Bought 1 " + crop.name + " seed.";
}

// --- The overnight step: growth, soil, weeds, weather, seasons ---

export function endDay(state, random) {
  for (const plot of state.plots) {
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      if (plot.moisture > 0) {
        plot.progress = Math.min(crop.days, plot.progress + growthRate(crop, state.season));
      }
    }
    // Soil dries by one step each night; rain re-wets everything.
    if (state.weather === "rainy") {
      if (plot.tilled) plot.moisture = 2;
    } else {
      plot.moisture = Math.max(0, plot.moisture - 1);
    }
    // A weed may sprout on a tilled, empty bed.
    if (plot.tilled && !plot.crop && !plot.weed && random() < 0.08) {
      plot.weed = true;
    }
  }

  let summary = null;
  state.day += 1;
  state.dayCount += 1;
  if (state.day > DAYS_PER_SEASON) {
    summary = {
      season: SEASONS[state.season],
      earned: state.earnedThisSeason,
      goal: state.seasonGoal,
      met: state.earnedThisSeason >= state.seasonGoal,
    };
    state.season = (state.season + 1) % SEASONS.length;
    state.day = 1;
    state.earnedThisSeason = 0;
    state.seasonGoal = Math.round(state.seasonGoal * 1.4);
  }
  state.weather = rollWeather(random);
  state.seasonSummary = summary;
  return summary;
}

// --- Saving (guarded: the game must play even when storage is unavailable) ---

const SAVE_KEY = "sunny-acres-save-v1";

export function saveGame(state) {
  try {
    const copy = { ...state, message: "", seasonSummary: null };
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch (err) {
    // Storage unavailable (private mode, read-only host): keep playing.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots) || data.plots.length !== COLS * ROWS) return null;
    const fresh = newGame();
    return { ...fresh, ...data, message: "", seasonSummary: null };
  } catch (err) {
    return null;
  }
}

export function cropList() {
  return CROP_ORDER.map((id) => CROPS[id]);
}
