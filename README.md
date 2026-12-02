# sunpatch-garden-makefun

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yyzsksk/sunpatch-garden-makefun/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yyzsksk/sunpatch-garden-makefun/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — a cosy, complete gardening game that plays offline in a desktop browser from its own static files. Tend 15 soil beds across a 24-day Spring-and-Summer season: plant six crops (carrots, tomatoes, strawberries, sunflowers, pumpkins, lavender), keep their soil moist with the watering can the gardener carries, pull weeds, fertilise for richer harvests, watch the weather (rain waters every bed!), fill market orders for bonus coins, sell your harvest baskets, and reach the 300-coin goal before the season ends. The season calendar, seed shelf, harvest inventory and orders are always on screen, and every crop is shown at four growth stages from seed to ripe.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand the game + dossier to the grader
node serve.ts                                          # then open http://localhost:8080 to play
```

Play with mouse and keyboard: click a bed to use the selected tool, keys 1–6 pick a seed, Q/W/H/T switch tools, arrows/WASD walk the gardener, Space uses the tool on the highlighted bed, N sleeps to the next day, P pauses.

Screenshots in `screenshots/` are real renders of the game (`?shot=start|play|harvest|end&seed=7` scenes in `game/src/shots.js`).

---
<sub>Entered on [make.fun](https://make.fun/?ref=hqsdjh5h&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
