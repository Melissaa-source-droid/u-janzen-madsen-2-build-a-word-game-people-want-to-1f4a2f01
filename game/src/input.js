// Word Loom — input.js: turns mouse, touch and keyboard into a letter path.
// Drag across tiles, click tile by tile, or move the shuttle with arrow keys
// and pick tiles with Space. A path only grows through touching tiles and
// never revisits a tile; tapping the last tile unpicks it.

import { neighbours, SIZE } from "./grid.js";

export function createPath() {
  return {
    cells: [], // [[r, c], ...]
    has(r, c) {
      return this.cells.some(([pr, pc]) => pr === r && pc === c);
    },
    last() {
      return this.cells.length === 0 ? null : this.cells[this.cells.length - 1];
    },
    // Add a tile if it touches the path's end and is not already in it.
    // Tapping the last tile removes it instead.
    toggle(r, c) {
      const last = this.last();
      if (last && last[0] === r && last[1] === c) {
        this.cells.pop();
        return "removed";
      }
      return this.add(r, c);
    },
    // Drag-only add: never removes. Hovering back over the last tile is a
    // no-op, so a board re-render under a held pointer cannot unpick it.
    add(r, c) {
      if (this.has(r, c)) return "ignored";
      if (this.cells.length === 0) {
        this.cells.push([r, c]);
        return "added";
      }
      const last = this.last();
      const adjacent = neighbours(last[0], last[1]).some(([nr, nc]) => nr === r && nc === c);
      if (!adjacent) return "ignored";
      this.cells.push([r, c]);
      return "added";
    },
    clear() {
      this.cells.length = 0;
    },
  };
}

/**
 * Wire the board element to a path. `hooks` gets:
 *  onChange(path) after every path edit, onSubmit() on Enter / Weave button
 *  (the buttons live outside the board), onClear() on Esc.
 * Returns the keyboard cursor position for the renderer.
 */
export function wireBoard(boardEl, path, hooks) {
  let dragging = false;
  const cursor = { pos: [Math.floor(SIZE / 2), Math.floor(SIZE / 2)] };

  function tileAtEvent(event) {
    const el = event.target.closest(".tile");
    if (!el) return null;
    return [Number(el.dataset.r), Number(el.dataset.c)];
  }

  function press(r, c) {
    const result = path.toggle(r, c);
    if (result !== "ignored") hooks.onChange(path);
    return result;
  }

  function dragAdd(r, c) {
    const result = path.add(r, c);
    if (result !== "ignored") hooks.onChange(path);
    return result;
  }

  boardEl.addEventListener("pointerdown", (event) => {
    const cell = tileAtEvent(event);
    if (!cell) return;
    event.preventDefault();
    dragging = true;
    cursor.pos = cell;
    press(cell[0], cell[1]);
  });

  boardEl.addEventListener("pointerover", (event) => {
    if (!dragging) return;
    const cell = tileAtEvent(event);
    if (!cell) return;
    cursor.pos = cell;
    dragAdd(cell[0], cell[1]);
  });

  // No click handler: a tap is already handled by pointerdown, and a click
  // landing after a re-render would toggle the just-added tile straight off.
  window.addEventListener("pointerup", () => { dragging = false; });
  boardEl.addEventListener("pointerleave", () => { dragging = false; });

  window.addEventListener("keydown", (event) => {
    if (event.target && (event.target.tagName === "INPUT" || event.target.tagName === "TEXTAREA")) return;
    const [r, c] = cursor.pos;
    if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const nr = Math.max(0, Math.min(SIZE - 1, r + (event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0)));
      const nc = Math.max(0, Math.min(SIZE - 1, c + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0)));
      cursor.pos = [nr, nc];
      hooks.onCursor(cursor.pos);
    } else if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      press(r, c);
    } else if (event.key === "Enter") {
      event.preventDefault();
      hooks.onSubmit();
    } else if (event.key === "Backspace") {
      event.preventDefault();
      path.cells.pop();
      hooks.onChange(path);
    } else if (event.key === "Escape") {
      event.preventDefault();
      hooks.onClear();
    }
  });

  return cursor;
}
