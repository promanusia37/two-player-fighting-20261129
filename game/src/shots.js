// Screenshot scenes behind ?shot=start|fight|special|ko. Each scene plays the
// real match forward from a fresh round with scripted inputs, then freezes on
// the frame that shows the game at its best — so every screenshot is a real
// render of the game's own code, and the same scene always gives the same frame.
import { scriptedInput } from './input.js';

const INTRO_FRAMES = 80;

/** Step the match through its round intro into the fight phase. */
function skipIntro(match) {
  for (let i = 0; i < INTRO_FRAMES; i += 1) match.update(scriptedInput({}, {}));
}

/** Put the fighters nose to nose with worn-down health bars. */
function setClash(match, p1hp, p2hp) {
  match.p1.x = 430;
  match.p2.x = 505;
  match.p1.y = match.p2.y = 470;
  match.p1.hp = p1hp;
  match.p2.hp = p2hp;
  match.p1.meter = 45;
  match.p2.meter = 60;
  match.p1.facing = 1;
  match.p2.facing = -1;
  match.timerFrames = 47 * 60;
}

/**
 * Set `match` to the named scene and freeze it there: start (title screen),
 * fight (a kick landing, sparks flying), special (an Ember Bolt mid-flight
 * against a blocking Bram), or ko (Bram down, K.O. banner up).
 */
export function stageShot(name, match) {
  if (name === 'fight') {
    match.resetMatch();
    skipIntro(match);
    setClash(match, 68, 74);
    match.update(scriptedInput({ kick: true }, {}));
    // Step past the hitstop so the white hit-flash has faded but the sparks
    // and Bram's recoil are still on screen.
    for (let i = 0; i < 20; i += 1) match.update(scriptedInput({}, {}));
    return;
  }
  if (name === 'special') {
    match.resetMatch();
    skipIntro(match);
    match.p1.x = 300;
    match.p2.x = 720;
    match.p1.hp = 82;
    match.p2.hp = 90;
    match.p1.meter = 100;
    match.p2.meter = 35;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.timerFrames = 52 * 60;
    match.update(scriptedInput({ special: true }, { block: true }));
    for (let i = 0; i < 26; i += 1) match.update(scriptedInput({}, { block: true }));
    return;
  }
  if (name === 'ko') {
    match.resetMatch();
    skipIntro(match);
    setClash(match, 71, 5);
    match.update(scriptedInput({ punch: true }, {}));
    let guard = 0;
    while (match.phase === 'fight' && guard < 120) {
      match.update(scriptedInput({}, {}));
      guard += 1;
    }
    for (let i = 0; i < 30; i += 1) match.update(scriptedInput({}, {}));
    return;
  }
  // Anything else is the title screen, which the fresh match already shows.
}
