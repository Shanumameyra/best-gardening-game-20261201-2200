// render.js — draws the whole garden on canvas: sky, beds, crops at every
// growth stage, the tool in hand, weather and particles. All art is drawn
// here with canvas shapes; there are no image files.

import { CROPS, growthStage, SEASONS } from "./crops.js";
import { COLS, ROWS } from "./state.js";

export const VIEW = { width: 880, height: 560 };
const PLOT_W = 128;
const PLOT_H = 104;
const GAP = 10;
const ORIGIN_X = 31;
const ORIGIN_Y = 92;

export function plotRect(col, row) {
  return {
    x: ORIGIN_X + col * (PLOT_W + GAP),
    y: ORIGIN_Y + row * (PLOT_H + GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

const SEASON_SKY = [
  ["#bfe8ff", "#e8f7d9"], // Spring
  ["#8fd4ff", "#fff3b0"], // Summer
  ["#ffc98a", "#ffe9c4"], // Autumn
  ["#cfe0f2", "#f2f6fb"], // Winter
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant, drawn at the centre of its plot, at its growth stage.
function drawCrop(ctx, crop, stage, cx, baseY, t) {
  const sway = Math.sin(t / 600 + cx * 0.05) * 2;
  if (stage === 0) {
    ctx.fillStyle = "#8a5a33";
    ctx.beginPath();
    ctx.ellipse(cx, baseY, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(cx - 3, baseY - 2, 2, 0, Math.PI * 2);
    ctx.arc(cx + 4, baseY - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const h = stage === 1 ? 14 : stage === 2 ? 26 : stage === 3 ? 36 : 44;
  const topY = baseY - h;
  // Stem
  ctx.strokeStyle = crop.leafColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h / 2, cx + sway, topY + 6);
  ctx.stroke();
  // Leaves
  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 5;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
    drawLeaf(ctx, cx + sway * 0.5, baseY - h * (0.35 + 0.45 * (i % 2) / 1), 16 + stage * 3, a, crop.leafColor);
  }
  if (stage === 3) {
    // Buds: small pale dots waiting to open.
    ctx.fillStyle = "#fff8d6";
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx + sway + (i - 1) * 9, topY + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (stage === 4) {
    drawFruit(ctx, crop, cx + sway, topY, baseY);
    // Ripe sparkle
    const tw = 0.5 + 0.5 * Math.sin(t / 240 + cx);
    ctx.fillStyle = "rgba(255,255,180," + (0.35 + 0.5 * tw) + ")";
    ctx.font = "14px sans-serif";
    ctx.fillText("✦", cx + 16, topY + 4);
  }
}

function drawFruit(ctx, crop, cx, topY, baseY) {
  ctx.fillStyle = crop.fruitColor;
  if (crop.id === "radish") {
    ctx.beginPath();
    ctx.arc(cx, baseY - 8, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.beginPath();
    ctx.arc(cx - 4, baseY - 12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === "carrot") {
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY - 14);
    ctx.lineTo(cx + 8, baseY - 14);
    ctx.lineTo(cx, baseY + 2);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === "corn") {
    ctx.fillStyle = "#7ec850";
    roundRect(ctx, cx - 9, topY - 6, 18, 26, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruitColor;
    ctx.beginPath();
    ctx.ellipse(cx, topY + 7, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === "tomato") {
    for (const [dx, dy] of [[-10, -4], [9, -8], [0, -14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.id === "berry") {
    for (const [dx, dy] of [[-11, -6], [10, -4], [-2, -16], [6, -16]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(cx + dx - 1.5, baseY + dy - 1.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruitColor;
    }
  } else if (crop.id === "pumpkin") {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 8, 20, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d35400";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY - 20);
    ctx.quadraticCurveTo(cx - 8, baseY - 2, cx - 8, baseY + 4);
    ctx.moveTo(cx + 8, baseY - 20);
    ctx.quadraticCurveTo(cx + 8, baseY - 2, cx + 8, baseY + 4);
    ctx.stroke();
  }
}

function drawWeed(ctx, cx, baseY, t) {
  ctx.strokeStyle = "#4c9a2a";
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t / 500 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(cx + i * 6, baseY);
    ctx.quadraticCurveTo(cx + i * 6 + sway, baseY - 14, cx + i * 7 + sway, baseY - 24);
    ctx.stroke();
  }
  ctx.fillStyle = "#7a4a21";
  ctx.font = "11px sans-serif";
  ctx.fillText("weed!", cx - 14, baseY - 30);
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Body
  ctx.fillStyle = "#3e8fd9";
  roundRect(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  // Spout
  ctx.strokeStyle = "#2f6fb0";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(26, -14);
  ctx.stroke();
  // Rose head
  ctx.fillStyle = "#2f6fb0";
  ctx.beginPath();
  ctx.arc(28, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle
  ctx.strokeStyle = "#2f6fb0";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, -1, 9, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawToolInHand(ctx, tool, x, y) {
  if (tool === "can") {
    drawWateringCan(ctx, x + 14, y - 6, 1);
  } else if (tool === "hoe") {
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 10);
    ctx.lineTo(x + 18, y - 16);
    ctx.stroke();
    ctx.fillStyle = "#b9c0c7";
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 16);
    ctx.lineTo(x + 30, y - 10);
    ctx.lineTo(x + 26, y - 2);
    ctx.lineTo(x + 14, y - 8);
    ctx.closePath();
    ctx.fill();
  } else if (tool === "shovel") {
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 10);
    ctx.lineTo(x + 16, y - 12);
    ctx.stroke();
    ctx.fillStyle = "#b9c0c7";
    ctx.beginPath();
    ctx.ellipse(x + 19, y - 16, 5, 8, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === "harvest") {
    ctx.font = "26px sans-serif";
    ctx.fillText("🧺", x + 2, y + 8);
  } else if (tool === "seeds") {
    ctx.fillStyle = "#f4e3b2";
    roundRect(ctx, x + 2, y - 14, 20, 26, 3);
    ctx.fill();
    ctx.strokeStyle = "#b98a2f";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#3f9e4d";
    ctx.font = "13px sans-serif";
    ctx.fillText("✿", x + 7, y + 4);
  }
}

export function drawGarden(ctx, state, view) {
  const t = view.time;
  const W = VIEW.width;
  const H = VIEW.height;
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, 120);
  const [skyTop, skyBot] = SEASON_SKY[state.season];
  sky.addColorStop(0, skyTop);
  sky.addColorStop(1, skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun
  const sunX = 800;
  const sunY = 42;
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,217,77,0.35)";
  ctx.beginPath();
  ctx.arc(sunX, sunY, 36 + Math.sin(t / 900) * 3, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (let i = 0; i < 3; i++) {
    const cx = ((t / 60 + i * 320) % (W + 200)) - 100;
    const cy = 30 + i * 22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, cy + 4, 26, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass
  ctx.fillStyle = state.season === 3 ? "#dfe9d8" : "#79c25e";
  ctx.fillRect(0, 76, W, H - 76);
  // Fence along the top of the lawn
  ctx.fillStyle = "#a9805a";
  ctx.fillRect(0, 76, W, 6);
  for (let x = 20; x < W; x += 46) {
    ctx.fillRect(x, 62, 8, 22);
  }
  // Season banner inside the garden
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  roundRect(ctx, 16, 10, 250, 34, 17);
  ctx.fill();
  ctx.fillStyle = "#33511f";
  ctx.font = "bold 15px sans-serif";
  ctx.fillText("🌻 " + SEASONS[state.season] + " — Day " + state.day + " of 10", 30, 32);

  // Beds
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const plot = state.plots[row * COLS + col];
      const r = plotRect(col, row);
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 16;
      if (!plot.tilled) {
        ctx.fillStyle = state.season === 3 ? "#cfdcc6" : "#6db356";
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        // Grass tufts
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const gx = r.x + 18 + i * 30;
          ctx.beginPath();
          ctx.moveTo(gx, r.y + r.h - 12);
          ctx.lineTo(gx + 3, r.y + r.h - 24);
          ctx.stroke();
        }
      } else {
        // Tilled soil, darker when wet
        ctx.fillStyle = plot.moisture === 2 ? "#5d3d24" : plot.moisture === 1 ? "#7a5230" : "#8a6238";
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.fill();
        // Furrows
        ctx.strokeStyle = "rgba(0,0,0,0.18)";
        ctx.lineWidth = 3;
        for (let fy = r.y + 22; fy < r.y + r.h - 8; fy += 20) {
          ctx.beginPath();
          ctx.moveTo(r.x + 10, fy);
          ctx.lineTo(r.x + r.w - 10, fy);
          ctx.stroke();
        }
        if (plot.moisture === 2) {
          ctx.fillStyle = "rgba(120,180,255,0.25)";
          roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
          ctx.fill();
        }
      }
      if (plot.weed) drawWeed(ctx, cx, baseY, t);
      else if (plot.crop) {
        const crop = CROPS[plot.crop];
        drawCrop(ctx, crop, growthStage(crop, plot.progress), cx, baseY, t);
      }
      // Cursor highlight
      if (view.cursor && view.cursor.col === col && view.cursor.row === row) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 3;
        roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,215,0,0.9)";
        ctx.lineWidth = 1.5;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
        ctx.stroke();
      }
    }
  }

  // Particles (water drops, sparkles, leaves)
  for (const p of view.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.type === "water") {
      ctx.fillStyle = "rgba(90,160,255," + a + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === "spark") {
      ctx.fillStyle = "rgba(255,230,120," + a + ")";
      ctx.font = "12px sans-serif";
      ctx.fillText("✦", p.x, p.y);
    } else {
      ctx.fillStyle = "rgba(120,200,90," + a + ")";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 4, 2.5, p.rot || 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Butterflies
  if (state.season !== 3) {
    for (let i = 0; i < 2; i++) {
      const bx = 150 + ((t / 28 + i * 380) % 650);
      const by = 120 + Math.sin(t / 700 + i * 2) * 18;
      const flap = Math.sin(t / 90 + i) * 0.6;
      ctx.fillStyle = i === 0 ? "#ff9ecf" : "#ffd23e";
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(flap * 0.3);
      ctx.beginPath();
      ctx.ellipse(-5, 0, 6, 4, -0.5 - flap, 0, Math.PI * 2);
      ctx.ellipse(5, 0, 6, 4, 0.5 + flap, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Winter snowflakes
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 24; i++) {
      const sx = (i * 137 + t / 40) % W;
      const sy = (i * 89 + t / 25) % H;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Tool in hand, following the mouse (or the keyboard cursor)
  if (view.mouse) {
    drawToolInHand(ctx, state.selectedTool, view.mouse.x, view.mouse.y);
  }
}
