// Word Loom — game.js: the rules, the score and the clock. Pure state, no DOM.

import { WORDS, LETTER_VALUES, COMMISSIONS } from "./words.js";
import { buildBoard, countTurns, SIZE } from "./grid.js";

export const ROUNDS = 3;
export const ROUND_SECONDS = 75;
export const COMMISSION_BONUS = 50;
export const MIN_WORD = 3;

export function weaveMultiplier(turns) {
  if (turns >= 4) return 3;
  if (turns >= 2) return 2;
  return 1;
}

export function rankTitle(score) {
  if (score >= 1200) return "Master Weaver";
  if (score >= 800) return "Journeyman Weaver";
  if (score >= 450) return "Skilled Weaver";
  if (score >= 200) return "Apprentice Weaver";
  return "New Thread";
}

function pickCommissions(rand, count) {
  const pool = [...COMMISSIONS];
  const picked = [];
  while (picked.length < count && pool.length > 0) {
    const i = Math.floor(rand() * pool.length);
    picked.push(pool.splice(i, 1)[0]);
  }
  return picked;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed) {
  const baseSeed = seed ?? (Date.now() % 2147483647);
  return {
    seed: baseSeed,
    round: 1,
    score: 0,
    best: 0,
    roundScore: 0,
    timeLeft: ROUND_SECONDS,
    board: null,          // { letters, gold, planted }
    commissions: [],      // { word, clue, done }
    found: [],            // { word, points, turns, gold, commission } this round
    foundWords: new Set(),
    allWords: [],         // every woven word across rounds, for the end screen
    totalTurns: 0,
    totalCommissions: 0,
    bestWord: null,       // { word, points }
    over: false,
    timerId: null,
  };
}

/** Deal a fresh board for the current round. */
export function startRound(game) {
  const rand = mulberry(game.seed + game.round * 7919);
  game.commissions = pickCommissions(rand, 3).map((c) => ({ ...c, done: false }));
  game.board = buildBoard(game.commissions, game.seed + game.round * 104729);
  game.found = [];
  game.foundWords = new Set();
  game.roundScore = 0;
  game.timeLeft = ROUND_SECONDS;
}

/** Score a path: letter values, weave multiplier, golden thread, commission. */
export function scorePath(game, path) {
  const word = path.map(([r, c]) => game.board.letters[r * SIZE + c]).join("");
  const turns = countTurns(path);
  const mult = weaveMultiplier(turns);
  const usesGold = path.some(([r, c]) => game.board.gold.has(r * SIZE + c));
  let points = 0;
  for (const ch of word) points += LETTER_VALUES[ch] ?? 1;
  points += Math.max(0, word.length - 3) * 2; // long-word bonus
  points *= mult;
  if (usesGold) points *= 2;
  const commission = game.commissions.find((c) => c.word === word && !c.done);
  if (commission) points += COMMISSION_BONUS;
  return { word, points, turns, mult, usesGold, commission: commission ?? null };
}

export function validateWord(game, word) {
  if (word.length < MIN_WORD) return { ok: false, reason: "too short — weave at least 3 letters" };
  if (game.foundWords.has(word)) return { ok: false, reason: `"${word}" is already woven this round` };
  if (!WORDS.has(word.toLowerCase())) return { ok: false, reason: `"${word}" is not in the Loom's dictionary` };
  return { ok: true };
}

/** Bank a submitted path. Returns { accepted, points, message, ... }. */
export function submitPath(game, path) {
  const scored = scorePath(game, path);
  const check = validateWord(game, scored.word);
  if (!check.ok) return { accepted: false, message: check.reason, word: scored.word };
  game.foundWords.add(scored.word);
  const entry = {
    word: scored.word,
    points: scored.points,
    turns: scored.turns,
    mult: scored.mult,
    gold: scored.usesGold,
    commission: Boolean(scored.commission),
  };
  game.found.push(entry);
  game.allWords.push(entry);
  game.roundScore += scored.points;
  game.score += scored.points;
  game.totalTurns += scored.turns;
  if (scored.commission) {
    scored.commission.done = true;
    game.totalCommissions += 1;
  }
  if (!game.bestWord || scored.points > game.bestWord.points) {
    game.bestWord = { word: scored.word, points: scored.points };
  }
  let message = `+${scored.points} — ${scored.word}`;
  if (scored.mult > 1) message += ` · weave ×${scored.mult}`;
  if (scored.usesGold) message += " · golden thread!";
  if (scored.commission) message += ` · commission +${COMMISSION_BONUS}!`;
  return { accepted: true, message, ...entry };
}

export function endRound(game) {
  game.best = Math.max(game.best, game.score);
  return {
    round: game.round,
    score: game.roundScore,
    words: [...game.found],
    bestWord: game.bestWord,
    turns: game.found.reduce((s, w) => s + w.turns, 0),
  };
}
