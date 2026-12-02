// input.js — mouse and keyboard: move the cursor, pick tools, use them.
// One clear job: turn player gestures into game actions.

import { plotAt } from "./render.js";
import { COLS, ROWS } from "./state.js";

export const TOOLS = [
  { id: "hoe", key: "1", label: "Hoe", hint: "Till a bed" },
  { id: "can", key: "2", label: "Watering Can", hint: "Water a planted bed" },
  { id: "seeds", key: "3", label: "Seeds", hint: "Plant the chosen seed" },
  { id: "harvest", key: "4", label: "Harvest", hint: "Pick ripe crops" },
  { id: "shovel", key: "5", label: "Shovel", hint: "Clear weeds, smooth beds" },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || TOOLS[1];
}

// Wire up canvas + keyboard. `actions` is the set of callbacks main.js owns.
export function bindInput(canvas, actions) {
  const view = actions.view;

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener("mousemove", (event) => {
    const p = canvasPos(event);
    view.mouse = p;
    view.cursor = plotAt(p.x, p.y);
  });

  canvas.addEventListener("mouseleave", () => {
    view.mouse = null;
  });

  canvas.addEventListener("click", (event) => {
    const p = canvasPos(event);
    const hit = plotAt(p.x, p.y);
    if (hit) actions.useToolAt(hit.col, hit.row);
  });

  window.addEventListener("keydown", (event) => {
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    const key = event.key.toLowerCase();
    // Tool hotkeys 1-5
    const tool = TOOLS.find((t) => t.key === key);
    if (tool) {
      actions.selectTool(tool.id);
      event.preventDefault();
      return;
    }
    if (!view.cursor) view.cursor = { col: 0, row: 0 };
    if (key === "arrowleft" || key === "a") {
      view.cursor.col = Math.max(0, view.cursor.col - 1);
      event.preventDefault();
    } else if (key === "arrowright" || key === "d") {
      view.cursor.col = Math.min(COLS - 1, view.cursor.col + 1);
      event.preventDefault();
    } else if (key === "arrowup" || key === "w") {
      view.cursor.row = Math.max(0, view.cursor.row - 1);
      event.preventDefault();
    } else if (key === "arrowdown" || key === "s") {
      view.cursor.row = Math.min(ROWS - 1, view.cursor.row + 1);
      event.preventDefault();
    } else if (key === " " || key === "enter") {
      actions.useToolAt(view.cursor.col, view.cursor.row);
      event.preventDefault();
    } else if (key === "e") {
      actions.endDay();
    } else if (key === "m") {
      actions.toggleMute();
    } else if (key === "h") {
      actions.toggleHelp();
    }
  });
}
