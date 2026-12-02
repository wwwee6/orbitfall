[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/wwwee6/orbitfall/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/wwwee6/orbitfall/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# ORBITFALL — Neon Core Defense

An original arcade game for the make.fun *best arcade game* bounty
(`best-arcade-game-20261201-2000`).

Shards spiral in from deep space to smash a reactor core. You are the
guardian: a ship riding the core's orbit ring, aiming with the mouse and
blasting shards before they land. Kills close to the core pay a **danger
bonus** (×2 inside the amber ring, ×3 inside the red one), leaks cost one
of three core hearts, and a combo multiplier rewards long streaks without
a leak. Five shard kinds (drifters, weavers, darts, splitters, bulwarks),
escalating waves, and letter capsules that grant RAPID, SPREAD and AEGIS
powers. All art is drawn in code and all sound is synthesized with
WebAudio — no assets, no libraries, no network.

## Play

```sh
node serve.ts          # serves game/ on http://localhost:8080
```

Open the page, click to start. Mouse aims the guardian, hold the mouse
button or SPACE to fire, A/D nudge the orbit, P pauses, M mutes.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — field geometry, palette, shard types, wave growth
- `game/src/world.js` — the simulation: spawning, combat, scoring, waves
- `game/src/render.js` — every pixel: field, entities, HUD, screens
- `game/src/input.js` — keyboard / mouse / touch state
- `game/src/audio.js` — WebAudio synth effects and the music sequencer
- `game/src/random.js` — seeded RNG for reproducible scenes
- `game/src/shots.js` — `?shot=start|play|end` frozen screenshot scenes
- `game/src/main.js` — boot and frame loop
- `screenshots/` — real renders of the game, taken from the shot scenes
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
