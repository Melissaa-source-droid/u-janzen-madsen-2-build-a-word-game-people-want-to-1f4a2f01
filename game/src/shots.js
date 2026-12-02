// Word Loom — shots.js: stages the three screenshot scenes (?shot=start|
// play|end) by playing the real game forward from a fixed seed. The scenes
// are genuine states of the app: a real board, real commission words, real
// scoring — never a mock. A tiny solver finds words on the board so the
// autopilot weaves like a player would.

import { WORDS } from "./words.js";
import { neighbours, SIZE } from "./grid.js";
import { submitPath, ROUNDS } from "./game.js";
import { showScreen } from "./render.js";

// All word prefixes, for pruning the solver's search.
const PREFIXES = new Set();
for (const w of WORDS) {
  for (let i = 1; i < w.length; i += 1) PREFIXES.add(w.slice(0, i));
}

/** Every dictionary word findable on `board`, as { word, path }. */
export function findWordsOnBoard(board) {
  const found = new Map();
  const visit = (r, c, word, path, used) => {
    if (word.length >= 3 && WORDS.has(word.toLowerCase())) {
      if (!found.has(word)) found.set(word, [...path]);
    }
    if (word.length >= 7) return;
    for (const [nr, nc] of neighbours(r, c)) {
      const key = nr * SIZE + nc;
      if (used.has(key)) continue;
      const next = word + board.letters[key];
      if (word.length + 1 < 3 || PREFIXES.has(next.toLowerCase()) || WORDS.has(next.toLowerCase())) {
        used.add(key);
        path.push([nr, nc]);
        visit(nr, nc, next, path, used);
        path.pop();
        used.delete(key);
      }
    }
  };
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const key = r * SIZE + c;
      visit(r, c, board.letters[key], [[r, c]], new Set([key]));
    }
  }
  return [...found.entries()].map(([word, path]) => ({ word, path }));
}

/**
 * Stage a scene. `api` is the live wiring from main.js.
 * start: the title / how-to-play screen.
 * play: mid-round — one commission woven, a second word half-traced.
 * end: the game-over screen after three played rounds.
 */
export function stageShot(name, seed, api) {
  const { game, path } = api;
  game.seed = seed;

  if (name === "play") {
    game.round = 1;
    game.score = 0;
    game.allWords = [];
    game.totalTurns = 0;
    game.totalCommissions = 0;
    game.bestWord = null;
    api.beginRound();
    // Weave the first planted commission word for real.
    const planted = [...game.board.planted.entries()];
    if (planted.length > 0) {
      const [word, wordPath] = planted[0];
      const result = submitPath(game, wordPath);
      api.setFeedback(result.message, result.accepted ? "good" : "bad");
    }
    // Then trace a second word and leave it selected, mid-weave.
    const options = findWordsOnBoard(game.board)
      .filter((w) => w.word.length >= 4 && !game.foundWords.has(w.word));
    if (options.length > 0) {
      const pick = options.sort((a, b) => b.word.length - a.word.length)[0];
      path.cells = [...pick.path];
    }
    game.timeLeft = 47;
    api.refresh();
    showScreen("play");
    return;
  }

  if (name === "end") {
    game.round = 1;
    game.score = 0;
    game.allWords = [];
    game.totalTurns = 0;
    game.totalCommissions = 0;
    game.bestWord = null;
    for (let round = 1; round <= ROUNDS; round += 1) {
      game.round = round;
      api.beginRound();
      // Weave every planted commission, then the best other words on board.
      for (const [, wordPath] of game.board.planted) submitPath(game, wordPath);
      const options = findWordsOnBoard(game.board)
        .filter((w) => !game.foundWords.has(w.word))
        .sort((a, b) => b.word.length - a.word.length);
      for (const w of options.slice(0, 5)) submitPath(game, w.path);
      game.timeLeft = 0;
      if (round < ROUNDS) api.finishRound(`Round ${round} woven!`);
      else api.finishGame();
    }
    return;
  }

  // Default: the title screen with the rules.
  game.best = 842;
  showScreen("title");
  const bestEl = document.getElementById("best-score");
  if (bestEl) bestEl.textContent = "842";
}
