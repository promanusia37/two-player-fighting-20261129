// Physics helpers: box overlap, body separation and projectiles. No game rules
// live here, only the geometry the match steps on.
import { ARENA, GROUND_Y } from './config.js';

/** True when two axis-aligned boxes overlap. */
export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Push two standing fighters apart so their bodies never pass through each other. */
export function separateFighters(a, b) {
  if (a.state === 'ko' || b.state === 'ko') return;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x = Math.max(ARENA.left + 20, a.x - push * dir);
  b.x = Math.min(ARENA.right - 20, b.x + push * dir);
}

/** A fresh projectile (Kira's Ember Bolt) flying from x toward the facing side. */
export function spawnBolt(owner, x, y, facing, def) {
  return {
    kind: 'bolt', owner, x, y, vx: facing * def.projectileSpeed,
    radius: def.projectileRadius, damage: def.damage, knockback: def.knockback,
    hitstun: def.hitstun, hitstop: def.hitstop, life: 90, spin: 0,
  };
}

/** Step a projectile; returns false when it is spent (off screen or timed out). */
export function stepProjectile(p) {
  p.x += p.vx;
  p.spin += 0.3;
  p.life -= 1;
  return p.life > 0 && p.x > ARENA.left - 40 && p.x < ARENA.right + 40;
}

/** A particle: sparks, dust, embers and flame wisps share one shape. */
export function makeParticle(x, y, vx, vy, life, size, color, gravity = 0) {
  return { x, y, vx, vy, life, maxLife: life, size, color, gravity };
}

/** Step a particle; returns false when its life runs out. */
export function stepParticle(p) {
  p.vy += p.gravity;
  p.x += p.vx;
  p.y += p.vy;
  p.life -= 1;
  return p.life > 0 && p.y < GROUND_Y + 4;
}
