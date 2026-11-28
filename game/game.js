// game.js — the game itself: states (title / playing / escaped /
// caught), the main loop, collisions, the camera, the near-miss
// slow-motion, and the debug hooks the screenshot session uses.
var TE = window.TE || (window.TE = {});

TE.game = (function () {
  const cfg = TE.config;

  function create(canvas) {
    const ctx = canvas.getContext("2d");
    const g = {
      canvas,
      ctx,
      state: "title",       // title | playing | escaped | caught
      world: TE.buildWorld(cfg.SEED),
      turkey: TE.newTurkey(),
      farmer: TE.newFarmer(150),
      camX: 0,
      time: 0,              // total seconds, drives knife swings
      slowmo: 0,            // seconds of slow motion left
      slowmoUsed: false,    // one slow moment per close approach
      finalScore: 0,
      deathCause: null,     // null | "caught" | "oven"
      sizzleAcc: 0,         // timer for the oven sizzle repeat
      lastTime: 0,
      stepAcc: 0,
      redFlash: 0,          // seconds of red vignette left after a hit
    };
    return g;
  }

  function reset(g) {
    g.world = TE.buildWorld(cfg.SEED);
    g.turkey = TE.newTurkey();
    g.farmer = TE.newFarmer(g.turkey.x);
    g.camX = 0;
    g.time = 0;
    g.slowmo = 0;
    g.slowmoUsed = false;
    g.finalScore = 0;
    g.deathCause = null;
    g.sizzleAcc = 0;
    g.redFlash = 0;
  }

  function startRun(g) {
    reset(g);
    g.state = "playing";
    TE.audio.unlock();
    TE.audio.gobble();
  }

  function endRun(g, won, cause) {
    if (g.state !== "playing") return;
    g.state = won ? "escaped" : "caught";
    g.finalScore = TE.turkeyScore(g.turkey);
    g.deathCause = won ? null : (cause || "caught");
    if (won) TE.audio.jingle();
    else TE.audio.caughtSting();
  }

  function hitTurkey(g) {
    const alive = TE.turkeyHit(g.turkey);
    g.redFlash = 0.45;
    // Shove the farmer back so the turkey gets a burst of room.
    g.farmer.x = g.turkey.x - TE.config.FARMER_START_GAP;
    if (!alive) endRun(g, false);
  }

  function updatePlaying(g, dt) {
    const input = TE.input;
    const t = g.turkey;

    if (input.wasPressed("mute")) TE.audio.toggleMute();

    TE.turkeyUpdate(t, dt, input, g.world, g.farmer);
    TE.farmerUpdate(g.farmer, dt, t, g.world);

    // The farmer just started a chase: spotted sting + warning icon.
    if (g.farmer.justStartedChase) {
      g.farmer.justStartedChase = false;
      g.redFlash = Math.max(g.redFlash, 0.25);
      TE.audio.alarm();
    }

    // Sizzle while close to a hot oven.
    let nearOven = false;
    for (const o of g.world.ovens) {
      if (Math.abs(o.x - t.x) < cfg.SIZZLE_DIST) nearOven = true;
    }
    if (nearOven) {
      g.sizzleAcc += dt;
      if (g.sizzleAcc > 0.45) {
        g.sizzleAcc = 0;
        TE.audio.sizzle();
      }
    } else {
      g.sizzleAcc = 0;
    }

    // Footsteps while running on the ground.
    if (t.grounded) {
      g.stepAcc += dt * (input.held("right") ? 1.4 : 1);
      if (g.stepAcc > 0.34) {
        g.stepAcc = 0;
        TE.audio.step();
      }
    }

    // Fences block, puddles slow.
    TE.hazards.checkFences(t, g.world);
    TE.hazards.checkPuddles(t, g.world);

    // Corn.
    const got = TE.hazards.checkCorn(t, g.world);
    if (got > 0) {
      t.corn += got;
      TE.audio.pickup();
    }

    // The oven mouth is instant death — no life lost, the run ends.
    // It ignores invulnerability: falling in is falling in.
    if (TE.hazards.checkOvenMouth(t, g.world)) {
      endRun(g, false, "oven");
      return;
    }
    // Oven sides and knives cost a life (only while not invulnerable).
    if (t.invuln <= 0) {
      if (TE.hazards.checkOvens(t, g.world)) hitTurkey(g);
      else if (TE.hazards.checkKnives(t, g.world, g.time)) hitTurkey(g);
    }

    // The farmer grabs the turkey when he gets close.
    if (g.state === "playing" && TE.farmerCatches(g.farmer, t)) {
      hitTurkey(g);
    }

    // Almost caught: a short slow moment when he is very close.
    const gap = t.x - g.farmer.x;
    if (gap < 140 && !g.slowmoUsed && g.slowmo <= 0) {
      g.slowmo = 0.6;
      g.slowmoUsed = true;
    } else if (gap > 260) {
      g.slowmoUsed = false;
    }

    // Reached the forest gate: escaped.
    if (g.state === "playing" && t.x >= g.world.gateX) endRun(g, true);

    // Camera follows the turkey, a quarter of the screen from the left.
    const target = Math.max(0, t.x - 320);
    g.camX += (target - g.camX) * Math.min(1, dt * 6);
    g.camX = Math.min(g.camX, g.world.gateX - cfg.W + 200);
  }

  function update(g, rawDt) {
    const input = TE.input;
    const mouse = input.mouse();

    if (g.state === "title") {
      if (input.wasPressed("start") || (mouse.clicked && TE.hud.buttonAt(mouse, "start"))) {
        startRun(g);
      }
      // Idle scene behind the title: the turkey waits at the start.
      g.camX = 0;
      return;
    }

    if (g.state === "escaped" || g.state === "caught") {
      if (input.wasPressed("restart") || input.wasPressed("start") ||
          (mouse.clicked && TE.hud.buttonAt(mouse, "restart"))) {
        startRun(g);
      }
      return;
    }

    // Playing: slow motion stretches real time when the farmer is close.
    let dt = rawDt;
    if (g.slowmo > 0) {
      g.slowmo -= rawDt;
      dt = rawDt * 0.45;
    }
    g.time += dt;
    if (g.redFlash > 0) g.redFlash -= rawDt;
    updatePlaying(g, dt);
  }

  function draw(g) {
    const ctx = g.ctx;
    TE.render.drawWorld(ctx, g.world, g.camX, g.turkey, g.farmer, g.time);
    if (g.state === "playing") {
      TE.hud.drawHUD(ctx, g);
      if (g.redFlash > 0) {
        ctx.fillStyle = `rgba(217,43,43,${g.redFlash * 0.5})`;
        ctx.fillRect(0, 0, cfg.W, cfg.H);
      }
    } else if (g.state === "title") {
      TE.hud.drawTitle(ctx, TE.input.mouse());
    } else {
      TE.hud.drawEnd(ctx, g, TE.input.mouse());
    }
  }

  function loop(g, now) {
    const dt = Math.min(0.033, (now - g.lastTime) / 1000 || 0.016);
    g.lastTime = now;
    update(g, dt);
    draw(g);
    TE.input.endFrame();
    requestAnimationFrame((t) => loop(g, t));
  }

  function boot(canvas) {
    const g = create(canvas);
    TE.input.attach(canvas);
    requestAnimationFrame((t) => {
      g.lastTime = t;
      loop(g, t);
    });
    // Debug hooks for the screenshot session: drive the game to a
    // chosen scene without playing it by hand.
    window.__turkeyGame = {
      game: g,
      start: () => startRun(g),
      toKitchen: () => {
        if (g.state !== "playing") startRun(g);
        // Turkey well short of the first oven (mouth overlap starts
        // ~107 px before its centre), farmer parked off-screen left
        // so the shot is turkey + oven + knives, and the auto-run
        // cannot reach the oven before the screenshot lands.
        g.turkey.x = g.world.farmEndX + 250;
        g.farmer.x = g.turkey.x - 600;
        g.camX = g.turkey.x - 320;
      },
      toChase: () => {
        if (g.state !== "playing") startRun(g);
        // Re-posed v2 chase: pick a haystack mid-course, put the
        // turkey just past it, and the farmer one to two body
        // lengths behind — haystack, farmer and turkey all in frame,
        // nobody covering anybody.
        const hay = g.world.haystacks.find((h) => h.x > 3000) || g.world.haystacks[0];
        g.turkey.x = hay.x + 200;
        g.farmer.x = g.turkey.x - 200;
        g.farmer.state = "chase";
        g.farmer.chasing = true;
        g.farmer.graceT = 0;
        g.farmer.chaseFlash = 0.9;
        g.camX = g.turkey.x - 320;
      },
      win: () => { if (g.state === "playing") endRun(g, true); },
      lose: () => { if (g.state === "playing") endRun(g, false); },
      state: () => g.state,
      score: () => TE.turkeyScore(g.turkey),
      turkeyX: () => g.turkey.x,
      lives: () => g.turkey.lives,
      farmerState: () => g.farmer.state,
      farmerGap: () => g.turkey.x - g.farmer.x,
      hidden: () => g.turkey.hidden,
      deathCause: () => g.deathCause,
      nearHay: () => !!TE.nearHaystack(g.turkey, g.world),
      toHaystack: () => {
        if (g.state !== "playing") startRun(g);
        const h = g.world.haystacks[0];
        g.turkey.x = h.x;
        g.farmer.x = g.turkey.x - 350;
        g.farmer.state = "patrol";
        g.camX = g.turkey.x - 320;
      },
    };
    return g;
  }

  return { boot, create, startRun, reset };
})();
