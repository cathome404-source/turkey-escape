// config.js — one place for every tunable number in Turkey Escape.
// The course is one long side-scrolling run: farmyard, then kitchen,
// then the forest gate. Distances are in metres; the world is drawn in
// pixels at PX_PER_M pixels per metre.
var TE = window.TE || (window.TE = {});

TE.config = {
  // Canvas (fixed internal resolution; CSS scales it to the window).
  W: 1280,
  H: 720,
  GROUND_Y: 600,

  // Course layout.
  PX_PER_M: 8,
  TOTAL_M: 1800,        // forest gate sits at this distance
  FARM_END_M: 900,      // farmyard ends, kitchen begins
  KITCHEN_END_M: 1650,  // kitchen ends, forest approach begins
  SEED: 20261128,       // fixed seed: the same seed builds the same course

  // Turkey physics.
  TURKEY_W: 64,
  TURKEY_H: 78,
  RUN_SPEED: 265,       // px/s, the steady waddle
  SPRINT_SPEED: 385,    // px/s, holding Right / D
  SLOW_SPEED: 120,      // px/s, holding Left / A
  JUMP_VY: -1000,       // px/s upward — high enough to land on an oven top
  GRAVITY: 2500,        // px/s^2
  MAX_LIVES: 3,

  // Farmer AI (session 2): patrol / chase / search + cornering.
  FARMER_W: 76,
  FARMER_H: 118,
  FARMER_BASE_SPEED: 245,
  FARMER_CATCHUP_SPEED: 345,
  FARMER_PATROL_SPEED: 190,   // ambling while he cannot see the turkey
  FARMER_CHASE_SPEED: 315,    // sprinting once he has eyes on the turkey
  FARMER_SEARCH_SPEED: 300,   // hurrying to the last place he saw it
  FARMER_CORNER_SPEED: 400,   // sprint near the kitchen door — he smells dinner
  FARMER_SIGHT_DIST: 430,     // px: closer than this and he spots the turkey
  CORNER_DIST: 1400,          // px before the kitchen door where he speeds up
  SEARCH_S: 2.6,              // seconds he scans the last-seen spot
  FARMER_START_GAP: 520,     // px behind the turkey at the start — grace room
  CATCH_DIST: 62,             // px: closer than this and he grabs you
  CHASE_DIST: 230,            // px: closer than this and he is "chasing"
  GRACE_S: 15,                // seconds after the run starts before the
                              // farmer can spot the turkey and chase
  HIT_BURST: 340,             // px the farmer is shoved back after a grab
  INVULN_S: 2.5,              // seconds of flashing safety after a hit
  HIDE_RANGE: 110,            // px from a haystack where H hides the turkey
  HIDE_BLOCK_DIST: 200,       // px: closer than this in a chase, hiding is refused
  SIZZLE_DIST: 420,           // px from an oven where the sizzle is heard

  // Hazards.
  FENCE_H: 92,
  PUDDLE_SLOW: 0.55,    // speed multiplier while wading
  CORN_SCORE: 10,       // points per cob, times the combo multiplier

  // Combo multiplier (v3 A): corn streak without a hit. A few in a
  // row = x2, a longer streak = x3, a long streak = x5. Any hit
  // resets the streak to x1.
  COMBO_X2_AT: 3,       // streak corn for x2
  COMBO_X3_AT: 6,       // streak corn for x3
  COMBO_X5_AT: 10,      // streak corn for x5

  // Pickup variety (v3 E).
  FEATHER_SCORE: 50,    // golden feather, uncommon, floats higher
  MISSION_SCORE: 100,   // each of the 4 missions
  EGG_MAX_LIVES_BONUS: 50, // golden egg at full lives pays points instead

  // Farmer Gus (v3 F): our own name and barks — never another
  // entry's lines. A bark shows ~2.5 s when a chase starts.
  FARMER_NAME: "Farmer Gus",
  FARMER_BARKS: [
    "THAT BIRD IS MINE!",
    "COME BACK, DINNER!",
    "YOU CAN'T HIDE FOREVER!",
    "GET BACK HERE, BIRD!",
    "I'LL HAVE YOU FOR DINNER!",
  ],
  BARK_S: 2.5,          // seconds a bark bubble shows
  HIDE_PROMPT_RANGE: 260, // px from a haystack where "[H] HIDE" shows

  // Near miss (v3 B, "Close Shave"): a hazard passes within this
  // band of the turkey without hitting it.
  NEAR_MISS_MIN: 46,    // closer than this is a hit, not a miss
  NEAR_MISS_MAX: 110,   // farther than this is not a whisker
  NEAR_MISS_COOLDOWN: 2, // seconds before the same knife counts again

  // Autumn palette — clean golden hour: pale cream-gold horizon
  // rising through warm amber to a light clear blue at the top.
  // One strong orange accent; never muddy brown-on-brown.
  COLORS: {
    skyTop: "#8fcdf2",      // light clear blue
    skyMid: "#ffd98a",      // warm amber
    skyBottom: "#ffedb5",   // pale cream-gold horizon
    sun: "#fff3a0",
    hillFar: "#c98a3d",
    hillNear: "#a86a2c",
    groundFarm: "#8a5a2b",
    grassFarm: "#7da23c",
    groundKitchen: "#6e4a2f",
    floorKitchen: "#b98a5a",
    wallKitchen: "#e8c99a",
    barn: "#a63d2f",
    barnRoof: "#7c2d22",
    hay: "#e3b93e",
    fence: "#7a4a22",
    puddle: "#5b8fc9",
    corn: "#ffd23e",
    ovenBody: "#3d3d3d",
    ovenGlow: "#ff7a1a",
    knifeBlade: "#dfe6ee",
    gateWood: "#5d3a1a",
    tree: "#4d7a2e",
    treeDark: "#3a5c22",
    turkeyBody: "#7a4a21",
    turkeyDark: "#5d3617",
    turkeyTail: "#8a5a2b",
    turkeyTailTip: "#d99a26",  // warm gold feather tips (not green — no leaves)
    turkeyTailEye: "#4a2f14",
    wattle: "#d92b2b",
    farmerHat: "#6b4a1f",
    farmerShirt: "#c94f3d",
    farmerOveralls: "#3d6fb4",
    farmerSkin: "#e8b98a",
  },
};
