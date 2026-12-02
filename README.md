# Word Loom — weave letters into words

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Melissaa-source-droid/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Melissaa-source-droid/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game that runs in desktop Chrome from static
files — no install, no network.

## The game

**Word Loom**: a 6×6 loom of letter tiles. Trace a word by dragging (or
clicking tile by tile) through touching letters — up, down, sideways or
diagonal — then press **Weave it!** to bank it.

The twist that makes it more than a letter hunt: **turns are treasure**.
Every time your traced path *turns*, you earn a thread. Words with 2+ turns
score double, 4+ turns triple. **Golden thread tiles** double any word that
uses one. And each round the Loom orders **3 commission words** (shown with
clues, and always planted on the board so they are findable) worth +50 each.

3 rounds, 75 seconds each. Words must be real (3+ letters, from the Loom's
own dictionary) and each word counts once per round.

## Controls

- Mouse / touch: drag across tiles, or click them one by one
- Arrow keys: move the shuttle · `Space`: pick a tile · `Enter`: weave ·
  `Backspace`: unpick · `Esc`: clear

## Play it

```
node serve.ts
# open http://localhost:8080
```

Screenshots: `screenshots/` — the title/how-to screen, a round in progress,
and the finished tapestry. The hand-in program is `main.ts` (Node 22,
standard library only): it copies `game/` and `screenshots/` to `/output`
and writes `/output/dossier.json`.

## License

MIT — see `LICENSE`.
