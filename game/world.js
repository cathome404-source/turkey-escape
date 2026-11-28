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
    let kind = null;
    if (r < 0.30) {
      world.fences.push({ x, w: 26, h: cfg.FENCE_H });
      kind = "fence";
    } else if (r < 0.50) {
      world.puddles.push({ x, w: 90 + rnd() * 50 });
      kind = "puddle";
    } else if (r < 0.64) {
      world.haystacks.push({ x, w: 120 });
      kind = "hay";
    }
    // A cluster of corn near whatever was placed here — but past a
    // haystack, not on top of it: corn at a haystack's feet ends up
    // under the farmer's feet in the chase pose. Haystacks span
    // x±60, so the cluster starts at x+150 there.
    const clusterX = kind === "hay" ? x + 150 : x + 60;
    const n = 2 + TE.randInt(rnd, 0, 3);
    for (let i = 0; i < n; i++) {
      world.corn.push({ x: clusterX + i * 52, y: cfg.GROUND_Y - 30, taken: false });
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

  // No pickup on a haystack's feet (v3 nit): in the chase pose the
  // farmer stands at a haystack's centre and runs toward the turkey
  // ~200 px ahead, so any pickup in [hay.x - 40, hay.x + 260] ends
  // up under his feet in the shot. Move those cobs (and any feather
  // or egg there) to open ground before the haystack, nudging left
  // while another pickup is within 40 px — counts stay the same.
  const pickups = [
    ...world.corn.map((c) => ({ p: c, list: world.corn })),
    ...world.feathers.map((f) => ({ p: f, list: world.feathers })),
    ...world.eggs.map((e) => ({ p: e, list: world.eggs })),
  ];
  const clearOf = (x, self) => pickups.every((o) => o.p === self || Math.abs(o.p.x - x) >= 40);
  for (const h of world.haystacks) {
    let k = 0;
    for (const o of pickups) {
      if (o.p.x > h.x - 40 && o.p.x < h.x + 260) {
        let nx = h.x - 160 - k * 52;
        let nudges = 0;
        while (!clearOf(nx, o.p) && nudges < 8) { nx -= 52; nudges++; }
        o.p.x = nx;
        k++;
      }
    }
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
// (Rendering only — the kitchen interior spans farmEndX..kitchenEndX.)
TE.zoneAt = function (world, x) {
  if (x < world.farmEndX) return "farm";
  if (x < world.kitchenEndX) return "kitchen";
  return "forest";
};

// The four named zones (v3 C), by distance in metres. The kitchen
// band starts exactly where the kitchen really starts (FARM_END_M,
// 900 m — the "Kitchen Runner" mission uses the same point) and ends
// where the kitchen interior ends (KITCHEN_END_M, 1650 m); the
// forest-gate approach is the last 150 m. Taglines are our own.
// Returns { key, name, tag, startM, endM }.
TE.ZONES = [
  { key: "farmyard", name: "FARMYARD", tag: "the morning is young — run!", startM: 0, endM: 450 },
  { key: "barn", name: "BARN", tag: "the hay is high here!", startM: 450, endM: 900 },
  { key: "kitchen", name: "KITCHEN", tag: "hot ovens, sharp knives — keep moving!", startM: 900, endM: 1650 },
  { key: "forest", name: "FOREST GATE", tag: "freedom is just ahead!", startM: 1650, endM: 1800 },
];

TE.zoneInfo = function (distanceM) {
  for (const z of TE.ZONES) {
    if (distanceM < z.endM) return z;
  }
  return TE.ZONES[TE.ZONES.length - 1];
};
