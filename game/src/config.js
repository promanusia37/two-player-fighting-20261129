// Ember Clash — shared constants: arena, match rules, fighter definitions and move data.
// Every number the fight balances on lives here, so tuning never means hunting
// through the update or draw code.
export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 470;
export const ARENA = { left: 40, right: 920 };
export const GRAVITY = 0.9;
export const TIMER_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const FPS = 60;

// On-screen buttons (canvas coordinates). Render draws them, game logic tests clicks.
export const START_BUTTON = { x: 380, y: 428, w: 200, h: 54 };
export const REMATCH_BUTTON = { x: 380, y: 400, w: 200, h: 54 };

// One move: how far it reaches, how hard it hits, and how long each beat lasts (frames).
export const MOVE_PUNCH = {
  key: 'punch', label: 'Punch', range: 62, damage: 5,
  startup: 4, active: 3, recovery: 9, knockback: 3, hitstun: 12, hitstop: 3,
};
export const MOVE_KICK = {
  key: 'kick', label: 'Kick', range: 92, damage: 9,
  startup: 8, active: 4, recovery: 14, knockback: 6, hitstun: 16, hitstop: 5,
};
// Specials differ per fighter: Kira throws a fire bolt, Bram lunges shoulder-first.
export const MOVE_BOLT = {
  key: 'bolt', label: 'Ember Bolt', range: 999, damage: 8, meterCost: 25,
  startup: 10, active: 2, recovery: 16, knockback: 5, hitstun: 16, hitstop: 4,
  projectileSpeed: 8, projectileRadius: 12,
};
export const MOVE_RUSH = {
  key: 'rush', label: 'Stone Rush', range: 150, damage: 12, meterCost: 25,
  startup: 10, active: 8, recovery: 18, knockback: 10, hitstun: 20, hitstop: 6,
  lungeSpeed: 11,
};

// The two fighters. Original characters, drawn from shapes in render.js.
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8632c', dark: '#a83c14', light: '#ffb347', accent: '#ffd23e',
    skin: '#f7c98b', hair: '#ff7a1a',
    width: 58, height: 108, speed: 3.4, jumpVelocity: -15.5, weight: 1.0,
    special: MOVE_BOLT, specialLabel: 'Ember Bolt (projectile)',
    blurb: 'Fast paws, long reach, fire at range.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Badger',
    body: '#3f7d6b', dark: '#24584b', light: '#8fd6bd', accent: '#d8e6df',
    skin: '#e8e2d4', hair: '#2c4a42',
    width: 72, height: 118, speed: 2.5, jumpVelocity: -14.0, weight: 0.7,
    special: MOVE_RUSH, specialLabel: 'Stone Rush (lunging charge)',
    blurb: 'Slow, heavy, and impossible to push around.',
  },
};

// Keyboard map. P1 on WASD + F/G/H, P2 on arrows + comma/period/slash.
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};
