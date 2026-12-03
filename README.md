# lettershed

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mochiku444/lettershed/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Mochiku444/lettershed/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**LETTERSHED — Lose a letter, keep the word.** An original word game: start from a long word (STARTLING), play a new real word using its letters minus exactly one (STARTING — the L was shed!), and keep shedding one letter per word until only a 3-letter word remains. Every puzzle is guaranteed solvable, every guess gets readable feedback that names exactly what is wrong, and hints, stars, a 12-puzzle campaign, a Daily Shed and Zen mode keep it replayable. Self-contained static files under `game/`, no network, no build step.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open `index.html`.

**Rules, controls and the wordplay at its heart** are also shown inside the game itself, on its how-to-play panel: shed exactly one letter per word, rearrange the rest freely, reach a 3-letter word. Controls: type with the keyboard (or tap the letter tiles), Enter plays the word, Backspace deletes, H asks for a hint.

## Layout

- `game/index.html` + `game/style.css` — the page and its pastel garden styling
- `game/js/words.js` — curated dictionary and guaranteed-solvable shed-chain builder
- `game/js/game-logic.js` — pure rules: guess validation with reasons, scoring, stars, puzzle state
- `game/js/audio.js` — Web Audio synth sounds with stereo panning and mute
- `game/js/main.js` — screens, input, campaign/daily/zen flow, saved progress
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored house library in `vendor/`

---

<sub>Entered on [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — "Build a Word Game People Want to Play", $100 in USDC.</sub>
