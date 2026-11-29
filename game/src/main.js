// Bootstrap: wires the canvas, keyboard and sound to the match, runs the
// fixed-step loop, and freezes on a staged frame when ?shot= is given.
import { VIEW } from './config.js';
import { Match } from './game.js';
import { Keyboard } from './input.js';
import { drawMatch } from './render.js';
import { stageShot } from './shots.js';
import { Sfx } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const sfx = new Sfx();
const match = new Match(sfx);
const keyboard = new Keyboard();
keyboard.attach(canvas);

// Play-testing hook: the headless browser reads match state through this.
window.__emberClash = { match, sfx };

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  stageShot(shot, match);
  drawMatch(ctx, match);
  document.title = `Ember Clash — ${shot}`;
} else {
  const STEP_MS = 1000 / 60;
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= STEP_MS) {
      acc -= STEP_MS;
      match.update(keyboard.frameInput());
    }
    drawMatch(ctx, match);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
