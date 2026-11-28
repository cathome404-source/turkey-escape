// main.ts — hands the entry in: copies game/ and screenshots/ from this
// repository to the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22, standard library
// only. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp("game", join(out, "game"), { recursive: true });
await cp("screenshots", join(out, "screenshots"), { recursive: true });
await writeFile(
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
