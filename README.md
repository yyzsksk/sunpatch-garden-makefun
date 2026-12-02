# sunpatch-garden-makefun

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yyzsksk/sunpatch-garden-makefun/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yyzsksk/sunpatch-garden-makefun/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — a cosy, complete gardening game that plays offline in a desktop browser from its own static files. One garden, four seasons: tend 15 soil beds across a 24-day year (Spring, Summer, Autumn, Winter — each with its own sky, growth speed and dressing, from blossom drift to snowfall). Plant eight crops (carrots, tomatoes, strawberries, sunflowers, pumpkins, lavender, corn, grapes), keep their soil moist with the watering can the gardener carries, pull weeds, shoo aphid pests, fertilise for richer harvests, watch the weather (rain waters every bed!), fill market orders for bonus coins, sell your harvest baskets, unlock 8 garden feats, buy the Golden Can upgrade, and reach the 300-coin goal before winter ends the year. The season calendar, seed shelf, harvest inventory, orders and feat tracker are always on screen, and every crop is shown at four growth stages from seed to ripe. The garden itself is dressed for the screenshots: apple tree, beehive, scarecrow, duck pond and a flower border.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand the game + dossier to the grader
node serve.ts                                          # then open http://localhost:8080 to play
```

Play with mouse and keyboard: click a bed to use the selected tool, keys 1–6 pick a seed, Q/W/H/T switch tools, arrows/WASD walk the gardener, Space uses the tool on the highlighted bed, N sleeps to the next day, P pauses.

Screenshots in `screenshots/` are real renders of the game (`?shot=start|play|harvest|end&seed=7` scenes in `game/src/shots.js`).

---
<sub>Entered on [make.fun](https://make.fun/?ref=hqsdjh5h&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
