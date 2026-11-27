[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sibetzy07/turkey-run-game-01-rektc/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sibetzy07/turkey-run-game-01-rektc/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Play the bounty: https://make.fun/bounty/turkey-run-game-01

# Gobble Run — A Turkey's Great Escape

A complete, original 2D canvas turkey escape game. Thanksgiving is coming:
you are the turkey, the farmer is right behind you with his net, the oven is
hot, and the carving knife is falling. Run 1200 metres from the farmyard,
through the golden field and into the farmhouse kitchen, to reach the forest —
or be dinner.

## Play

- **Move:** A / D or arrow keys, or steer with the mouse
- **Jump:** Space, Up, W, or click / tap
- **Slide:** S or Down (ducks under a stuck blade)
- **Pause:** P — **Mute:** M — **Restart:** R or Enter

Dodge fences, hay bales and the rolling oven by jumping; dodge falling
carving knives by moving away from their red landing ring. Grab corn for
+25 points; a tight jump over an obstacle is a near miss (+50) and pushes
the farmer back. Lose all 3 hearts, or let the farmer close the gap, and
you are caught. Reach 1200m and you escape.

## Files

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/main.js` — loop, input, states, HUD, scoring, `?shot=` modes
- `game/src/config.js` — tuning and the three stages
- `game/src/rng.js` — seeded randomness
- `game/src/audio.js` — synthesized WebAudio sounds (no audio files)
- `game/src/turkey.js` — the player: physics, poses, drawing
- `game/src/farmer.js` — the chaser: gap, lurches, drawing
- `game/src/obstacles.js` — fences, hay bales, oven, knives, corn, spawner
- `game/src/world.js` — sky, hills, barn, kitchen, ground, particles, popups
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — dev server: `node serve.ts`, then open http://localhost:8080

The game is static files only, plays offline with no network requests, and
every sound is synthesized in code. Screenshots are real renders of the game
via `?shot=play|title|chase|end` (see `shots.json`).

## License

MIT — see `LICENSE`.
