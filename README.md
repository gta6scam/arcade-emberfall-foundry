# arcade-emberfall-foundry

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/gta6scam/arcade-emberfall-foundry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/gta6scam/arcade-emberfall-foundry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# EMBERFALL FOUNDRY — Catch-and-Forge Arcade

Catch molten embers of the same colour to chain combos and forge alloys —
five in a row forges an alloy. Every catch heats the crucible: the OVERHEAT
meter climbs, so VENT (Space) before it hits 100% or the crucible cracks.
A perfect vent at 90+ heat scores +500.

**Realms:** 5, from Coal to Sunforge. **Boss:** the Slag Golem, 3 phases,
every 3rd wave — hit its white core ember to damage it. **Relics:** draft
1 of 3 between waves (12 relics). **Meta:** a workshop where ingots buy
permanent levels between runs. 3 difficulty tiers + endless.

## How to run

Open `game/index.html` in a browser — no network, no build step.

- **Arrow keys / A,D** — move the crucible
- **Space** — vent heat
- **M** — mute
- **R** — restart after game over

Deterministic seeded runs, original WebAudio synth (catch / alloy / vent /
crack / boss / wave / game-over / drone), system fonts only.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR`
and writes `dossier.json` via the kit's `vendor/makefun-game.ts` helper.
