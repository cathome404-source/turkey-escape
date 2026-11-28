// world.js — builds the course from a seed: fences, puddles, haystacks,
// corn, ovens and swinging knives, laid out along the run from the
// farmyard (open ground) through the kitchen (narrower, hotter) to the
// forest gate. Deterministic: same seed, same course.
var TE = window.TE || (window.TE = {});

TE.buildWorld = function (seed) {
  const cfg = TE.config;
  const rnd = TE.mulberry32(seed);
  // Pickup variety (v3 E) rolls on its own stream so the v2 course
  // layout (fences, haystacks, corn) stays exactly where it was.
  const prnd = TE.mulberry32((seed + 777) >>> 0);
  const px = (m) => m * cfg.PX_PER_M;
  const world = {
    seed,
    gateX: px(cfg.TOTAL_M),
    farmEndX: px(cfg.FARM_END_M),
    kitchenEndX: px(cfg.KITCHEN_END_M),
    fences: [],
    puddles: [],
    haystacks: [],
    corn: [],
    feathers: [],   // v3 E: golden, +50, float higher than corn
    eggs: [],       // v3 E: golden egg, rare, +1 life (cap 3)
    ovens: [],
    knives: [],
    clouds: [],
    trees: [],
  };

  // Scenery: clouds and trees dotted along the whole course.
  for (let i = 0; i < 26; i++) {
    world.clouds.push({ x: rnd() * world.gateX, y: 40 + rnd() * 120, s: 0.6 + rnd() * 0.9 });
  }
  for (let i = 0; i < 40; i++) {
    world.trees.push({ x: rnd() * world.gateX, s: 0.7 + rnd() * 0.8 });
  }

  // Farmyard: fences to jump, puddles to wade, haystacks to hide by,
  // corn scattered in little clusters.
  let x = 1000;
  while (x < world.farmEndX - 500) {
    const r = rnd();
    if (r < 0.30) {
      world.fences.push({ x, w: 26, h: cfg.FENCE_H });
    } else if (r < 0.50) {
      world.puddles.push({ x, w: 90 + rnd() * 50 });
    } else if (r < 0.64) {
      world.haystacks.push({ x, w: 120 });
    }
    // A cluster of corn near whatever was placed here.
    const n = 2 + TE.randInt(rnd, 0, 3);
    for (let i = 0; i < n; i++) {
      world.corn.push({ x: x + 60 + i * 52, y: cfg.GROUND_Y - 30, taken: false });
    }
    // Pickup variety (v3 E): a feather is uncommon, a golden egg rare.
    // Feathers float higher than corn (y -70 vs -30).
    const pr = prnd();
    if (pr < 0.16) {
      world.feathers.push({ x: x + 120, y: cfg.GROUND_Y - 70, taken: false });
    } else if (pr < 0.22) {
      world.eggs.push({ x: x + 120, y: cfg.GROUND_Y - 30, taken: false });
    }
    x += 300 + rnd() * 320;
  }
  // A few haystacks and corn near the start so the player learns them early.
  world.haystacks.push({ x: 700, w: 120 });
  world.corn.push({ x: 520, y: cfg.GROUND_Y - 30, taken: false });
  world.corn.push({ x: 572, y: cfg.GROUND_Y - 30, taken: false });

  // Kitchen: two glowing ovens on the floor and three knives swinging
  // from the ceiling, with corn tucked between them as bait.
  const kStart = world.farmEndX + 250;
  const kEnd = world.kitchenEndX - 250;
  world.ovens.push({ x: kStart + 350, w: 170, h: 185 });
  world.ovens.push({ x: kStart + 1150, w: 170, h: 185 });
  const knifeXs = [kStart + 120, kStart + 750, kStart + 1450];
  knifeXs.forEach((kx, i) => {
    world.knives.push({
      x: kx, pivotY: 150, len: 210,
      phase: i * 1.9, speed: 1.5 + i * 0.22, amp: 0.62,
    });
  });
  for (let cx = kStart + 60; cx < kEnd; cx += 260) {
    world.corn.push({ x: cx, y: cfg.GROUND_Y - 30, taken: false });
    const pr = prnd();
    if (pr < 0.15) {
      world.feathers.push({ x: cx + 130, y: cfg.GROUND_Y - 70, taken: false });
    } else if (pr < 0.22) {
      world.eggs.push({ x: cx + 130, y: cfg.GROUND_Y - 30, taken: false });
    }
  }

  // Guarantee a minimum so the variety is always there to find:
  // at least 4 feathers and 2 golden eggs on the course.
  const featherXs = [2600, 5200, 9000, 12500];
  for (const fx of featherXs) {
    if (world.feathers.length >= 4) break;
    if (!world.feathers.some((f) => Math.abs(f.x - fx) < 200)) {
      world.feathers.push({ x: fx, y: cfg.GROUND_Y - 70, taken: false });
    }
  }
  const eggXs = [4200, 10500];
  for (const ex of eggXs) {
    if (world.eggs.length >= 2) break;
    if (!world.eggs.some((e) => Math.abs(e.x - ex) < 200)) {
      world.eggs.push({ x: ex, y: cfg.GROUND_Y - 30, taken: false });
    }
  }

  // A last line of corn on the forest approach, leading to the gate.
  for (let i = 0; i < 5; i++) {
    world.corn.push({ x: world.kitchenEndX + 200 + i * 60, y: cfg.GROUND_Y - 30, taken: false });
  }
  return world;
};

// The haystack nearest the turkey within range, or null.
TE.nearHaystack = function (turkey, world, range) {
  let best = null;
  let bestD = range === undefined ? TE.config.HIDE_RANGE : range;
  for (const h of world.haystacks) {
    const d = Math.abs(h.x - turkey.x);
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  return best;
};

// Which zone is a world x in: 'farm', 'kitchen' or 'forest'?
TE.zoneAt = function (world, x) {
  if (x < world.farmEndX) return "farm";
  if (x < world.kitchenEndX) return "kitchen";
  return "forest";
};
