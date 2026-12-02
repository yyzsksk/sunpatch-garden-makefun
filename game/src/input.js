// Keyboard and pointer input. Held keys steer the gardener; one-shot
// presses are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_NEXT_DAY = 4;
export const ACTION_DELIVER = 8;
export const ACTION_TOOL_SEED = 16;
export const ACTION_TOOL_WATER = 32;
export const ACTION_TOOL_HARVEST = 64;
export const ACTION_TOOL_TEND = 128;
export const ACTION_SEED_1 = 256;
export const ACTION_SEED_2 = 512;
export const ACTION_SEED_3 = 1024;
export const ACTION_SEED_4 = 2048;
export const ACTION_SEED_5 = 4096;
export const ACTION_SEED_6 = 8192;
export const ACTION_INTERACT = 16384;
export const ACTION_HELP = 32768;
export const ACTION_SEED_7 = 65536;
export const ACTION_SEED_8 = 131072;

const KEY_ACTIONS = new Map([
  ['Space', ACTION_CONFIRM | ACTION_INTERACT],
  ['Enter', ACTION_CONFIRM],
  ['KeyP', ACTION_PAUSE],
  ['Escape', ACTION_PAUSE],
  ['KeyN', ACTION_NEXT_DAY],
  ['KeyD', ACTION_DELIVER],
  ['KeyQ', ACTION_TOOL_SEED],
  ['KeyW', ACTION_TOOL_WATER],
  ['KeyH', ACTION_TOOL_HARVEST],
  ['KeyT', ACTION_TOOL_TEND],
  ['Digit1', ACTION_SEED_1],
  ['Digit2', ACTION_SEED_2],
  ['Digit3', ACTION_SEED_3],
  ['Digit4', ACTION_SEED_4],
  ['Digit5', ACTION_SEED_5],
  ['Digit6', ACTION_SEED_6],
  ['Digit7', ACTION_SEED_7],
  ['Digit8', ACTION_SEED_8],
  ['Slash', ACTION_HELP],
]);

const HELD = new Map([
  ['ArrowLeft', [-1, 0]], ['KeyA', [-1, 0]],
  ['ArrowRight', [1, 0]], ['KeyD', [1, 0]],
  ['ArrowUp', [0, -1]],
  ['ArrowDown', [0, 1]],
]);

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    // Walking uses the arrows and A/D; D doubles as Deliver on a tap only
    // when it is not being held to walk, which the loop resolves by timing.
    if (HELD.has(event.code)) held.add(event.code);
    const action = KEY_ACTIONS.get(event.code);
    if (action !== undefined) {
      if (!event.repeat) actions |= action;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => { held.delete(event.code); });
  window.addEventListener('blur', () => { held.clear(); });

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    };
  });

  return {
    /** The gardener's walking direction from the held keys. */
    direction() {
      let x = 0; let y = 0;
      for (const code of held) {
        const [dx, dy] = HELD.get(code);
        x += dx; y += dy;
      }
      return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last click as a fraction of the canvas, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
