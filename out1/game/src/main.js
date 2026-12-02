// main.js — the game's heartbeat: loop, HUD, tool actions, particles and
// the day/season flow. It wires crops, state, render, input and audio
// together and owns nothing else.

import { CROPS, CROP_ORDER, SEASONS, growthStage, sellPrice } from "./crops.js";
import {
  COLS,
  ROWS,
  DAYS_PER_SEASON,
  newGame,
  loadGame,
  saveGame,
  useHoe,
  useShovel,
  useCan,
  plantSeed,
  harvestPlot,
  buySeed,
  endDay,
  seasonName,
  weatherOf,
  cropList,
} from "./state.js";
import { drawGarden, plotRect, VIEW } from "./render.js";
import { bindInput, TOOLS, toolById } from "./input.js";
import { sfx, unlockAudio, toggleMute, startMusic, isMuted } from "./audio.js";
import { applyShotPreset, shotFromUrl } from "./shots.js";

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const state = loadGame() || newGame();
const shot = shotFromUrl();
if (shot) applyShotPreset(state, shot);

const view = {
  time: 0,
  cursor: { col: 2, row: 1 },
  mouse: null,
  particles: [],
};

// In a staged screenshot there is no real mouse, so park the pointer over
// the keyboard cursor's plot: the tool in hand (watering can, basket, ...)
// is drawn there and the screenshots show it.
if (shot) {
  view.mouse = { x: 31 + 2 * 138 + 64, y: 92 + 1 * 114 + 52 };
}

let helpOpen = false;

function burst(x, y, type, n, spread = 30) {
  for (let i = 0; i < n; i++) {
    view.particles.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * spread * 0.5,
      vx: (Math.random() - 0.5) * 0.6,
      vy: type === "water" ? 0.8 + Math.random() * 0.8 : -0.3 - Math.random() * 0.5,
      life: 40 + Math.random() * 30,
      maxLife: 70,
      type,
      rot: Math.random() * Math.PI,
    });
  }
}

function say(msg) {
  state.message = msg;
  state.messageAt = view.time;
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(say._t);
  say._t = setTimeout(() => el.classList.remove("show"), 2600);
}

function useToolAt(col, row) {
  unlockAudio();
  const plot = state.plots[row * COLS + col];
  const r = plotRect(col, row);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  let msg = null;
  if (state.selectedTool === "hoe") {
    msg = useHoe(state, plot);
    if (msg) {
      sfx.till();
      burst(cx, cy, "leaf", 6);
    }
  } else if (state.selectedTool === "can") {
    msg = useCan(state, plot);
    if (msg) {
      sfx.water();
      burst(cx, cy - 10, "water", 14);
    }
  } else if (state.selectedTool === "seeds") {
    msg = plantSeed(state, plot);
    if (msg && msg.startsWith("Planted")) {
      sfx.plant();
      burst(cx, cy, "spark", 6);
    }
  } else if (state.selectedTool === "harvest") {
    msg = harvestPlot(state, plot);
    if (msg && msg.startsWith("Harvested")) {
      sfx.harvest();
      sfx.coin();
      burst(cx, cy, "spark", 12);
    }
  } else if (state.selectedTool === "shovel") {
    msg = useShovel(state, plot);
    if (msg) {
      sfx.weed();
      burst(cx, cy, "leaf", 8);
    }
  }
  if (msg === null) {
    sfx.error();
    msg = "Nothing to do here with the " + toolById(state.selectedTool).label + ".";
  } else if (!msg.startsWith("Planted") && !msg.startsWith("Harvested") && !msg.startsWith("Watered") && !msg.startsWith("Tilled") && !msg.startsWith("Weed") && !msg.startsWith("Bed")) {
    sfx.error();
  }
  say(msg);
  refreshHud();
  saveGame(state);
}

function selectTool(id) {
  unlockAudio();
  state.selectedTool = id;
  refreshHud();
}

function endDayAction() {
  unlockAudio();
  const summary = endDay(state, Math.random);
  sfx.day();
  if (summary) {
    showSeasonSummary(summary);
  } else {
    say(
      weatherOf(state).rain
        ? "Rain fell overnight — every bed is soaked!"
        : "Day " + state.day + " of " + seasonName(state) + ". " + weatherOf(state).label + " skies."
    );
  }
  refreshHud();
  saveGame(state);
}

function showSeasonSummary(summary) {
  const modal = document.getElementById("season-modal");
  document.getElementById("summary-season").textContent = summary.season;
  document.getElementById("summary-earned").textContent = summary.earned + " coins";
  document.getElementById("summary-goal").textContent = summary.goal + " coins";
  document.getElementById("summary-verdict").textContent = summary.met
    ? "🎉 Goal met! The garden thrives."
    : "The goal slipped by — next season, bigger harvests.";
  modal.classList.add("show");
}

// --- HUD ---

function seedRow(crop) {
  const count = state.seeds[crop.id] || 0;
  const inSeason = state.season === crop.favouriteSeason;
  return (
    '<div class="seed-row' +
    (state.selectedSeed === crop.id ? " selected" : "") +
    '" data-seed="' +
    crop.id +
    '">' +
    '<span class="seed-dot" style="background:' +
    crop.fruitColor +
    '"></span>' +
    '<span class="seed-name">' +
    crop.name +
    (inSeason ? ' <span class="season-star" title="In season: double price!">★2x</span>' : "") +
    "</span>" +
    '<span class="seed-meta">' +
    crop.days +
    "d · " +
    crop.seedCost +
    "c</span>" +
    '<span class="seed-count">×' +
    count +
    "</span>" +
    '<button class="buy-btn" data-buy="' +
    crop.id +
    '" title="Buy 1 seed">+ Buy</button>' +
    "</div>"
  );
}

