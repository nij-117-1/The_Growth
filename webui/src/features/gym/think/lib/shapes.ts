/** Pure grid-shape maths: rotate, mirror, compare. */
import type { Rng } from "./rng";
import type { Point } from "./types";

/** Moves a shape to the top left corner and sorts its squares. */
export function normalise(cells: readonly Point[]): Point[] {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells.map(([x, y]): Point => [x - minX, y - minY]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

export const cellsKey = (cells: readonly Point[]) => normalise(cells).join(";");
/** A quarter turn clockwise (y points down). */
export const rotate = (cells: readonly Point[]) => normalise(cells.map(([x, y]): Point => [-y, x]));
export const mirror = (cells: readonly Point[]) => normalise(cells.map(([x, y]): Point => [-x, y]));
export function rotations(cells: readonly Point[]): Point[][] {
  const first = normalise(cells);
  const second = rotate(first);
  const third = rotate(second);
  return [first, second, third, rotate(third)];
}

function grow(rng: Rng, size: number): Point[] {
  const cells: Point[] = [[0, 0]];
  const used = new Set(["0,0"]);
  while (cells.length < size) {
    const [x, y] = rng.pick(cells);
    const [dx, dy] = rng.pick<Point>([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    const next: Point = [x + dx, y + dy];
    if (used.has(String(next))) continue;
    used.add(String(next));
    cells.push(next);
  }
  return normalise(cells);
}

/** A shape whose mirror image can never be turned to match it, and with four different turns. */
export function chiralShape(rng: Rng, size: number): Point[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const cells = grow(rng, size);
    const keys = rotations(cells).map(cellsKey);
    if (new Set(keys).size === 4 && !keys.includes(cellsKey(mirror(cells)))) return cells;
  }
  // The F shape, which always qualifies.
  return normalise([[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]]);
}
