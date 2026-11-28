// random.js — deterministic seeded random numbers (mulberry32).
// The world generator uses only these, so the same seed builds the
// same course every time.
var TE = window.TE || (window.TE = {});

TE.mulberry32 = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

TE.randRange = function (rnd, min, max) {
  return min + rnd() * (max - min);
};

TE.randInt = function (rnd, min, max) {
  return Math.floor(TE.randRange(rnd, min, max + 1));
};

TE.randPick = function (rnd, arr) {
  return arr[Math.floor(rnd() * arr.length)];
};
