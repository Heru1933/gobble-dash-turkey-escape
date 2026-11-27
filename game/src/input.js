// Keyboard, mouse and touch, reduced to one small shape per frame: which way the
// turkey should dodge, and which actions were pressed. The game reads it every
// frame; a press is reported once, then cleared.
import { ACTION_JUMP, ACTION_SLIDE } from './world.js';

export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let queued = 0;
  let move = 0;
  let pointerX = null;
  let pointerActiveUntil = 0;

  function press(action) {
    queued |= action;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') {
      press(ACTION_JUMP | ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      press(ACTION_SLIDE);
      event.preventDefault();
    } else if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
      keys.add('Left');
    } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
      keys.add('Right');
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      press(ACTION_PAUSE);
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') keys.delete('Left');
    if (event.code === 'ArrowRight' || event.code === 'KeyD') keys.delete('Right');
  }

  function pointerSteer(clientX) {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((clientX - rect.left) / rect.width) * canvas.width;
    pointerActiveUntil = performance.now() + 2500;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', (event) => pointerSteer(event.clientX));
  canvas.addEventListener('pointerdown', (event) => {
    pointerSteer(event.clientX);
    press(ACTION_JUMP | ACTION_CONFIRM);
  });

  return {
    // -1 / 0 / 1: keys win over the pointer; the pointer steers only briefly
    // after it moves, so a still mouse never fights the keyboard.
    direction(turkeyX) {
      if (keys.has('Left')) return -1;
      if (keys.has('Right')) return 1;
      if (keys.has('ArrowLeft')) return -1;
      if (keys.has('ArrowRight')) return 1;
      if (pointerX !== null && performance.now() < pointerActiveUntil) {
        if (pointerX < turkeyX - 24) return -1;
        if (pointerX > turkeyX + 24) return 1;
      }
      return 0;
    },
    takeActions() {
      const out = queued;
      queued = 0;
      // Holding Down slides; a fresh press is queued above.
      if (keys.has('ArrowDown') || keys.has('KeyS')) return out | ACTION_SLIDE;
      return out;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
