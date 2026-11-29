// Keyboard and mouse input: tracks held keys, reports fresh presses once,
// and turns the raw keys into one small input object per player each frame.
import { KEYS_P1, KEYS_P2 } from './config.js';

const ALL_CODES = new Set([
  ...Object.values(KEYS_P1),
  ...Object.values(KEYS_P2),
  'Enter', 'KeyR', 'KeyM', 'Space',
]);

/** Builds the per-frame input for both players from the physical keyboard. */
export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.onKeyDown = (event) => {
      if (ALL_CODES.has(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    this.onBlur = () => {
      this.held.clear();
      this.pressed.clear();
    };
    this.onMouseDown = (event) => {
      const rect = event.target.getBoundingClientRect();
      const scaleX = event.target.width / rect.width;
      const scaleY = event.target.height / rect.height;
      this.clicks.push({
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY,
      });
    };
  }

  attach(canvas) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    canvas.addEventListener('mousedown', this.onMouseDown);
  }

  /** One player's frame input from a key map: held directions plus fresh presses. */
  playerInput(map) {
    return {
      left: this.held.has(map.left),
      right: this.held.has(map.right),
      jump: this.pressed.has(map.jump),
      block: this.held.has(map.block),
      punch: this.pressed.has(map.punch),
      kick: this.pressed.has(map.kick),
      special: this.pressed.has(map.special),
    };
  }

  /** Both players' input for this frame, plus the shared keys. */
  frameInput() {
    const input = {
      p1: this.playerInput(KEYS_P1),
      p2: this.playerInput(KEYS_P2),
      start: this.pressed.has('Enter') || this.pressed.has('Space'),
      restart: this.pressed.has('KeyR'),
      mute: this.pressed.has('KeyM'),
      clicks: this.clicks.splice(0),
    };
    this.pressed.clear();
    return input;
  }
}

/** A scripted input source with the same shape as Keyboard.frameInput, for ?shot= scenes. */
export function scriptedInput(p1, p2) {
  const blank = () => ({
    left: false, right: false, jump: false, block: false,
    punch: false, kick: false, special: false,
  });
  return {
    p1: { ...blank(), ...p1 },
    p2: { ...blank(), ...p2 },
    start: false, restart: false, mute: false, clicks: [],
  };
}
