// farmer.js — session 2 farmer AI: three real states.
// patrol — he cannot see the turkey, so he ambles along and hurries
//   a little if it pulls far ahead;
// chase — the turkey is in his line of sight, so he sprints, and
//   speeds up even more near the kitchen door (cornering);
// search — he lost the turkey, so he hurries to the last place he
//   saw it, scans around for a while, then goes back to patrolling.
// Hiding in a haystack breaks his line of sight and sends him to search.
var TE = window.TE || (window.TE = {});

TE.newFarmer = function (turkeyX) {
  return {
    x: turkeyX - TE.config.FARMER_START_GAP,
    y: TE.config.GROUND_Y,
    w: TE.config.FARMER_W,
    h: TE.config.FARMER_H,
    state: "patrol",    // patrol | chase | search
    chasing: false,     // close enough that the "!" warning shows
    lastSeenX: turkeyX, // where he last saw the turkey
    searchTimer: 0,     // seconds left scanning the last-seen spot
    justStartedChase: false, // set for one frame when a chase begins
    chaseFlash: 0,      // seconds the "!" pulses after a chase starts
    barkText: null,     // v3 F: Farmer Gus's bark, shown in a bubble
    barkT: 0,           // seconds the bark bubble is left to show
    graceT: TE.config.GRACE_S, // seconds of grace left: he cannot spot
                              // the turkey while this is above zero
    walkPhase: 0,
  };
};

TE.farmerUpdate = function (f, dt, turkey, world) {
  const cfg = TE.config;
  const gap = turkey.x - f.x;
  // Grace period: for the first GRACE_S seconds of a run the farmer
  // is still patrolling and cannot spot the turkey, however close it
  // gets — the player gets time to see the controls and move.
  if (f.graceT > 0) f.graceT -= dt;
  // Line of sight: close, ahead of him, and not hidden in the hay.
  const canSee = f.graceT <= 0 && !turkey.hidden && gap > 0 && gap < cfg.FARMER_SIGHT_DIST;
  if (canSee) f.lastSeenX = turkey.x;

  if (f.state === "patrol") {
    if (canSee) {
      f.state = "chase";
      f.justStartedChase = true;
      f.chaseFlash = 0.9;
      // Farmer Gus barks when he spots the turkey (v3 F).
      f.barkText = TE.config.FARMER_BARKS[Math.floor(Math.random() * TE.config.FARMER_BARKS.length)];
      f.barkT = TE.config.BARK_S;
    }
  } else if (f.state === "chase") {
    if (!canSee) {
      f.state = "search";
      f.searchTimer = cfg.SEARCH_S;
    }
  } else if (f.state === "search") {
    if (canSee) {
      f.state = "chase";
      f.justStartedChase = true;
      f.chaseFlash = 0.9;
      f.barkText = TE.config.FARMER_BARKS[Math.floor(Math.random() * TE.config.FARMER_BARKS.length)];
      f.barkT = TE.config.BARK_S;
    }
  }

  let speed = 0;
  if (f.state === "patrol") {
    // Amble; hurry a little if the turkey pulls far ahead.
    speed = gap > 500 ? cfg.FARMER_SEARCH_SPEED : cfg.FARMER_PATROL_SPEED;
  } else if (f.state === "chase") {
    speed = cfg.FARMER_CHASE_SPEED;
    // Cornering: near the kitchen door he smells dinner and sprints.
    if (world) {
      const doorDist = world.farmEndX - turkey.x;
      if (doorDist > 0 && doorDist < cfg.CORNER_DIST) speed = cfg.FARMER_CORNER_SPEED;
    }
  } else {
    // Search: hurry to the last-seen spot, then stand and scan.
    const dx = f.lastSeenX - f.x;
    if (Math.abs(dx) > 30) {
      speed = cfg.FARMER_SEARCH_SPEED * Math.sign(dx);
    } else {
      f.searchTimer -= dt;
      if (f.searchTimer <= 0) f.state = "patrol";
    }
  }

  f.chasing = f.state === "chase";
  f.x += speed * dt;
  // During grace he never closes inside 200 px — he patrols at a
  // distance while the player learns the controls.
  if (f.graceT > 0 && f.x > turkey.x - 200) f.x = turkey.x - 200;
  f.walkPhase += dt * Math.abs(speed) * 0.04;
  if (f.chaseFlash > 0) f.chaseFlash -= dt;
  if (f.barkT > 0) f.barkT -= dt;
  // He never overtakes the turkey — he grabs instead.
  if (f.x > turkey.x - cfg.CATCH_DIST) f.x = turkey.x - cfg.CATCH_DIST;
  return gap;
};

// True when the farmer is close enough to grab the turkey — never
// while the turkey is hidden in a haystack, and never during the
// opening grace period.
TE.farmerCatches = function (f, turkey) {
  return f.graceT <= 0 && !turkey.hidden &&
    turkey.x - f.x <= TE.config.CATCH_DIST + 6 && turkey.invuln <= 0;
};
