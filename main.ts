// main.ts — hands the entry in: copies game/ and screenshots/ from beside
// this file to the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library
// only. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Gate 5 fix: cpSync preserves source modes, so when the grader runs from a
// read-only repo copy the output tree lands read-only (files 444, dirs 555).
// A repeat run into the same out dir then fails with EACCES overwriting its
// own files. Make any existing destination tree writable BEFORE copying, so
// the repeat run can overwrite it. Never delete the output directory itself.
function makeWritable(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      makeWritable(p);
      chmodSync(p, 0o755);
    } else if (entry.isFile()) {
      chmodSync(p, 0o644);
    }
  }
  chmodSync(dir, 0o755);
}

mkdirSync(out, { recursive: true });
makeWritable(join(out, "game"));
makeWritable(join(out, "screenshots"));
if (existsSync(join(out, "dossier.json")))
  chmodSync(join(out, "dossier.json"), 0o644);
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots")))
  cpSync(join(here, "screenshots"), join(out, "screenshots"), {
    recursive: true,
  });
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
console.log(`Turkey Escape dossier written to ${join(out, "dossier.json")}`);
