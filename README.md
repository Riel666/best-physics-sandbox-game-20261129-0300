# best-physics-sandbox-game-20261129-0300

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Riel666/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Riel666/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Topple Yard — a physics sandbox game. Build with beams, planks, wheels,
balls, crates, ropes and bombs on a sunny yard, then press Space and watch
your own construction roll, swing, stand — or spectacularly fall apart.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or run the entry program, which copies `game/` and `screenshots/` and writes the dossier:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## What it is

- **Build it**: an 8-tool toolbar — beam, plank, wheel, ball, crate, rope,
  bomb, eraser. Drag to set a beam's length and angle, drag a rope from an
  anchor, click to drop the rest. R rotates the ghost, and in play mode you
  can grab any live body and drag it around.
- **Break it**: a custom rigid-body engine written for this game — circles
  and oriented boxes, gravity, wind, friction, restitution, breakable
  joints, a quake, and bombs that blast everything nearby.
- **Beat it**: three challenge levels with a parts budget and stars —
  bridge the gap and roll the ball to the flag, build a tower that survives
  the quake, and topple the golden crown off its tower. Free play is always
  there when you just want to build.
- **Feel it**: weight and impact that read true — thuds, snaps and booms
  from synthesized WebAudio, no audio files, and a HUD with parts count,
  goal progress and score.

## Controls

Space run/pause · G gravity · W wind · C clear · R rotate · N next level ·
T free play · M mute · Esc title · 1–8 select tool · mouse builds and drags.

## Verification

`node main.ts` with `MAKEFUN_OUTPUT_DIR` set copies `game/` and `screenshots/` and writes `dossier.json` (612,361 bytes), byte-identical across two runs. Screenshots are real renders of the game in headless Chromium at 1280x800: `1-cover.png` (100,019 bytes), `2-collapse.png` (114,148 bytes), `3-flight.png` (87,841 bytes), `4-goal.png` (106,327 bytes) — each under the 256 KiB cap.

Headless play-test with the real rules: the game loads with no console errors and no network requests (only the game's own files from localhost). Node smoke tests of the pure logic (ball rest, beam support, joint hold/snap, zero gravity, all three level setups and win checks, quake tower standing at 318 px, budget) all pass (11 checks).

## License

MIT — see LICENSE.
