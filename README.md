# 🌻 Sunnybrook Hollow — A Cozy Garden Game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Kikuk00/makefun-best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Kikuk00/makefun-best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cozy 2D canvas gardening game, built for the [make.fun "Make the best gardening game" bounty](https://make.fun/c/best-gardening-game-20261201-2200). Plant, water and harvest six original crops across four seasons, with a day cycle, soil moisture that carries between days, weeds, withering, and a season calendar that rewards planning ahead.

## How to play

- **Plant** — pick a seed in the Seed Pouch (left), then click an empty bed.
- **Water** — grab the watering can (`W`) and click beds. Watered crops grow one stage overnight; dry crops stall, and two dry days in a row wither them.
- **End the day** — press `Space` or the End Day button. A summary shows what grew, what went thirsty, and what weeds sprouted.
- **Harvest & sell** — click a glowing READY crop to put it in your Harvest Basket, then Sell All for coins to buy more seeds.
- **Seasons** — each season favours one crop (+1 yield, +50% sell price). Slow crops pay more; fast crops pay sooner. Plan what to plant now against what the season rewards.
- **Weeds** — they sprout overnight in empty beds; dig them out with the shovel (`X`).

Keys: `1–6` pick a seed · `W` watering can · `X` shovel · `Space` end day · `M` mute · `H` help · `Esc` close a panel.

## Crops

| Crop | Days | Cost | Sells | Favoured season |
| --- | --- | --- | --- | --- |
| Sunpetal | 2 | 5c | 12c | Summer |
| Dewberry | 3 | 8c | 22c | Spring |
| Ember Pepper | 4 | 12c | 34c | Summer |
| Moon Turnip | 3 | 10c | 26c | Autumn |
| Golden Corn | 5 | 15c | 45c | Autumn |
| Frost Melon | 6 | 20c | 65c | Winter |

## Run it

```sh
node serve.ts   # serves game/ at http://localhost:8080 — open it in desktop Chrome
```

No build step, no network at runtime, no accounts. All art is drawn on canvas and all sounds are synthesized with WebAudio. Weeds and weather use a seeded deterministic random generator, so the garden behaves the same way every run.

Screenshot modes (for the maker's own screenshots): `?shot=title`, `?shot=planted`, `?shot=harvest`, `?shot=dayend`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library. The output is deterministic: the same repository writes the same bytes on every run.

## License

MIT — see [LICENSE](LICENSE).
