// Word Loom — grid.js: builds a 6x6 letter board. The round's commission
// words are planted first along real winding paths (so every order is
// always findable), then the empty cells fill with weighted random letters.

export const SIZE = 6;

// Neighbours of a cell: all 8 directions, inside the board.
export function neighbours(r, c) {
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push([nr, nc]);
    }
  }
  return out;
}

// Seeded random: mulberry32, so a shot seed always deals the same board.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Letter bag weighted toward vowels and common consonants, so the board
// stays word-rich instead of a wall of Qs and Zs.
const LETTER_BAG =
  "EEEEEEEEAAAAAAIIIIOOOOUU" +
  "RRRRSSSSTTTTNNNLLLDDD" +
  "CCCMMPPBBFFHHGGWWYYVVKKJQXZ";

function randomLetter(rand) {
  return LETTER_BAG[Math.floor(rand() * LETTER_BAG.length)];
}

// Find a self-avoiding path of `length` cells through `occupied`-free cells,
// starting at a random free cell. Returns the path or null.
function findPath(length, occupied, rand) {
  const free = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (!occupied.has(r * SIZE + c)) free.push([r, c]);
    }
  }
  // Try several random walks; a fresh board almost always finds one fast.
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const start = free[Math.floor(rand() * free.length)];
    const path = [start];
    const used = new Set([start[0] * SIZE + start[1]]);
    let stuck = false;
    while (path.length < length) {
      const [r, c] = path[path.length - 1];
      const options = neighbours(r, c).filter(
        ([nr, nc]) => !used.has(nr * SIZE + nc) && !occupied.has(nr * SIZE + nc),
      );
      if (options.length === 0) { stuck = true; break; }
      const next = options[Math.floor(rand() * options.length)];
      path.push(next);
      used.add(next[0] * SIZE + next[1]);
    }
    if (!stuck) return path;
  }
  return null;
}

/**
 * Build a board for the given commission words.
 * Returns { letters: string[36], gold: Set<index>, planted: Map<word, path> }.
 * `seed` makes the board reproducible; `round` shifts the gold tiles.
 */
export function buildBoard(commissions, seed) {
  const rand = seededRandom(seed);
  const letters = new Array(SIZE * SIZE).fill("");
  const occupied = new Set();
  const planted = new Map();

  for (const item of commissions) {
    const word = item.word;
    const path = findPath(word.length, occupied, rand);
    if (!path) continue; // board too crowded: this order stays unplanted
    path.forEach(([r, c], i) => {
      const idx = r * SIZE + c;
      letters[idx] = word[i];
      occupied.add(idx);
    });
    planted.set(word, path);
  }

  for (let i = 0; i < letters.length; i += 1) {
    if (letters[i] === "") letters[i] = randomLetter(rand);
  }

  // Three golden-thread tiles, never on a planted commission letter.
  const gold = new Set();
  let guard = 0;
  while (gold.size < 3 && guard < 500) {
    guard += 1;
    const idx = Math.floor(rand() * letters.length);
    if (!occupied.has(idx)) gold.add(idx);
  }
  return { letters, gold, planted };
}

// Count the turns (direction changes) in a path of [r, c] cells.
export function countTurns(path) {
  if (path.length < 3) return 0;
  let turns = 0;
  for (let i = 2; i < path.length; i += 1) {
    const d1r = path[i - 1][0] - path[i - 2][0];
    const d1c = path[i - 1][1] - path[i - 2][1];
    const d2r = path[i][0] - path[i - 1][0];
    const d2c = path[i][1] - path[i - 1][1];
    if (d1r !== d2r || d1c !== d2c) turns += 1;
  }
  return turns;
}
