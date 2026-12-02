// Word Loom — render.js: draws the board, HUD, commissions and word lists
// into the DOM. All text comes from game.js state; nothing here knows rules.

import { SIZE } from "./grid.js";
import { ROUND_SECONDS, ROUNDS } from "./game.js";

const $ = (id) => document.getElementById(id);

export const SCREENS = ["title", "play", "round", "over"];

export function showScreen(name) {
  for (const s of SCREENS) {
    const el = $(`screen-${s}`);
    if (el) el.hidden = s !== name;
  }
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function renderHud(game) {
  $("hud-round").textContent = `${game.round} / ${ROUNDS}`;
  $("hud-score").textContent = String(game.score);
  const timeEl = $("hud-time");
  timeEl.textContent = formatTime(Math.max(0, game.timeLeft));
  timeEl.classList.toggle("low", game.timeLeft <= 10);
  $("hud-words").textContent = String(game.found.length);
}

export function renderBoard(game, path, cursor) {
  const board = $("board");
  board.innerHTML = "";
  const pathSet = new Map();
  path.forEach(([r, c], i) => pathSet.set(r * SIZE + c, i + 1));
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      const idx = r * SIZE + c;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.dataset.r = String(r);
      tile.dataset.c = String(c);
      tile.setAttribute("role", "gridcell");
      tile.setAttribute("aria-label", `Letter ${game.board.letters[idx]} at row ${r + 1}, column ${c + 1}`);
      tile.textContent = game.board.letters[idx];
      if (game.board.gold.has(idx)) tile.classList.add("gold");
      if (pathSet.has(idx)) {
        tile.classList.add("selected");
        const ord = document.createElement("span");
        ord.className = "ord";
        ord.textContent = String(pathSet.get(idx));
        tile.appendChild(ord);
      }
      if (cursor && cursor[0] === r && cursor[1] === c) tile.classList.add("cursor");
      board.appendChild(tile);
    }
  }
}

export function renderCurrentWord(game, path, meta) {
  const text = $("cw-text");
  const metaEl = $("cw-meta");
  if (path.length === 0) {
    text.textContent = "Trace letters to spell a word…";
    text.classList.add("placeholder");
    metaEl.textContent = "";
    return;
  }
  text.classList.remove("placeholder");
  text.textContent = path.map(([r, c]) => game.board.letters[r * SIZE + c]).join("");
  metaEl.textContent = meta ?? "";
}

export function renderCommissions(game) {
  const list = $("commission-list");
  list.innerHTML = "";
  for (const c of game.commissions) {
    const li = document.createElement("li");
    const word = document.createElement("span");
    word.className = "commission-word" + (c.done ? " done" : "");
    word.textContent = (c.done ? "✓ " : "") + c.word;
    const clue = document.createElement("span");
    clue.className = "commission-clue";
    clue.textContent = `${c.clue} · ${c.word.length} letters`;
    li.append(word, clue);
    list.appendChild(li);
  }
}

export function renderFound(game) {
  const list = $("found-list");
  $("found-count").textContent = String(game.found.length);
  list.innerHTML = "";
  if (game.found.length === 0) {
    const li = document.createElement("li");
    li.className = "found-empty";
    li.textContent = "No words woven yet — trace your first word!";
    list.appendChild(li);
    return;
  }
  for (const w of [...game.found].reverse()) {
    const li = document.createElement("li");
    const word = document.createElement("span");
    word.className = "found-word";
    let label = w.word;
    if (w.mult > 1) label += ` ×${w.mult}`;
    if (w.gold) label += " ✦";
    if (w.commission) label += " 🧵";
    word.textContent = label;
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${w.points}`;
    word.appendChild(pts);
    li.appendChild(word);
    list.appendChild(li);
  }
}

export function renderRoundEnd(game, summary) {
  $("round-num").textContent = String(game.round);
  $("round-summary").textContent = summary;
  $("round-score").textContent = String(game.roundScore);
  $("round-words").textContent = String(game.found.length);
  $("round-best").textContent = game.bestWord
    ? `${game.bestWord.word} (+${game.bestWord.points})`
    : "—";
  $("round-weaves").textContent = String(game.found.reduce((s, w) => s + w.turns, 0));
  const list = $("round-word-list");
  list.innerHTML = "";
  for (const w of [...game.found].sort((a, b) => b.points - a.points)) {
    const li = document.createElement("li");
    li.textContent = w.word;
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${w.points}`;
    li.appendChild(pts);
    list.appendChild(li);
  }
  $("btn-next-round").textContent = game.round >= ROUNDS ? "See the tapestry" : "Next round";
}

export function renderGameOver(game) {
  $("final-score").textContent = String(game.score);
  $("final-title").textContent = game.bestWord
    ? `${game.bestWord.word} was your finest thread`
    : "A fresh start awaits";
  $("final-words").textContent = String(game.allWords.length);
  $("final-best").textContent = game.bestWord
    ? `${game.bestWord.word} (+${game.bestWord.points})`
    : "—";
  $("final-commissions").textContent = `${game.totalCommissions} / ${ROUNDS * 3}`;
  $("final-weaves").textContent = String(game.totalTurns);
  const list = $("final-word-list");
  list.innerHTML = "";
  // Dedupe by word across rounds (a word can be woven once per round):
  // keep only each word's best-scoring weave.
  const bestByWord = new Map();
  for (const w of game.allWords) {
    const prev = bestByWord.get(w.word);
    if (!prev || w.points > prev.points) bestByWord.set(w.word, w);
  }
  const top = [...bestByWord.values()].sort((a, b) => b.points - a.points).slice(0, 12);
  for (const w of top) {
    const li = document.createElement("li");
    li.textContent = w.word;
    const pts = document.createElement("span");
    pts.className = "pts";
    pts.textContent = `+${w.points}`;
    li.appendChild(pts);
    list.appendChild(li);
  }
  $("final-best-score").textContent = String(game.best);
}

export function setFeedback(text, kind) {
  const el = $("feedback");
  el.textContent = text;
  el.className = `feedback ${kind ?? ""}`;
}

export function setBest(best) {
  $("best-score").textContent = String(best);
}
