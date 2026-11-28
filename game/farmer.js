// farmer.js — session 1 farmer: a simple trailer who walks behind the
// turkey, speeds up when the gap grows, and grabs the turkey when he
// gets close. (Session 2 gives him patrol / chase / search states and
// the cornering speed-up near the kitchen door.)
var TE = window.TE || (window.TE = {});

TE.newFarmer = function (turkeyX) {
  return {
    x: turkeyX - TE.config.FARMER_START_GAP,
    y: TE.config.GROUND_Y,
    w: TE.config.FARMER_W,
    h: TE.config.FARMER_H,
    chasing: false,   // close enough that the "!" warning shows
    walkPhase: 0,
  };
};

TE.farmerUpdate = function (f, dt, turkey) {
  const cfg = TE.config;
  const gap = turkey.x - f.x;
  f.chasing = gap < cfg.CHASE_DIST;
  // He walks at base speed, but hurries when he is falling behind.
  const speed = gap > 420 ? cfg.FARMER_CATCHUP_SPEED : cfg.FARMER_BASE_SPEED;
  f.x += speed * dt;
  f.walkPhase += dt * speed * 0.04;
  // He never overtakes the turkey — he grabs instead.
  if (f.x > turkey.x - cfg.CATCH_DIST) f.x = turkey.x - cfg.CATCH_DIST;
  return gap;
};

// True when the farmer is close enough to grab the turkey.
TE.farmerCatches = function (f, turkey) {
  return turkey.x - f.x <= TE.config.CATCH_DIST + 6 && turkey.invuln <= 0;
};
