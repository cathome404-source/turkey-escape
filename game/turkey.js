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
    invuln: 0,              // seconds of flashing safety left
    stumble: 0,             // seconds of being slowed after hitting a fence
    inPuddle: false,
    runPhase: 0,            // leg-animation phase
    distanceM: 0,
  };
};

TE.turkeyScore = function (t) {
  return t.corn * TE.config.CORN_SCORE + Math.floor(t.distanceM);
};

TE.turkeyUpdate = function (t, dt, input, world) {
  const cfg = TE.config;

  // Speed: sprint, steady run, or slow down. A stumble or a puddle cuts it.
  let speed = cfg.RUN_SPEED;
  if (input.held("right")) speed = cfg.SPRINT_SPEED;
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
  if (!t.grounded) {
    t.vy += cfg.GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= cfg.GROUND_Y) {
      t.y = cfg.GROUND_Y;
      t.vy = 0;
      t.grounded = true;
    }
  }

  // Legs keep waddling while on the ground.
  if (t.grounded) t.runPhase += dt * speed * 0.045;

  if (t.invuln > 0) t.invuln -= dt;
  if (t.stumble > 0) t.stumble -= dt;
  if (t.x < 40) t.x = 40; // the farmyard fence behind the start
};

// Called when the turkey is hit: lose a life, flash safe for a while,
// and hand back whether any lives remain.
TE.turkeyHit = function (t) {
  if (t.invuln > 0) return true;
  t.lives -= 1;
  t.invuln = TE.config.INVULN_S;
  TE.audio.thud();
  return t.lives > 0;
};
