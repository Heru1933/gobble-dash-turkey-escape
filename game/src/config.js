// Gobble Dash — tuning constants. One place for every number the world and the
// renderer share, so a balance change never has to hunt through the drawing code.
export const FIELD = { width: 1280, height: 800 };
export const GROUND_Y = 668;
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best';

// The turkey runs in a band: it can dodge sideways, but never outruns the camera.
export const TURKEY = {
  width: 88,
  height: 66,
  minX: 110,
  maxX: 580,
  startX: 300,
  jumpVelocity: 900,
  doubleJumpVelocity: 820,
  gravity: 1600,
  slideSeconds: 0.55,
};

// Distance in metres; the forest gate (freedom) sits at ESCAPE_METRES.
export const RUN = {
  escapeMetres: 1000,
  startSpeed: 7.2,
  maxSpeed: 12.5,
  speedPer200m: 0.55,
  pxPerMetre: 34,
  startLives: 3,
  maxLives: 4,
  startFarmerGap: 72,
  hitFarmerGap: 26,
  farmerRecoverPerSecond: 1.2,
  mudFarmerGainPerSecond: 6,
  invulnerableSeconds: 1.4,
};

// Points: distance pays slowly, food pays fast.
export const SCORE = {
  perMetre: 2,
  corn: 100,
  pumpkin: 250,
  feather: 500,
};

// Obstacle sizes (collision boxes are shrunk a little in world.js, for fairness).
// Every size here is `w`/`h`: the same names the world, the renderer and the
// collision code all read.
export const OBSTACLE = {
  fence: { w: 46, h: 72 },
  haybale: { w: 74, h: 58 },
  oven: { w: 96, h: 88 },
  knife: { w: 30, h: 86 },
  mud: { w: 120, h: 16 },
};
export const PICKUP = {
  corn: { w: 36, h: 46 },
  pumpkin: { w: 48, h: 42 },
  feather: { w: 40, h: 30 },
};
