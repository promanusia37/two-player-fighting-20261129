// The match: phases, rounds, timer, hit detection and the round/match flow.
// A match is title -> intro -> fight -> round end -> ... -> match end, and it
// steps one fixed frame at a time from the input both players gave it.
import {
  ARENA, FPS, FIGHTER_DEFS, GROUND_Y, REMATCH_BUTTON, ROUNDS_TO_WIN,
  START_BUTTON, TIMER_SECONDS, VIEW,
} from './config.js';
import {
  applyHit, attackBox, attackIsActive, bodyBox, createFighter, updateFighter,
} from './fighters.js';
import {
  boxesOverlap, makeParticle, separateFighters, spawnBolt, stepParticle,
  stepProjectile,
} from './physics.js';
import { scriptedInput } from './input.js';

const BLANK = () => scriptedInput({}, {});
const INTRO_FRAMES = 80;
const ROUND_END_FRAMES = 120;

/** Is a point inside a canvas button rect? */
export function pointInButton(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

export class Match {
  constructor(sfx) {
    this.sfx = sfx;
    this.phase = 'title';
    this.phaseTime = 0;
    this.round = 1;
    this.timerFrames = TIMER_SECONDS * FPS;
    this.p1 = createFighter(FIGHTER_DEFS.kira, 320, 1);
    this.p2 = createFighter(FIGHTER_DEFS.bram, 640, -1);
    this.projectiles = [];
    this.particles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.banner = null;
    this.emberClock = 0;
    this.winner = null;
    this.roundWinner = null;
    this.time = 0;
  }

  resetMatch() {
    this.p1 = createFighter(FIGHTER_DEFS.kira, 320, 1);
    this.p2 = createFighter(FIGHTER_DEFS.bram, 640, -1);
    this.projectiles = [];
    this.particles = [];
    this.hitstop = 0;
    this.shake = 0;
    this.banner = null;
    this.winner = null;
    this.roundWinner = null;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.x = 320; this.p1.y = GROUND_Y; this.p1.hp = 100; this.p1.meter = 0;
    this.p1.state = 'idle'; this.p1.attack = null; this.p1.vx = 0; this.p1.vy = 0;
    this.p2.x = 640; this.p2.y = GROUND_Y; this.p2.hp = 100; this.p2.meter = 0;
    this.p2.state = 'idle'; this.p2.attack = null; this.p2.vx = 0; this.p2.vy = 0;
    this.p1.facing = 1; this.p2.facing = -1;
    this.projectiles = [];
    this.timerFrames = TIMER_SECONDS * FPS;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.banner = { text: `ROUND ${this.round}`, sub: 'First to 2 round wins takes the match', t: 0 };
  }

  /** A burst of hit sparks at the contact point. */
  burstSparks(x, y, color, count = 14) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 2 + Math.random() * 5;
      this.particles.push(makeParticle(
        x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 1,
        12 + Math.random() * 10, 2 + Math.random() * 3, color, 0.15,
      ));
    }
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push(makeParticle(
        x + (Math.random() - 0.5) * 30, y - 2, (Math.random() - 0.5) * 2, -0.5 - Math.random(),
        16 + Math.random() * 8, 2 + Math.random() * 2, 'rgba(200,170,130,0.7)', 0.05,
      ));
    }
  }

  /** Resolve one attacker's active frames against the defender. */
  checkAttack(attacker, defender) {
    if (!attackIsActive(attacker) || attacker.hasHit) return;
    const box = attackBox(attacker);
    if (!box || !boxesOverlap(box, bodyBox(defender))) return;
    attacker.hasHit = true;
    const move = attacker.attack;
    const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
    const midX = defender.facing === 1 ? bodyBox(defender).x : bodyBox(defender).x + bodyBox(defender).w;
    const hitX = attacker.facing === 1 ? box.x + box.w : box.x;
    const hitY = box.y + box.h / 2;
    const result = applyHit(defender, move, attacker, blocked);
    if (blocked) {
      this.sfx.block();
      this.burstSparks(hitX, hitY, '#cfe8ff', 8);
      this.hitstop = 2;
    } else {
      if (move.key === 'kick' || move.key === 'rush') this.sfx.kick(); else this.sfx.punch();
      this.burstSparks(hitX, hitY, attacker.def.accent, move.key === 'punch' ? 12 : 20);
      this.hitstop = move.hitstop;
      this.shake = move.key === 'punch' ? 3 : 7;
    }
    if (result === 'ko') this.endRound(attacker, 'K.O.!');
    void midX;
  }

  /** Step projectiles and check them against their target. */
  checkProjectiles() {
    const survivors = [];
    for (const p of this.projectiles) {
      const target = p.owner === this.p1 ? this.p2 : this.p1;
      const box = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
      if (boxesOverlap(box, bodyBox(target)) && target.state !== 'ko') {
        const blocked = target.state === 'block' && target.facing === -p.vx / Math.abs(p.vx);
        const result = applyHit(target, { damage: p.damage, knockback: p.knockback, hitstun: p.hitstun }, p.owner, blocked);
        if (blocked) {
          this.sfx.block();
          this.burstSparks(p.x, p.y, '#cfe8ff', 8);
        } else {
          this.sfx.punch();
          this.burstSparks(p.x, p.y, '#ff8c2c', 16);
          this.hitstop = p.hitstop;
          this.shake = 5;
        }
        if (result === 'ko') this.endRound(p.owner, 'K.O.!');
        continue;
      }
      if (stepProjectile(p)) survivors.push(p);
    }
    this.projectiles = survivors;
  }

  /** Award the round and move to the round-end banner. */
  endRound(winner, how) {
    if (this.phase !== 'fight') return;
    this.roundWinner = winner;
    this.winner = winner;
    winner.roundWins += 1;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateTime = 0; }
    winner.state = 'win';
    winner.stateTime = 0;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.banner = { text: how, sub: `${winner.def.name} takes Round ${this.round}`, t: 0 };
    this.sfx.ko();
    this.shake = 10;
  }

  endRoundDraw() {
    if (this.phase !== 'fight') return;
    this.roundWinner = null;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.banner = { text: 'DRAW', sub: 'Even on health — the round is fought again', t: 0 };
    this.sfx.bell();
  }

  update(input) {
    this.time += 1;
    if (input.mute) this.sfx.toggleMute();
    if (this.banner) this.banner.t += 1;
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.4) this.shake = 0;

    // Ambient embers drift up over the stage in every phase.
    this.emberClock += 1;
    if (this.emberClock % 14 === 0) {
      this.particles.push(makeParticle(
        ARENA.left + Math.random() * (ARENA.right - ARENA.left),
        GROUND_Y + 10, (Math.random() - 0.5) * 0.4, -0.6 - Math.random() * 0.8,
        90 + Math.random() * 60, 1.5 + Math.random() * 2,
        Math.random() < 0.5 ? 'rgba(255,150,60,0.8)' : 'rgba(255,210,62,0.7)', -0.01,
      ));
    }
    this.particles = this.particles.filter(stepParticle);

    if (this.phase === 'title') {
      for (const click of input.clicks) {
        if (pointInButton(click, START_BUTTON)) { this.sfx.ensure(); this.resetMatch(); return; }
      }
      if (input.start) { this.sfx.ensure(); this.resetMatch(); return; }
      const blank = BLANK();
      updateFighter(this.p1, blank.p1, this.p2);
      updateFighter(this.p2, blank.p2, this.p1);
      this.phaseTime += 1;
      return;
    }

    if (this.phase === 'intro') {
      this.phaseTime += 1;
      if (this.phaseTime === 45) {
        this.banner = { text: 'FIGHT!', sub: '', t: 0 };
        this.sfx.round();
      }
      if (this.phaseTime >= INTRO_FRAMES) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.banner = null;
      }
      const blank = BLANK();
      updateFighter(this.p1, blank.p1, this.p2);
      updateFighter(this.p2, blank.p2, this.p1);
      return;
    }

    if (this.phase === 'fight') {
      if (this.hitstop > 0) {
        this.hitstop -= 1;
        return;
      }
      this.timerFrames -= 1;
      if (this.timerFrames <= 0) {
        this.timerFrames = 0;
        if (this.p1.hp === this.p2.hp) this.endRoundDraw();
        else this.endRound(this.p1.hp > this.p2.hp ? this.p1 : this.p2, 'TIME UP');
        return;
      }
      // Kira's bolt leaves her hands on the first active frame.
      for (const f of [this.p1, this.p2]) {
        if (f.state === 'attack' && f.attack && f.attack.key === 'bolt' && !f.boltFired
          && f.attackClock >= f.attack.startup) {
          f.boltFired = true;
          this.projectiles.push(spawnBolt(
            f, f.x + f.facing * 40, f.y - f.def.height + 42, f.facing, f.attack,
          ));
          this.sfx.special();
        }
        if (f.state === 'attack' && f.attack && f.attack.key === 'rush'
          && f.attackClock === f.attack.startup) this.sfx.special();
      }
      updateFighter(this.p1, input.p1, this.p2);
      updateFighter(this.p2, input.p2, this.p1);
      separateFighters(this.p1, this.p2);
      this.checkAttack(this.p1, this.p2);
      this.checkAttack(this.p2, this.p1);
      this.checkProjectiles();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseTime += 1;
      updateFighter(this.p1, BLANK().p1, this.p2);
      updateFighter(this.p2, BLANK().p2, this.p1);
      if (this.phaseTime >= ROUND_END_FRAMES) {
        if (this.winner && this.winner.roundWins >= ROUNDS_TO_WIN) {
          this.phase = 'matchEnd';
          this.phaseTime = 0;
          this.banner = { text: `${this.winner.def.name} WINS!`, sub: 'Champion of the Ember Clash', t: 0 };
          this.sfx.bell();
        } else {
          if (this.roundWinner) this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.phaseTime += 1;
      for (const click of input.clicks) {
        if (pointInButton(click, REMATCH_BUTTON)) { this.sfx.ensure(); this.resetMatch(); return; }
      }
      if (input.restart || input.start) { this.sfx.ensure(); this.resetMatch(); return; }
      updateFighter(this.p1, BLANK().p1, this.p2);
      updateFighter(this.p2, BLANK().p2, this.p1);
    }
  }

  /** Seconds left on the round clock, for the HUD. */
  get timerSeconds() {
    return Math.ceil(this.timerFrames / FPS);
  }

  /** True once a champion has been decided. */
  get matchOver() {
    return this.phase === 'matchEnd';
  }
}
