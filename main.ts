// main.ts — Sunny Acres entry program (make.fun program/v1).
//
// Hands the game in: copies game/ and screenshots/ from this repository
// into the output directory and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library only.
//
// The repository is mounted read-only when graded, so this program never
// writes into its own directory: every write goes to the output directory
// (MAKEFUN_OUTPUT_DIR outside the grader, /output inside it), and every
// write is guarded so a read-only filesystem fails loudly instead of
// crashing halfway through a copy.

import { buildDossier } from "./vendor/makefun-game.ts";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  throw new Error("main.ts: " + message);
}

// Copy one tree, in sorted order, so two runs write the same bytes.
function copyTree(sourceDir: string, targetDir: string): void {
  let entries: string[];
  try {
    entries = readdirSync(sourceDir).sort();
  } catch (err) {
    fail("cannot read " + sourceDir + ": " + (err as Error).message);
  }
  for (const name of entries) {
    const source = join(sourceDir, name);
    const target = join(targetDir, name);
    let st;
    try {
      st = statSync(source);
    } catch (err) {
      fail("cannot stat " + source + ": " + (err as Error).message);
    }
    if (st.isDirectory()) {
      try {
        mkdirSync(target, { recursive: true });
      } catch (err) {
        fail("cannot create " + target + ": " + (err as Error).message);
      }
      copyTree(source, target);
    } else if (st.isFile()) {
      try {
        cpSync(source, target);
      } catch (err) {
        fail("cannot copy " + source + " to " + target + ": " + (err as Error).message);
      }
    }
    // Anything else (symlink, socket, ...) is skipped: the gate only
    // accepts plain files and directories.
  }
}

function main(): void {
  const gameDir = join(REPO_ROOT, "game");
  const shotsDir = join(REPO_ROOT, "screenshots");
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    fail("game/ is missing from the repository");
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    fail("screenshots/ is missing from the repository");
  }

  try {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  } catch (err) {
    fail("cannot create output directory " + OUTPUT_DIR + ": " + (err as Error).message);
  }

  // Clear the previous hand-in so stale files never survive a rebuild.
  for (const name of ["game", "screenshots", "dossier.json"]) {
    const target = join(OUTPUT_DIR, name);
    if (existsSync(target)) {
      try {
        rmSync(target, { recursive: true, force: true });
      } catch (err) {
        fail("cannot clear " + target + ": " + (err as Error).message);
      }
    }
  }

  try {
    mkdirSync(join(OUTPUT_DIR, "game"), { recursive: true });
    mkdirSync(join(OUTPUT_DIR, "screenshots"), { recursive: true });
  } catch (err) {
    fail("cannot create output trees: " + (err as Error).message);
  }

  copyTree(gameDir, join(OUTPUT_DIR, "game"));
  copyTree(shotsDir, join(OUTPUT_DIR, "screenshots"));

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  } catch (err) {
    fail("buildDossier refused the entry: " + (err as Error).message);
  }
  // The grader runs this program twice and requires identical bytes, so
  // build the dossier a second time here and refuse to hand in a dossier
  // that does not reproduce itself.
  let dossierAgain: Uint8Array;
  try {
    dossierAgain = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  } catch (err) {
    fail("second buildDossier refused the entry: " + (err as Error).message);
  }
  if (dossier.length !== dossierAgain.length || !dossier.every((b, i) => b === dossierAgain[i])) {
    fail("dossier is not deterministic across two builds");
  }
  try {
    writeFileSync(join(OUTPUT_DIR, "dossier.json"), dossier);
  } catch (err) {
    fail("cannot write dossier.json: " + (err as Error).message);
  }

  console.log("Sunny Acres handed in: game/, screenshots/ and dossier.json in " + OUTPUT_DIR);
}

main();
