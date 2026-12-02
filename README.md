# 🌻 Sunny Acres — a gardening game

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Shanumameyra/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Shanumameyra/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

An original gardening game built for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). It plays offline in a desktop browser from its own files — no network, no build step.

## How to play

Open `game/index.html` (or run `node serve.ts` and visit http://localhost:8080).

- **Hoe (1)** — till a grass bed. **Seeds (3)** — pick a seed from the pouch and plant it.
- **Watering Can (2)** — water a planted bed; crops only grow on wet soil.
- **Harvest (4)** — pick ripe, sparkling crops and sell them at the market.
- **Shovel (5)** — clear weeds and smooth beds back to grass.
- **End Day (E)** — sleep: crops grow overnight, soil dries, rain waters free.
- Mouse or keyboard (WASD / arrows + Space) both work. **M** mutes the music.

## The game

- **24 beds, 6 original crops** on different schedules: Ember Radish (2 days),
  Mooncarrot (3), Golden Corn (4), Ruby Tomato (4, fruits twice), Starberry (5),
  Cloud Pumpkin (6).
- **Four seasons, 10 days each**, with a calendar on screen. Every crop has a
  favourite season that doubles its price; winter grows everything slowly.
- **Soil moisture carries between days** — water today, growth tomorrow.
  Rainy days water every bed for free.
- **Weeds** sprout overnight on empty beds; the seed shop, a season coin goal,
  and a harvest basket keep the economy moving.
- All art is drawn in code and all sound is synthesized live with WebAudio.

## Layout

- `main.ts` — the entry program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, stdlib only).
- `game/` — the playable game: `index.html`, `style.css`, `src/crops.js`
  (crop data), `src/state.js` (rules), `src/render.js` (canvas art),
  `src/input.js` (controls), `src/audio.js` (synth sound), `src/shots.js`
  (screenshot staging), `src/main.js` (loop + HUD).
- `screenshots/` — real renders of the game (`?shot=1..4` stages each one).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
