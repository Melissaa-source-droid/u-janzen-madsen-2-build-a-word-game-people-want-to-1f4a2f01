// Word Loom — main.js: wires the game together. Screens: title → play →
// round end → … → game over. The timer ticks once a second; weaving a word
// banks it through game.js and re-renders. ?shot=start|play|end stages a
// deterministic scene for screenshots (see shots.js).

import { createGame, startRound, submitPath, endRound, ROUNDS, ROUND_SECONDS, scorePath, validateWord } from "./game.js";
import { countTurns } from "./grid.js";
import {
  showScreen, renderHud, renderBoard, renderCurrentWord, renderCommissions,
  renderFound, renderRoundEnd, renderGameOver, setFeedback, setBest,
} from "./render.js";
import { createPath, wireBoard } from "./input.js";
import { stageShot } from "./shots.js";

const BEST_KEY = "wordloom-best";

const game = createGame();
const path = createPath();
let cursor = null;
let timerId = null;

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}
game.best = loadBest();
setBest(game.best);

function metaForPath() {
  if (path.cells.length < 2) return "";
  const turns = countTurns(path.cells);
  const word = path.cells.map(([r, c]) => game.board.letters[r * 6 + c]).join("");
  const scored = scorePath(game, path.cells);
  const bits = [`${turns} turn${turns === 1 ? "" : "s"}`];
  if (scored.mult > 1) bits.push(`weave ×${scored.mult}`);
  if (scored.usesGold) bits.push("golden ✦");
  if (scored.commission) bits.push("commission!");
  return `${word.length} letters · ${bits.join(" · ")}`;
}

function refresh() {
  renderHud(game);
  renderBoard(game, path.cells, cursor ? cursor.pos : null);
  renderCurrentWord(game, path.cells, metaForPath());
  renderCommissions(game);
  renderFound(game);
}

function stopTimer() {
  if (timerId !== null) { clearInterval(timerId); timerId = null; }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    game.timeLeft -= 1;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      finishRound("Time! The Loom rests for this round.");
      return;
    }
    renderHud(game);
  }, 1000);
}

function finishRound(summary) {
  stopTimer();
  path.clear();
  const summaryText = endRound(game);
  renderRoundEnd(game, summary);
  showScreen("round");
  return summaryText;
}

function finishGame() {
  stopTimer();
  game.over = true;
  game.best = Math.max(game.best, game.score);
  saveBest(game.best);
  renderGameOver(game);
  showScreen("over");
}

function beginRound() {
  startRound(game);
  path.clear();
  setFeedback("", "");
  refresh();
  showScreen("play");
  startTimer();
}

function weave() {
  if (path.cells.length === 0) { setFeedback("Trace some letters first.", "info"); return; }
  const result = submitPath(game, path.cells);
  if (!result.accepted) {
    setFeedback(result.message, "bad");
    path.clear();
    refresh();
    return;
  }
  setFeedback(result.message, "good");
  path.clear();
  refresh();
}

function wireButtons() {
  document.getElementById("btn-start").addEventListener("click", () => {
    game.round = 1;
    game.score = 0;
    game.allWords = [];
    game.totalTurns = 0;
    game.totalCommissions = 0;
    game.bestWord = null;
    game.over = false;
    beginRound();
  });
  document.getElementById("btn-weave").addEventListener("click", weave);
  document.getElementById("btn-clear").addEventListener("click", () => {
    path.clear();
    setFeedback("", "");
    refresh();
  });
  document.getElementById("btn-next-round").addEventListener("click", () => {
    if (game.round >= ROUNDS) { finishGame(); return; }
    game.round += 1;
    beginRound();
  });
  document.getElementById("btn-again").addEventListener("click", () => {
    game.round = 1;
    game.score = 0;
    game.allWords = [];
    game.totalTurns = 0;
    game.totalCommissions = 0;
    game.bestWord = null;
    game.over = false;
    beginRound();
  });
}

function wireInput() {
  cursor = wireBoard(document.getElementById("board"), path, {
    onChange() { refresh(); },
    onCursor() { refresh(); },
    onSubmit() { weave(); },
    onClear() { path.clear(); setFeedback("", ""); refresh(); },
  });
}

// ---- screenshot staging: ?shot=start|play|end&seed=N --------------------
// The staged scenes run the real game forward (real board, real words, real
// scoring) so each screenshot is a genuine state of the app.
function maybeStageShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot");
  if (!shot) return false;
  const seed = Number(params.get("seed") ?? 20261203);
  stageShot(shot, seed, {
    game, path,
    beginRound, finishRound, finishGame, refresh, setFeedback,
  });
  return true;
}

wireButtons();
wireInput();
showScreen("title");
if (!maybeStageShot()) {
  // Title screen is the default view; nothing to deal yet.
}

// Expose a tiny handle for automated checks (not part of the game UI).
window.__wordloom = { game, path, weave, beginRound };
