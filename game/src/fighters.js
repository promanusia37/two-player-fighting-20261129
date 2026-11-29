// Fighters: one fighter's body, state machine and moves. A fighter is plain data;
// the match in game.js steps it, checks its attacks and draws it.
import { ARENA, GRAVITY, GROUND_Y, MOVE_KICK, MOVE_PUNCH } from './config.js';

/** A fresh fighter standing at x, facing the given direction. */
export function createFighter(def, x, facing) {
  return {
    def,
    x, y: GROUND_Y, vx: 0, vy: 0, facing,
    hp: 100, meter: 0, roundWins: 0,
    state: 'idle', stateTime: 0,
    attack: null, attackClock: 0, hasHit: false,
    onGround: true, blocking: false, walkPhase: 0, flash: 0, koPose: 0,
  };
}

/** The fighter's body box, used for being hit. */
export function bodyBox(f) {
  const w = f.def.width;
  const h = f.state === 'ko' ? 34 : f.def.height;
  return { x: f.x - w / 2, y: f.y - h, w, h };
}

/** The box a move threatens while its active frames run. */
export function attackBox(f) {
  const move = f.attack;
  if (!move) return null;
  // The bolt's damage travels with its projectile, not with Kira's hands.
  if (move.key === 'bolt') return null;
  const reach = move.range;
  const top = f.y - f.def.height + 18;
  if (move.key === 'rush') return { x: f.facing === 1 ? f.x - 10 : f.x - reach, y: top, w: reach, h: 62 };
  return {
    x: f.facing === 1 ? f.x : f.x - reach,
    y: move.key === 'kick' ? top + 22 : top,
    w: reach,
    h: move.key === 'kick' ? 30 : 26,
  };
}

/** Start a move: sets the attack state and its clock. Returns false when busy. */
export function startAttack(f, move) {
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko' || !f.onGround) return false;
  if (move.meterCost && f.meter < move.meterCost) return false;
  if (move.meterCost) f.meter -= move.meterCost;
  f.attack = move;
  f.attackClock = 0;
  f.hasHit = false;
  f.boltFired = false;
  f.state = 'attack';
  f.stateTime = 0;
  f.vx = 0;
  return true;
}

/** Is the move inside its active frames right now? */
export function attackIsActive(f) {
  if (!f.attack) return false;
  return f.attackClock >= f.attack.startup && f.attackClock < f.attack.startup + f.attack.active;
}

/** Apply a landed move to the defender. Returns 'ko' when the defender falls. */
export function applyHit(defender, move, attacker, blocked) {
  const chip = blocked ? 1 : 0;
  defender.hp = Math.max(0, defender.hp - (blocked ? chip : move.damage));
  defender.meter = Math.min(100, defender.meter + (blocked ? 4 : 8));
  attacker.meter = Math.min(100, attacker.meter + (blocked ? 3 : 10));
  defender.flash = 5;
  if (defender.hp <= 0) {
    defender.state = 'ko';
    defender.stateTime = 0;
    defender.vx = defender.facing * -6;
    defender.koPose = 0;
    return 'ko';
  }
  if (blocked) {
    defender.state = 'block';
    defender.stateTime = 0;
    defender.vx = defender.facing * -1.5;
    defender.hitstunLeft = 6;
  } else {
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.hitstunLeft = move.hitstun;
    defender.vx = defender.facing * -move.knockback * defender.def.weight;
  }
  return blocked ? 'blocked' : 'hit';
}

/**
 * Step one fighter for a frame: movement, jumping, blocking, attack clocks and
 * gravity. Hit checks live in game.js, which owns both fighters and the sparks.
 */
export function updateFighter(f, input, foe) {
  if (f.flash > 0) f.flash -= 1;
  if (f.state === 'ko') {
    f.koPose = Math.min(1, f.koPose + 0.06);
    f.vx *= 0.8;
    f.x += f.vx;
    f.x = Math.max(ARENA.left + 20, Math.min(ARENA.right - 20, f.x));
    return;
  }
  if (f.state === 'win') {
    f.stateTime += 1;
    return;
  }
  if (f.state === 'hit' || f.state === 'block') {
    f.stateTime += 1;
    const stun = f.hitstunLeft ?? 0;
    if (f.stateTime >= stun && f.state !== 'block') {
      f.state = 'idle';
      f.stateTime = 0;
    }
    if (f.state === 'block' && !input.block) {
      f.state = 'idle';
      f.stateTime = 0;
    }
    f.x += f.vx;
    f.vx *= 0.8;
    f.x = Math.max(ARENA.left + 20, Math.min(ARENA.right - 20, f.x));
    return;
  }
  if (f.state === 'attack') {
    f.attackClock += 1;
    const move = f.attack;
    if (move.key === 'rush' && f.attackClock >= move.startup && f.attackClock < move.startup + move.active) {
      f.vx = f.facing * move.lungeSpeed;
    } else {
      f.vx = 0;
    }
    f.x += f.vx;
    f.x = Math.max(ARENA.left + 20, Math.min(ARENA.right - 20, f.x));
    if (f.attackClock >= move.startup + move.active + move.recovery) {
      f.attack = null;
      f.state = 'idle';
      f.stateTime = 0;
    }
    return;
  }

  // Idle / walk / jump: full control.
  f.facing = foe.x >= f.x ? 1 : -1;
  f.blocking = false;
  if (f.onGround && input.block) {
    f.state = 'block';
    f.stateTime = 0;
    f.blocking = true;
    f.vx = 0;
  } else if (f.onGround && input.jump) {
    f.vy = f.def.jumpVelocity;
    f.onGround = false;
    f.state = 'jump';
    f.stateTime = 0;
  } else if (input.left || input.right) {
    const dir = input.left ? -1 : 1;
    f.vx = dir * f.def.speed;
    f.state = 'walk';
    f.walkPhase += 0.25;
  } else {
    f.vx = 0;
    f.state = f.onGround ? 'idle' : 'jump';
  }
  if (input.punch) startAttack(f, MOVE_PUNCH);
  else if (input.kick) startAttack(f, MOVE_KICK);
  else if (input.special) startAttack(f, f.def.special);

  f.vy += GRAVITY;
  f.y += f.vy;
  f.x += f.vx;
  if (f.y >= GROUND_Y) {
    f.y = GROUND_Y;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') { f.state = 'idle'; f.stateTime = 0; }
  } else {
    f.onGround = false;
  }
  f.x = Math.max(ARENA.left + 20, Math.min(ARENA.right - 20, f.x));
  f.stateTime += 1;
}