function refreshHud() {
  document.getElementById("coins").textContent = "🪙 " + state.coins;
  document.getElementById("season-label").textContent =
    "🌱 " + seasonName(state) + " · Day " + state.day + "/" + DAYS_PER_SEASON;
  document.getElementById("weather-label").textContent =
    weatherOf(state).icon + " " + weatherOf(state).label;
  const goalPct = Math.min(100, Math.round((state.earnedThisSeason / state.seasonGoal) * 100));
  document.getElementById("goal-fill").style.width = goalPct + "%";
  document.getElementById("goal-text").textContent =
    "Season goal: " + state.earnedThisSeason + " / " + state.seasonGoal + " coins";
  document.getElementById("seed-list").innerHTML = cropList().map(seedRow).join("");
  const harvestTotal = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  document.getElementById("harvest-list").innerHTML =
    cropList()
      .map(
        (crop) =>
          '<div class="harvest-row"><span class="seed-dot" style="background:' +
          crop.fruitColor +
          '"></span><span>' +
          crop.name +
          '</span><span class="seed-count">×' +
          (state.harvest[crop.id] || 0) +
          "</span></div>"
      )
      .join("") +
    '<div class="harvest-total">Total harvested: ' +
    harvestTotal +
    " · Earned: " +
    state.totalEarned +
    " coins</div>";
  // Calendar: 10 day cells, today highlighted, season name above.
  document.getElementById("calendar-season").textContent = seasonName(state);
  document.getElementById("calendar-days").innerHTML = Array.from(
    { length: DAYS_PER_SEASON },
    (_, i) =>
      '<span class="cal-day' +
      (i + 1 === state.day ? " today" : "") +
      (i + 1 < state.day ? " past" : "") +
      '">' +
      (i + 1) +
      "</span>"
  ).join("");
  // Toolbar
  document.getElementById("toolbar").innerHTML = TOOLS.map(
    (t) =>
      '<button class="tool-btn' +
      (state.selectedTool === t.id ? " selected" : "") +
      '" data-tool="' +
      t.id +
      '" title="' +
      t.hint +
      '"><span class="tool-key">' +
      t.key +
      '</span> ' +
      t.label +
      "</button>"
  ).join("");
  const sel = toolById(state.selectedTool);
  document.getElementById("tool-hint").textContent =
    sel.label +
    " — " +
    sel.hint +
    (state.selectedTool === "seeds" ? " (planting " + CROPS[state.selectedSeed].name + ")" : "");
  document.getElementById("mute-btn").textContent = isMuted() ? "🔇 Muted" : "🔊 Sound";
}

// --- DOM wiring ---

document.getElementById("toolbar").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-tool]");
  if (btn) selectTool(btn.dataset.tool);
});

document.getElementById("seed-list").addEventListener("click", (e) => {
  const buy = e.target.closest("[data-buy]");
  if (buy) {
    unlockAudio();
    const msg = buySeed(state, buy.dataset.buy);
    if (msg.startsWith("Bought")) sfx.coin();
    else sfx.error();
    say(msg);
    refreshHud();
    saveGame(state);
    return;
  }
  const row = e.target.closest("[data-seed]");
  if (row) {
    state.selectedSeed = row.dataset.seed;
    state.selectedTool = "seeds";
    refreshHud();
  }
});

document.getElementById("end-day-btn").addEventListener("click", endDayAction);
document.getElementById("mute-btn").addEventListener("click", () => {
  unlockAudio();
  toggleMute();
  refreshHud();
});
document.getElementById("help-btn").addEventListener("click", () => {
  helpOpen = !helpOpen;
  document.getElementById("help-panel").classList.toggle("show", helpOpen);
});
document.getElementById("close-summary").addEventListener("click", () => {
  document.getElementById("season-modal").classList.remove("show");
  say("Welcome to " + seasonName(state) + "! New goal: " + state.seasonGoal + " coins.");
});
document.getElementById("new-game-btn").addEventListener("click", () => {
  const fresh = newGame();
  Object.assign(state, fresh);
  try {
    localStorage.removeItem("sunny-acres-save-v1");
  } catch (err) {}
  refreshHud();
  say("A fresh garden! Till a bed and plant something.");
});

// --- Loop ---

bindInput(canvas, {
  view,
  useToolAt,
  selectTool,
  endDay: endDayAction,
  toggleMute: () => {
    toggleMute();
    refreshHud();
  },
  toggleHelp: () => {
    helpOpen = !helpOpen;
    document.getElementById("help-panel").classList.toggle("show", helpOpen);
  },
});

function frame(now) {
  view.time = now;
  for (const p of view.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 1;
  }
  view.particles = view.particles.filter((p) => p.life > 0);
  drawGarden(ctx, state, view);
  requestAnimationFrame(frame);
}

refreshHud();
if (!shot) {
  say("Welcome to Sunny Acres! Till a bed, plant a seed, water it daily.");
  startMusic();
}
requestAnimationFrame(frame);

// Test / playtest hook: the real game state, exposed for automation.
window.SunnyAcres = { state, view, useToolAt, selectTool, endDayAction, CROPS, growthStage, sellPrice };
