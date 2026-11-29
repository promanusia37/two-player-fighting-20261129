[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/promanusia37/two-player-fighting-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/promanusia37/two-player-fighting-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

A complete two-player fighting game that runs in a desktop browser from
static files, no network request. Two original fighters meet on a sunset dojo
rooftop: **Kira the Ember Fox** (fast, throws fire bolts) against **Bram the
Stone Badger** (slow, heavy, lunges shoulder-first). Best of three rounds,
first to two round wins takes the match.

## How to play

Open `game/index.html` through any static server (for example
`node serve.ts`, then http://localhost:8080) and click **FIGHT!** or press
Enter. Two players share one keyboard:

| | Player 1 — Kira | Player 2 — Bram |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | , |
| Kick | G | . |
| Special | H | / |
| Restart / rematch | R | R |
| Mute | M | M |

## The fight

- **Punch** — fast, short reach, light damage.
- **Kick** — slower, longer reach, heavier damage and knockback.
- **Special** — costs 25 meter. Kira throws an **Ember Bolt** projectile;
  Bram charges with a **Stone Rush** lunge. Meter builds as you deal and
  take damage.
- **Block** — hold back toward your opponent's guard to soak a hit for 1
  chip damage. Blocking reads in the sprites: guard up, sparks blue.
- Hits freeze the action for a few frames (hitstop), heavy hits shake the
  screen, and sparks burst at the contact point.
- A round ends on KO or when the 60-second timer runs out (higher health
  wins; a tie replays the round). The winner strikes a victory pose and the
  match screen offers a rematch — click it or press R.

Sound effects are synthesized live with WebAudio; there are no audio files
and nothing is fetched from the network.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game: `index.html`, `style.css`, and `src/`:
  `config.js` (arena, rules, fighters, moves), `input.js` (keyboard/mouse),
  `fighters.js` (fighter state machine), `physics.js` (boxes, projectiles,
  particles), `game.js` (match flow, rounds, hit detection), `render.js`
  (stage, fighters, HUD), `audio.js` (synthesized sound), `shots.js`
  (scripted screenshot scenes), `main.js` (bootstrap).
- `screenshots/` — real renders of the game running in a browser.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
