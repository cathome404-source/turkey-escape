// hazards.js — collision checks between the turkey and the course:
// fences block, puddles slow, ovens and swinging knives cost a life.
// Each check is pure: it reads the world and the turkey, and reports
// what happened so game.js can react.
var TE = window.TE || (window.TE = {});

function overlap(ax, aw, bx, bw) {
  return ax + aw / 2 > bx - bw / 2 && ax - aw / 2 < bx + bw / 2;
}

TE.hazards = {
  // Fences: if the turkey's feet are below the fence top when it runs
  // into one, it is stopped and stumbles. Jumping over clears it.
  checkFences(turkey, world) {
    for (const f of world.fences) {
      const fenceTop = TE.config.GROUND_Y - f.h;
      if (overlap(turkey.x, turkey.w * 0.7, f.x, f.w) && turkey.y > fenceTop + 12) {
        turkey.x = f.x - f.w / 2 - turkey.w * 0.35;
        if (turkey.stumble <= 0) turkey.stumble = 0.7;
        return f;
      }
    }
    return null;
  },

  // Puddles: wading slows the turkey while its feet are in one.
  checkPuddles(turkey, world) {
    turkey.inPuddle = false;
    for (const p of world.puddles) {
      if (turkey.grounded && overlap(turkey.x, turkey.w * 0.6, p.x, p.w)) {
        turkey.inPuddle = true;
        return p;
      }
    }
    return null;
  },

  // The top surface of an oven the turkey is over, or null. Used for
  // landing on (and standing on) oven tops.
  ovenTopAt(turkey, world) {
    for (const o of world.ovens) {
      if (overlap(turkey.x, turkey.w * 0.7, o.x, o.w)) {
        return TE.config.GROUND_Y - o.h;
      }
    }
    return null;
  },

  // The oven mouth: the glowing opening across the oven's front face.
  // Touching it while low — walking into it, or falling into it — is
  // instant death ("you are dinner"). Jumping clean over it is safe.
  checkOvenMouth(turkey, world) {
    for (const o of world.ovens) {
      const top = TE.config.GROUND_Y - o.h;
      const mouthBottom = top + 136;
      if (
        overlap(turkey.x, turkey.w * 0.7, o.x, o.w) &&
        turkey.y > mouthBottom &&
        turkey.y - turkey.h < mouthBottom
      ) {
        return o;
      }
    }
    return null;
  },

  // Ovens: walking into the solid side of an oven costs a life. The
  // turkey is shoved back so it cannot be hit twice by the same oven.
  // Only while grounded — a turkey jumping over the oven never
  // triggers this, and the mouth check above runs first.
  checkOvens(turkey, world) {
    if (!turkey.grounded) return null;
    for (const o of world.ovens) {
      const top = TE.config.GROUND_Y - o.h;
      if (
        overlap(turkey.x, turkey.w * 0.7, o.x, o.w) &&
        turkey.y > top + 10 &&
        turkey.y - turkey.h < TE.config.GROUND_Y
      ) {
        turkey.x = o.x - o.w / 2 - turkey.w * 0.6;
        return o;
      }
    }
    return null;
  },

  // Swinging knives: each hangs from a ceiling pivot and swings like a
  // pendulum. The blade is the segment from pivot to tip; touching it
  // (within a small radius of the segment) costs a life.
  knifeTip(knife, time) {
    const angle = Math.sin(time * knife.speed + knife.phase) * knife.amp;
    return {
      x: knife.x + Math.sin(angle) * knife.len,
      y: knife.pivotY + Math.cos(angle) * knife.len,
      angle,
    };
  },

  checkKnives(turkey, world, time) {
    for (const k of world.knives) {
      const tip = TE.hazards.knifeTip(k, time);
      // Distance from the turkey's centre to the blade segment.
      const cx = turkey.x;
      const cy = turkey.y - turkey.h * 0.55;
      const dx = tip.x - k.x;
      const dy = tip.y - k.pivotY;
      const len2 = dx * dx + dy * dy;
      let tt = ((cx - k.x) * dx + (cy - k.pivotY) * dy) / len2;
      tt = Math.max(0, Math.min(1, tt));
      const px = k.x + dx * tt;
      const py = k.pivotY + dy * tt;
      const dist = Math.hypot(cx - px, cy - py);
      if (dist < 46) return k;
    }
    return null;
  },

  // Corn: collect any cob close to the turkey's beak.
  checkCorn(turkey, world) {
    let got = 0;
    for (const c of world.corn) {
      if (!c.taken && Math.abs(c.x - turkey.x) < 52 && Math.abs(c.y - (turkey.y - 40)) < 70) {
        c.taken = true;
        got += 1;
      }
    }
    return got;
  },
};
