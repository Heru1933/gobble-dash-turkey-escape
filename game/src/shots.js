// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a simple
// autopilot (jump the fence, sidestep the falling knife, chase the corn when it
// is safe), so the frame is what a real game looks like — and the same seed
// always gives the same frame.
import { FIELD, GROUND_Y, STEP, TURKEY } from './config.js';
import { ACTION_JUMP, ACTION_SLIDE, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const END_LIMIT_SECONDS = 300;
const SAMPLE = 1 / 30;

/** The nearest obstacle the turkey could hit in the next `ahead` pixels. */
function threatAhead(state, ahead) {
  const t = state.turkey;
  let best = null;
  for (const o of state.obstacles) {
    if (o.kind === 'mud') continue;
    if (o.kind === 'knife' && o.telegraph > 0) continue;
    const gap = o.x - (t.x + 60);
    if (gap < -40 || gap > ahead) continue;
    if (!best || o.x < best.x) best = o;
  }
  return best;
}

/** A knife whose blade is over the turkey's lane: still telegraphed above, or
 * already falling toward it. Either way, sidestep. */
function knifeOverTurkey(state) {
  const t = state.turkey;
  for (const o of state.obstacles) {
    if (o.kind !== 'knife') continue;
    if (o.stuck > 0) continue;
    if (o.telegraph > 0) {
      if (o.x < t.x + 80 && o.x + o.w > t.x - 20) return o;
    } else if (o.y < t.y + TURKEY.height && o.x < t.x + 80 && o.x + o.w > t.x - 20) {
      return o;
    }
  }
  return null;
}

/** The lowest corn or pumpkin worth chasing, if it is roughly at ground level. */
function foodAhead(state) {
  const t = state.turkey;
  let best = null;
  for (const p of state.pickups) {
    if (p.taken || p.kind === 'feather') continue;
    const gap = p.x - t.x;
    if (gap < -20 || gap > 420) continue;
    if (!best || p.x < best.x) best = p;
  }
  return best;
}

/**
 * Steer one step. `lookAhead` is the jump window in pixels: a good pilot jumps
 * when a threat is that far ahead; a hurried one sees it late and stumbles
 * (the chase and end scenes want the farmer to win). The pilot also jumps for
 * food hanging in its jump arc when nothing threatens it. Knife dodges and
 * jumps combine: a falling knife never stops the pilot jumping a fence.
 */
function autopilot(state, lookAhead) {
  const t = state.turkey;
  let move = 0;
  let actions = 0;
  const knife = knifeOverTurkey(state);
  if (knife) {
    move = knife.x + knife.w / 2 < t.x + 44 ? 1 : -1;
  }
  const threat = threatAhead(state, lookAhead);
  if (threat) {
    const gap = threat.x - (t.x + 60);
    if (threat.kind === 'mud') {
      if (t.onGround) actions |= ACTION_JUMP;
    } else if (t.onGround) {
      actions |= ACTION_JUMP;
    } else if (t.jumps === 1 && gap < 110 && t.vy > -200) {
      // Airborne from an earlier jump with another threat already close:
      // spend the double jump rather than land on it.
      actions |= ACTION_JUMP;
    }
  } else {
    const food = foodAhead(state);
    if (food) {
      const centre = t.x + 44;
      const target = food.x + food.w / 2;
      if (target > centre + 14) move = 1;
      else if (target < centre - 14) move = -1;
      // Food hanging in the jump arc: jump for it when it is close.
      if (food.y < GROUND_Y - 90 && food.x - t.x > 40 && food.x - t.x < 190 && t.onGround) {
        actions |= ACTION_JUMP;
      }
    }
  }
  return { move, actions };
}

/** How many obstacles and pickups are on screen right now. */
function visibleItems(state) {
  let n = 0;
  for (const o of state.obstacles) if (o.x + o.w > 0 && o.x < FIELD.width) n += 1;
  for (const p of state.pickups) if (!p.taken && p.x + p.w > 0 && p.x < FIELD.width) n += 1;
  return n;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Unknown names stage the title screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, 0, 0, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // At least 20 seconds in, and stop on a busy frame: the screenshot must
    // show obstacles and food, not an empty stretch of farm.
    for (let i = 0; i < 40 / STEP; i += 1) {
      const { move, actions } = autopilot(world.state, 140);
      const events = world.step(STEP, move, actions, false);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
      if (world.state.time >= 20 && visibleItems(world.state) >= 3) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'chase') {
    // A hurried run until the turkey stumbles twice: the farmer closes right
    // in. Then it recovers and runs on, with the chase at its tensest.
    let hits = 0;
    for (let i = 0; i < 30 / STEP; i += 1) {
      const { move, actions } = autopilot(world.state, 30);
      const events = world.step(STEP, move, actions, false);
      if (events & EVENT_HIT) hits += 1;
      if (events & (EVENT_OVER | EVENT_ESCAPED) || hits >= 2) break;
    }
    for (let i = 0; i < 1.5 / STEP; i += 1) {
      const { move, actions } = autopilot(world.state, 140);
      if (world.step(STEP, move, actions, false) & (EVENT_OVER | EVENT_ESCAPED)) break;
    }
    for (let i = 0; i < 3 / STEP; i += 1) {
      const { move, actions } = autopilot(world.state, 140);
      const events = world.step(STEP, move, actions, false);
      if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
      if (visibleItems(world.state) >= 2) break;
    }
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: a hurried run, like the starter's — the pilot sees threats late, the
  // farmer catches up, and the frame is the caught screen with a real score.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    const { move, actions } = autopilot(world.state, 55);
    const events = world.step(STEP, move, actions, false);
    if (events & EVENT_ESCAPED) return { screen: SCREEN_ESCAPED, best: world.state.score };
    if (events & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
