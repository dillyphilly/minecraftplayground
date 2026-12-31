import { Cell, centreMark, type Grid } from "./grid";

export const MAX_CIRCLE = 256;

/** True when the centre of the square lies within a circle of the given diameter. */
export function insideCircle(col: number, row: number, diameter: number): boolean {
  if (col < 0 || row < 0 || col >= diameter || row >= diameter) return false;
  const r = diameter / 2;
  const dx = col + 0.5 - r;
  const dy = row + 0.5 - r;
  return dx * dx + dy * dy <= r * r;
}

/** A one-block-thick ring, with centre lines marked inside it. */
export function makeCircle(diameter: number): Grid {
  const cells = new Uint8Array(diameter * diameter);
  for (let row = 0; row < diameter; row++) {
    for (let col = 0; col < diameter; col++) {
      if (!insideCircle(col, row, diameter)) continue;
      const onEdge =
        !insideCircle(col - 1, row, diameter) ||
        !insideCircle(col + 1, row, diameter) ||
        !insideCircle(col, row - 1, diameter) ||
        !insideCircle(col, row + 1, diameter);
      cells[row * diameter + col] = onEdge
        ? Cell.block
        : (centreMark(col, row, diameter) ?? Cell.empty);
    }
  }
  return { width: diameter, height: diameter, cells };
}
