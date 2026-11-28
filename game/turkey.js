// turkey.js — the player: a turkey that runs, jumps, collects corn and
// loses lives. Movement is deliberately simple: the turkey always runs
// forward, Right/D sprints, Left/A slows, Space/W/Up jumps.
var TE = window.TE || (window.TE = {});

TE.newTurkey = function () {
  const cfg = TE.config;
  return {
    x: 150,                 // world x of the turkey's centre
    y: cfg.GROUND_Y,        // y of the feet
    vy: 0,
    w: cfg.TURKEY_W,
    h: cfg.TURKEY_H,
    grounded: true,
    lives: cfg.MAX_LIVES,
    corn: 0,
    feathers: 0,            // golden feathers picked up (v3 E)
    eggs: 0,                // golden eggs picked up (v3 E)
    pickups: 0,             // corn + feathers + eggs (v3 E)
    bonus: 0,               // pickup + mission points (combo applied)
    streak: 0,              // corn in a row without a hit (v3 A)
    maxCombo: 1,            // highest multiplier this run (v3 A)
    nearMisses: 0,          // hazards dodged by a whisker (v3 B)
    invuln: 0,              // seconds of flashing safety left
    stumble: 0,             // seconds of being slowed after hitting a fence
    inPuddle: false,
    hidden: false,          // ducked into a haystack — the farmer cannot see it
    hideBlocked: 0,         // seconds the "TOO CLOSE TO HIDE!" flash shows
    dashMeter: 1,           // 0..1 — full = a dash is ready (v4)
    dashT: 0,               // seconds of dash burst left (v4)
    dashPopT: 0,            // seconds the DASH! burst presentation
                            // (callout, ghosts, wide streaks) stays
                            // visible — display-only, outlives the
                            // 0.33 s burst so a screenshot can catch
                            // it (v6). Never affects dash math.
    prevY: cfg.GROUND_Y,    // feet y last frame, for landing on oven tops
    runPhase: 0,            // leg-animation phase
    distanceM: 0,
  };
};

TE.turkeyScore = function (t) {
  return t.bonus + Math.floor(t.distanceM);
};

// Combo multiplier from the current corn streak (v3 A):
// 3 in a row = x2, 6 = x3, 10 = x5.
TE.comboMultiplier = function (streak) {
  const cfg = TE.config;
  if (streak >= cfg.COMBO_X5_AT) return 5;
  if (streak >= cfg.COMBO_X3_AT) return 3;
  if (streak >= cfg.COMBO_X2_AT) return 2;
  return 1;
};

TE.turkeyUpdate = function (t, dt, input, world, farmer) {
  const cfg = TE.config;

  // Dash meter refill (v4): refills on its own while the run is in
  // progress — including while hidden, so hiding cannot stall it.
  if (t.dashT > 0) t.dashT -= dt;
  else if (t.dashMeter < 1) {
    t.dashMeter = Math.min(1, t.dashMeter + dt / cfg.DASH_REFILL_S);
  }
  // Burst presentation timer (v6, display-only): counts down on
  // its own clock; the render layer reads this, never dashT.
  if (t.dashPopT > 0) t.dashPopT -= dt;

  // Hiding: ducked in the hay, the turkey stays put until it slips
  // out — H again, or any move / jump key. Unhiding with H returns
  // at once so the same press cannot instantly re-hide the turkey.
  if (t.hidden) {
    if (input.wasPressed("hide")) {
      t.hidden = false;
      if (t.invuln > 0) t.invuln -= dt;
      return;
    }
    if (input.held("left") || input.held("right") || input.wasPressed("jump")) {
      t.hidden = false;
    } else {
      if (t.invuln > 0) t.invuln -= dt;
      if (t.hideBlocked > 0) t.hideBlocked -= dt;
      return;
    }
  }

  // Hide attempt: H (or Down) next to a haystack. Refused while the
  // farmer is already chasing at close range — he has eyes on you.
  // On success the turkey ducks INTO the haystack, so it is covered.
  if (input.wasPressed("hide") && t.grounded && farmer) {
    const hay = TE.nearHaystack(t, world);
    if (hay) {
      if (farmer.state === "chase" && t.x - farmer.x < cfg.HIDE_BLOCK_DIST) {
        t.hideBlocked = 0.9;
        TE.audio.deny();
      } else {
        t.hidden = true;
        t.x = hay.x;
        TE.audio.rustle();
      }
    }
  }

  // Dash (v4): Shift spends the whole meter for a short burst of
  // horizontal speed. Only when the meter is full, never while
  // hidden (Shift must not unhide the turkey or spend meter).
  if (input.wasPressed("dash") && t.dashMeter >= 1 && t.dashT <= 0) {
    t.dashT = cfg.DASH_DURATION_S;
    t.dashMeter = 0;
    t.dashPopT = 0.6; // v6: burst presentation outlives the burst
    TE.audio.dash();
  }

  // Speed: dash burst, sprint, steady run, or slow down. A stumble
  // or a puddle cuts it — on top of the burst, same as ever.
  let speed = cfg.RUN_SPEED;
  if (t.dashT > 0) speed = cfg.DASH_SPEED;
  else if (input.held("right")) speed = cfg.SPRINT_SPEED;
  if (input.held("left")) speed = cfg.SLOW_SPEED;
  if (t.stumble > 0) speed *= 0.4;
  if (t.inPuddle) speed *= cfg.PUDDLE_SLOW;
  t.x += speed * dt;
  t.distanceM = Math.max(t.distanceM, t.x / cfg.PX_PER_M);

  // Jump: only from the ground.
  if (input.wasPressed("jump") && t.grounded) {
    t.vy = cfg.JUMP_VY;
    t.grounded = false;
  }
  t.prevY = t.y;
  if (!t.grounded) {
    t.vy += cfg.GRAVITY * dt;
    t.y += t.vy * dt;
    // Landing on an oven top: safe — the mouth is on the front face.
    const top = TE.hazards.ovenTopAt(t, world);
    if (t.vy >= 0 && top !== null && t.prevY <= top + 6 && t.y >= top) {
      t.y = top;
      t.vy = 0;
      t.grounded = true;
    } else if (t.y >= cfg.GROUND_Y) {
      t.y = cfg.GROUND_Y;
      t.vy = 0;
      t.grounded = true;
    }
  } else if (t.y < cfg.GROUND_Y) {
    // Standing on an oven top: stay up while still over it, else fall.
    const top = TE.hazards.ovenTopAt(t, world);
    if (top === null) t.grounded = false;
    else t.y = top;
  }

  // Legs keep waddling while on the ground.
  if (t.grounded) t.runPhase += dt * speed * 0.045;

  if (t.invuln > 0) t.invuln -= dt;
  if (t.stumble > 0) t.stumble -= dt;
  if (t.hideBlocked > 0) t.hideBlocked -= dt;
  if (t.x < 40) t.x = 40; // the farmyard fence behind the start
};

// Called when the turkey is hit: lose a life, flash safe for a while,
// and hand back whether any lives remain. Any hit also resets the
// corn streak and combo to x1 (v3 A).
TE.turkeyHit = function (t) {
  if (t.invuln > 0) return true;
  t.lives -= 1;
  t.streak = 0;
  t.invuln = TE.config.INVULN_S;
  TE.audio.thud();
  return t.lives > 0;
};
