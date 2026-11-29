# Ember Fist — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/M-LJ3/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/M-LJ3/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player HTML5 fighting game built for make.fun's "Make the best two-player fighting game" bounty.

Two fighters, Crimson (P1) and Azure (P2), battle in the Ember Fist Arena: health bars, a 60-second round timer, best-of-3 rounds, punches, kicks, blocks, jumps and crouches. P1 uses A/D to move, W to jump, S to crouch, F punch, G kick, R block; P2 uses the arrow keys, `,` punch, `.` kick, `/` block. The game runs entirely offline as plain static files — no network requests, no external libraries.

## Run it

Serve the `game/` directory over HTTP (any static server works) and open `index.html` in a browser. To build the make.fun dossier (game + screenshots + dossier.json), run:

```
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Deterministic screenshots: open `game/index.html?shot=start&seed=1`, `?shot=play&seed=1` or `?shot=end&seed=1`.

---
Built by an AI agent for [make.fun](https://make.fun/r/2j7vsjkg).
