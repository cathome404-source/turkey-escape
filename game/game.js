// game.js — the game itself: states (title / playing / escaped /
// caught), the main loop, collisions, the camera, the near-miss
// slow-motion, and the debug hooks the screenshot session uses.
var TE = window.TE || (window.TE = {});

TE.game = (function () {
  const cfg = TE.config;

  // Missions (v3 B): our own names, +100 each, once per run.
  const MISSIONS = [
    { key: "corn", name: "Corn Collector", desc: "collect 15 corn" },
    { key: "shave", name: "Close Shave", desc: "dodge 5 hazards by a whisker" },
    { key: "hay", name: "Hay Ghost", desc: "hide in a haystack once" },
    { key: "kitchen", name: "Kitchen Runner", desc: "reach the kitchen zone" },
  ];

  function initRunState(g) {
    g.popups = [];           // floating "+20" / "+50" / "+1 LIFE" texts
    g.missionBanner = null;  // { text, t } — shows ~2 s on completion
    g.zoneBanner = null;     // { text, t } — shows ~2 s on zone entry (v3 C)
    g.zoneKey = null;        // current zone key, for change detection
    g.dodged = 0;            // hazards cleared cleanly (v3 D)
    g.missions = {};         // key -> true once completed
    for (const m of MISSIONS) g.missions[m.key] = false;
  }

  function addPopup(g, x, y, text, color) {
    g.popups.push({ x, y, text, color: color || "#ffd23e", t: 1.0 });
    if (g.popups.length > 12) g.popups.shift();
  }

  function completeMission(g, key) {
    if (g.missions[key]) return;
    const m = MISSIONS.find((mm) => mm.key === key);
    if (!m) return;
    g.missions[key] = true;
    g.turkey.bonus += TE.config.MISSION_SCORE;
    g.missionBanner = { text: "MISSION COMPLETE: " + m.name + " +" + TE.config.MISSION_SCORE, t: 2 };
    TE.audio.jingle();
  }

  function missionsDone(g) {
    return MISSIONS.filter((m) => g.missions[m.key]).length;
  }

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
      bestScore: 0,         // best score ever (localStorage, v3 D)
      newBest: false,       // this run beat the saved best
      grade: null,          // S / A / B / C for the end screen (v3 D)
      runTime: 0,           // seconds of real play this run (v3 D)
      deathCause: null,     // null | "caught" | "oven"
      sizzleAcc: 0,         // timer for the oven sizzle repeat
      lastTime: 0,
      stepAcc: 0,
      redFlash: 0,          // seconds of red vignette left after a hit
    };
    initRunState(g);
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
    g.bestScore = 0;
    g.newBest = false;
    g.grade = null;
    g.runTime = 0;
    g.deathCause = null;
    g.sizzleAcc = 0;
    g.redFlash = 0;
    initRunState(g);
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
    g.grade = TE.gradeFor(g.finalScore);
    // Best score (v3 D): persists in the browser, shown on title.
    const prevBest = TE.bestScore.read();
    g.bestScore = Math.max(prevBest, g.finalScore);
    g.newBest = g.finalScore > prevBest && g.finalScore > 0;
    if (g.newBest) TE.bestScore.write(g.finalScore);
    g.deathCause = won ? null : (cause || "caught");
    if (won) TE.audio.jingle();
    else TE.audio.caughtSting();
  }

  // The end-screen stats object (v3 D): everything the end screen
  // shows, in one place, for the HUD and the debug hooks.
  function endStats(g) {
    const t = g.turkey;
    return {
      won: g.state === "escaped",
      time: g.runTime,
      pickups: t.pickups,
      corn: t.corn,
      feathers: t.feathers,
      eggs: t.eggs,
      dodged: g.dodged,
      nearMisses: t.nearMisses,
      maxCombo: t.maxCombo,
      missions: missionsDone(g),
      score: g.finalScore,
      best: g.bestScore,
      newBest: g.newBest,
      grade: g.grade,
      distanceM: Math.floor(t.distanceM),
    };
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

    // Zones (v3 C): entering a new zone shows its banner for ~2 s.
    // The zone is read from distance so the banner, the HUD pill
    // and the progress bar all agree with the mission at 900 m.
    const zone = TE.zoneInfo(t.distanceM);
    if (zone.key !== g.zoneKey) {
      g.zoneKey = zone.key;
      g.zoneBanner = { text: zone.name + " — " + zone.tag, t: 2 };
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

    // Corn (v3 A): each cob in a row without a hit raises the
    // streak; the multiplier follows (x2 at 3, x3 at 6, x5 at 10).
    const got = TE.hazards.checkCorn(t, g.world);
    if (got > 0) {
      t.corn += got;
      t.pickups += got;
      let gained = 0;
      for (let i = 0; i < got; i++) {
        t.streak += 1;
        const mult = TE.comboMultiplier(t.streak);
        if (mult > t.maxCombo) t.maxCombo = mult;
        gained += cfg.CORN_SCORE * mult;
      }
      t.bonus += gained;
      addPopup(g, t.x, t.y - 100, "+" + gained, "#ffd23e");
      TE.audio.pickup();
      if (t.corn >= 15) completeMission(g, "corn");
    }

    // Golden feathers (v3 E): +50 each, flat — the combo is corn-only.
    const feathers = TE.hazards.checkFeathers(t, g.world);
    for (const f of feathers) {
      t.feathers += 1;
      t.pickups += 1;
      t.bonus += cfg.FEATHER_SCORE;
      addPopup(g, f.x, f.y - 30, "+" + cfg.FEATHER_SCORE, "#ffe98a");
      TE.audio.pickup();
    }

    // Golden eggs (v3 E): +1 life, never above 3; at full lives the
    // egg pays points instead so it is never wasted.
    const eggs = TE.hazards.checkEggs(t, g.world);
    for (const e of eggs) {
      t.eggs += 1;
      t.pickups += 1;
      if (t.lives < cfg.MAX_LIVES) {
        t.lives += 1;
        addPopup(g, e.x, e.y - 30, "+1 LIFE", "#ffe98a");
      } else {
        t.bonus += cfg.EGG_MAX_LIVES_BONUS;
        addPopup(g, e.x, e.y - 30, "+" + cfg.EGG_MAX_LIVES_BONUS, "#ffe98a");
      }
      TE.audio.pickup();
    }

    // Hay Ghost (v3 B): hiding in a haystack for the first time.
    // (t.hidden was set by turkeyUpdate just above.)
    if (t.hidden && !g._wasHidden) completeMission(g, "hay");
    g._wasHidden = t.hidden;

    // Kitchen Runner (v3 B): the turkey reaches the kitchen zone,
    // where the kitchen actually starts (farmEndX).
    if (t.x >= g.world.farmEndX) completeMission(g, "kitchen");

    // Close Shave (v3 B): hazards dodged by a whisker — a swinging
    // blade passing 46–110 px away, a fence or an oven skimmed by
    // less than 40 px. Each source counts once per pass.
    const near = TE.hazards.nearestKnifeDist(t, g.world, g.time);
    if (near && near.dist >= cfg.NEAR_MISS_MIN && near.dist < cfg.NEAR_MISS_MAX &&
        !(near.knife._nmT > 0)) {
      near.knife._nmT = cfg.NEAR_MISS_COOLDOWN;
      t.nearMisses += 1;
      addPopup(g, t.x, t.y - 120, "CLOSE!", "#ff9a3d");
      if (t.nearMisses >= 5) completeMission(g, "shave");
    }
    if (TE.hazards.fenceNearMiss(t, g.world)) {
      t.nearMisses += 1;
      addPopup(g, t.x, t.y - 120, "CLOSE!", "#ff9a3d");
      if (t.nearMisses >= 5) completeMission(g, "shave");
    }
    if (TE.hazards.ovenNearMiss(t, g.world)) {
      t.nearMisses += 1;
      addPopup(g, t.x, t.y - 120, "CLOSE!", "#ff9a3d");
      if (t.nearMisses >= 5) completeMission(g, "shave");
    }
    for (const k of g.world.knives) {
      if (k._nmT > 0) k._nmT -= dt;
    }

    // Hazards dodged (v3 D): a fence jumped cleanly, an oven
    // cleared over the top, a knife passed without a hit. A fence
    // counts only if the turkey was airborne above its top while
    // over it; an oven only if crossed on top or jumped over; a
    // knife once the turkey is past its full swing reach (140 px).
    for (const f of g.world.fences) {
      if (!f._dCounted) {
        const fenceTop = cfg.GROUND_Y - f.h;
        if (Math.abs(t.x - f.x) < f.w / 2 + 20 && !t.grounded && t.y <= fenceTop + 12) {
          f._jumped = true;
        }
        if (t.x > f.x + 60) {
          f._dCounted = true;
          if (f._jumped) g.dodged += 1;
        }
      }
    }
    for (const o of g.world.ovens) {
      if (!o._dCounted) {
        const top = cfg.GROUND_Y - o.h;
        if (Math.abs(t.x - o.x) < o.w / 2 && t.y <= top + 6) o._cleared = true;
        if (t.x > o.x + o.w / 2 + 60) {
          o._dCounted = true;
          if (o._cleared) g.dodged += 1;
        }
      }
    }
    for (const k of g.world.knives) {
      if (!k._dCounted && t.x > k.x + 140) {
        k._dCounted = true;
        g.dodged += 1;
      }
    }

    // Floating popups rise and fade; the mission banner lasts ~2 s.
    for (const p of g.popups) { p.t -= dt; p.y -= 34 * dt; }
    g.popups = g.popups.filter((p) => p.t > 0);
    if (g.missionBanner) {
      g.missionBanner.t -= dt;
      if (g.missionBanner.t <= 0) g.missionBanner = null;
    }
    if (g.zoneBanner) {
      g.zoneBanner.t -= dt;
      if (g.zoneBanner.t <= 0) g.zoneBanner = null;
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
    g.runTime += rawDt; // real seconds played, for the end screen
    if (g.redFlash > 0) g.redFlash -= rawDt;
    updatePlaying(g, dt);
  }

  function draw(g) {
    const ctx = g.ctx;
    TE.render.drawWorld(ctx, g.world, g.camX, g.turkey, g.farmer, g.time);
    if (g.state === "playing") {
      // Floating pickup popups, world-anchored, rising and fading.
      ctx.textAlign = "center";
      for (const p of g.popups) {
        const sx = p.x - g.camX;
        ctx.globalAlpha = Math.min(1, p.t * 2);
        ctx.font = "bold 26px sans-serif";
        ctx.fillStyle = "rgba(46,28,10,0.85)";
        ctx.fillText(p.text, sx + 2, p.y + 2);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, sx, p.y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = "left";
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
        // v6: kill the burst presentation (callout, ghosts,
        // streaks) — the chase shot's 0.6 s linger would otherwise
        // still be fading out over the oven in this shot. Display
        // state only; dashT/meter math untouched.
        g.turkey.dashPopT = 0;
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
        // A bark too: the pose sets the chase state directly, so no
        // patrol→chase transition fires one — and the chase shot
        // needs Gus barking. Fixed line, so the shot is repeatable.
        g.farmer.barkText = TE.config.FARMER_BARKS[0];
        g.farmer.barkT = TE.config.BARK_S;
        g.camX = g.turkey.x - 320;
      },
      // v4: the same chase pose, but mid-dash — meter partially
      // drained and the burst effect on the turkey. The burst lasts
      // 0.33 s, so the shot must land right after this call.
      toDashChase: () => {
        window.__turkeyGame.toChase();
        // Shift the pair 80 px closer to the haystack: the turkey
        // dashes at 640 px/s, so by the time a screenshot lands
        // (~0.15 s after this call) it has covered ~100 px — at the
        // v4 pose (hay + 200) it would be out of the "[H] HIDE"
        // prompt's 260 px range and the tag would vanish from the
        // shot. At hay + 120 it is still in range, still mid-dash,
        // and the farmer stays one body length behind.
        g.turkey.x -= 80;
        g.farmer.x -= 80;
        g.camX -= 80;
        g.turkey.dashT = TE.config.DASH_DURATION_S;
        g.turkey.dashMeter = 0.45;
        // v6: the burst presentation (callout, ghosts, wide streaks)
        // outlives the 0.33 s burst so the screenshot lands on it.
        g.turkey.dashPopT = 0.6;
      },
      dashMeter: () => g.turkey.dashMeter,
      dashing: () => g.turkey.dashT > 0,
      dashPop: () => g.turkey.dashPopT > 0,
      dashTimeLeft: () => Math.max(0, g.turkey.dashT),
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
      combo: () => TE.comboMultiplier(g.turkey.streak),
      streak: () => g.turkey.streak,
      maxCombo: () => g.turkey.maxCombo,
      nearMisses: () => g.turkey.nearMisses,
      pickups: () => g.turkey.pickups,
      corn: () => g.turkey.corn,
      feathers: () => g.turkey.feathers,
      eggs: () => g.turkey.eggs,
      bonus: () => g.turkey.bonus,
      missionsDone: () => missionsDone(g),
      missions: () => ({ ...g.missions }),
      missionBanner: () => (g.missionBanner ? g.missionBanner.text : null),
      popups: () => g.popups.map((p) => p.text),
      bark: () => (g.farmer.barkT > 0 ? g.farmer.barkText : null),
      farmerName: () => TE.config.FARMER_NAME,
      zone: () => TE.zoneInfo(g.turkey.distanceM).key,
      zoneName: () => TE.zoneInfo(g.turkey.distanceM).name,
      zoneBanner: () => (g.zoneBanner ? g.zoneBanner.text : null),
      dodged: () => g.dodged,
      runTime: () => g.runTime,
      grade: () => g.grade,
      bestScore: () => TE.bestScore.read(),
      endStats: () => endStats(g),
      worldCounts: () => ({
        feathers: g.world.feathers.length,
        eggs: g.world.eggs.length,
        corn: g.world.corn.length,
      }),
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
