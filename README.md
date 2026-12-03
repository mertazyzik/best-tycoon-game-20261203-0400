[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/mertazyzik/best-tycoon-game-20261203-0400/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/mertazyzik/best-tycoon-game-20261203-0400/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

# Warung Kopi Tycoon — Sunrise Street Coffee

A complete tycoon game for the [make.fun bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400): run a street of coffee stalls for 30 days, beat the $5,000 net-worth goal — no network, no libraries, all art and sound drawn and synthesised in code.

## How to play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open http://localhost:8080.

- **Click an empty plot** — build one of 4 stalls: Kopi Cart ($120), Gorengan Stand ($200), Mie Cart ($350), Juice Bar ($500)
- **Click a stall** — upgrade it (higher prices), hire staff (faster service), or sell it
- **Customers** walk in off the street, queue, pay, and leave coins — slow service loses them
- **Each day** brings new weather (sunny, cloudy, rainy), a possible event (street festival, food critic, power cut, office rush), and bills: rent + wages + upkeep
- **ENTER** — start · **SPACE / P** — pause · **1 / 2** — speed · **1–4** — build on a selected plot · **Esc** — close panel · **R** — restart after Day 30

## The game

- 8 buildable plots on Sunrise Street, 4 stall types with distinct costs, prices, service times and seat counts
- A living street: customers with patience, queues, coins popping on every sale, staff dots and level stars on every stall
- A 30-day economy: shifting demand, daily bills, and a profit screen with the full ledger — sales, builds, wages, rent, upkeep, net profit and rank
- Synthesised WebAudio sounds (coins, builds, day chimes, win fanfare) — no audio files
- Screenshots are real renders of the game's own code, staged by `game/src/shots.js` (`?shot=title|build|customers|profit`)

## Entry

- `main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`
- License: MIT — see `LICENSE` (SPDX-License-Identifier: MIT)

<!-- SPDX-License-Identifier: MIT -->
