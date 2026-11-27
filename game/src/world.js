// Gobble Dash — the simulation. No DOM, no drawing, no sound: pure state, so the
// same file can be stepped in a browser, in the screenshot autopilot, or in a
// Node test. The turkey auto-runs to the right; the world scrolls left under it.
import { FIELD, GROUND_Y, RUN, SCORE, STEP, TURKEY, OBSTACLE, PICKUP } from './config.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;

export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;

const KNIFE_TELEGRAPH = 0.5;
const KNIFE_FALL_SPEED = 1500;

function shrink(box, frac) {
  const dx = box.w * frac;
  const dy = box.h * frac;
  return { x: box.x + dx, y: box.y + dy, w: box.w - dx * 2, h: box.h - dy * 2 };
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(seed) {
  let rng = createRandom(seed);
  const state = {};

  function reset() {
    rng = createRandom(seed);
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = RUN.startLives;
    state.farmerGap = RUN.startFarmerGap;
    state.speed = RUN.startSpeed;
    state.over = false;
    state.escaped = false;
    state.lastPickup = null;
    state.obstacles = [];
    state.pickups = [];
    state.spawnIn = 14;
    state.turkey = {
      x: TURKEY.startX,
      y: GROUND_Y - TURKEY.height,
      vy: 0,
      jumps: 0,
      sliding: 0,
      invulnerable: 0,
      onGround: true,
      inMud: false,
      runPhase: 0,
    };
  }

  function turkeyBox() {
    const t = state.turkey;
    const h = t.sliding > 0 ? TURKEY.height * 0.52 : TURKEY.height;
    return { x: t.x, y: t.y + (TURKEY.height - h), w: TURKEY.width, h };
  }

  function obstacleBox(o) {
    if (o.kind === 'oven' && o.flame > 0) {
      return { x: o.x, y: o.y - 45, w: o.w, h: o.h + 45 };
    }
    if (o.kind === 'knife') {
      return { x: o.x, y: o.y, w: o.w, h: o.h };
    }
    return { x: o.x, y: o.y, w: o.w, h: o.h };
  }

  function spawnPattern() {
    const d = state.distance;
    const roll = rng.next();
    const x0 = FIELD.width + rng.range(40, 180);
    const groundTop = (h) => GROUND_Y - h;
    if (d < 60) {
      // The first minute is gentle: one fence, then corn to learn the jump.
      if (state.obstacles.length === 0 && state.pickups.length === 0 && d < 25) {
        state.obstacles.push({ kind: 'fence', x: x0, y: groundTop(OBSTACLE.fence.h), ...OBSTACLE.fence });
      } else {
        state.pickups.push({ kind: 'corn', x: x0, y: groundTop(110), ...PICKUP.corn });
      }
      return;
    }
    if (roll < 0.2) {
      state.obstacles.push({ kind: 'fence', x: x0, y: groundTop(OBSTACLE.fence.h), ...OBSTACLE.fence });
      state.pickups.push({ kind: 'corn', x: x0 + 8, y: groundTop(150), ...PICKUP.corn });
    } else if (roll < 0.36) {
      state.obstacles.push({ kind: 'haybale', x: x0, y: groundTop(OBSTACLE.haybale.h), ...OBSTACLE.haybale });
      state.pickups.push({ kind: 'corn', x: x0 + 60, y: groundTop(46), ...PICKUP.corn });
      state.pickups.push({ kind: 'corn', x: x0 + 120, y: groundTop(46), ...PICKUP.corn });
    } else if (roll < 0.5) {
      const flame = rng.next() < 0.5 ? 0 : 0.9;
      state.obstacles.push({ kind: 'oven', x: x0, y: groundTop(OBSTACLE.oven.h), flame, cycle: rng.range(0, 2), ...OBSTACLE.oven });
    } else if (roll < 0.64) {
      const tx = Math.min(FIELD.width - 60, Math.max(80, state.turkey.x + rng.range(-240, 380)));
      state.obstacles.push({ kind: 'knife', x: tx, y: -OBSTACLE.knife.h, telegraph: KNIFE_TELEGRAPH, vy: 0, stuck: 0, ...OBSTACLE.knife });
    } else if (roll < 0.76) {
      state.obstacles.push({ kind: 'mud', x: x0, y: groundTop(OBSTACLE.mud.h), ...OBSTACLE.mud });
      state.pickups.push({ kind: 'corn', x: x0 + 40, y: groundTop(120), ...PICKUP.corn });
    } else if (roll < 0.88) {
      state.obstacles.push({ kind: 'fence', x: x0, y: groundTop(OBSTACLE.fence.h), ...OBSTACLE.fence });
      state.obstacles.push({ kind: 'haybale', x: x0 + 330, y: groundTop(OBSTACLE.haybale.h), ...OBSTACLE.haybale });
    } else if (roll < 0.95) {
      state.pickups.push({ kind: 'pumpkin', x: x0, y: groundTop(PICKUP.pumpkin.h), ...PICKUP.pumpkin });
      state.pickups.push({ kind: 'corn', x: x0 + 90, y: groundTop(46), ...PICKUP.corn });
      state.pickups.push({ kind: 'corn', x: x0 + 150, y: groundTop(46), ...PICKUP.corn });
    } else {
      state.pickups.push({ kind: 'feather', x: x0, y: groundTop(200), ...PICKUP.feather });
    }
  }

  // One fixed step. `move` is -1/0/1 (sideways), `actions` a bitmask of
  // ACTION_JUMP / ACTION_SLIDE. `attract` runs the title-screen idle: the turkey
  // jogs in place, nothing spawns, nothing can hurt it.
  function step(dt, move, actions, attract) {
    if (state.over || state.escaped) return 0;
    const t = state.turkey;
    state.time += dt;

    if (actions & ACTION_JUMP) {
      if (t.onGround) {
        t.vy = -TURKEY.jumpVelocity;
        t.jumps = 1;
        t.onGround = false;
        t.sliding = 0;
      } else if (t.jumps < 2) {
        t.vy = -TURKEY.doubleJumpVelocity;
        t.jumps = 2;
      }
    }
    if ((actions & ACTION_SLIDE) && t.onGround) t.sliding = TURKEY.slideSeconds;

    // Sideways dodge, inside the running band.
    t.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, t.x + move * 340 * dt));

    // Vertical physics.
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    const groundTop = GROUND_Y - TURKEY.height;
    if (t.y >= groundTop) {
      t.y = groundTop;
      t.vy = 0;
      t.onGround = true;
      t.jumps = 0;
    } else {
      t.onGround = false;
    }
    if (t.sliding > 0) t.sliding -= dt;
    if (t.invulnerable > 0) t.invulnerable -= dt;

    // Speed grows with distance; mud slows the run.
    const level = Math.floor(state.distance / 200);
    let speed = Math.min(RUN.maxSpeed, RUN.startSpeed + level * RUN.speedPer200m);
    const inMudNow = !attract && state.obstacles.some((o) => o.kind === 'mud' && overlaps(shrink(turkeyBox(), 0.1), shrink(obstacleBox(o), 0.05)));
    t.inMud = inMudNow;
    if (inMudNow) speed *= 0.55;
    state.speed = speed;

    const scroll = speed * RUN.pxPerMetre * dt;
    if (!attract) {
      state.distance += speed * dt;
      state.score += SCORE.perMetre * speed * dt;
    }
    t.runPhase += dt * (6 + speed);

    // The farmer: a hit lets him close in; clean running pulls away again.
    if (!attract) {
      state.farmerGap = Math.min(100, state.farmerGap + RUN.farmerRecoverPerSecond * dt);
      if (inMudNow) state.farmerGap -= RUN.mudFarmerGainPerSecond * dt;
    }

    // Move the world left, spawn ahead, drop what scrolled past.
    for (const o of state.obstacles) {
      o.x -= scroll;
      if (o.kind === 'oven') {
        o.cycle += dt;
        const phase = o.cycle % 2;
        o.flame = phase < 0.9 ? 1 : 0;
      }
      if (o.kind === 'knife') {
        if (o.telegraph > 0) {
          o.telegraph -= dt;
        } else if (o.stuck <= 0) {
          o.vy = KNIFE_FALL_SPEED;
          o.y += o.vy * dt;
          if (o.y >= GROUND_Y - 30) {
            o.y = GROUND_Y - 30;
            o.stuck = 0.7;
          }
        } else {
          o.stuck -= dt;
        }
      }
    }
    for (const p of state.pickups) p.x -= scroll;
    state.obstacles = state.obstacles.filter((o) => o.x + o.w > -80 && !(o.kind === 'knife' && o.stuck < -1));
    state.pickups = state.pickups.filter((p) => p.x + p.w > -80);

    if (!attract) {
      state.spawnIn -= speed * dt;
      if (state.spawnIn <= 0) {
        spawnPattern();
        state.spawnIn = Math.max(12, 28 - level * 1.6) + rng.range(0, 8);
      }
    }

    let events = 0;
    if (!attract) {
      // Pickups.
      const tb = shrink(turkeyBox(), 0.08);
      for (const p of state.pickups) {
        if (!p.taken && overlaps(tb, shrink(p, 0.05))) {
          p.taken = true;
          state.lastPickup = p.kind;
          if (p.kind === 'corn') state.score += SCORE.corn;
          if (p.kind === 'pumpkin') state.score += SCORE.pumpkin;
          if (p.kind === 'feather') {
            if (state.lives < RUN.maxLives) state.lives += 1;
            else state.score += SCORE.feather;
          }
          events |= EVENT_PICKUP;
        }
      }
      state.pickups = state.pickups.filter((p) => !p.taken);

      // Hits: one obstacle can only hurt an unguarded turkey.
      if (t.invulnerable <= 0) {
        for (const o of state.obstacles) {
          if (o.kind === 'knife' && (o.telegraph > 0 || o.stuck < -0.5)) continue;
          if (o.kind === 'mud') continue;
          if (overlaps(tb, shrink(obstacleBox(o), 0.12))) {
            state.lives -= 1;
            state.farmerGap -= RUN.hitFarmerGap;
            t.invulnerable = RUN.invulnerableSeconds;
            events |= EVENT_HIT;
            break;
          }
        }
      }

      if (state.lives <= 0 || state.farmerGap <= 0) {
        state.over = true;
        events |= EVENT_OVER;
      } else if (state.distance >= RUN.escapeMetres) {
        state.escaped = true;
        state.score += 1000;
        events |= EVENT_ESCAPED;
      }
    }
    return events;
  }

  reset();
  return { state, step, reset };
}
