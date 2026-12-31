import { Cell, cellAt, type Grid } from "./grid";

export interface RowStep {
  /** Row in the plan, counted from 0 at the top. */
  row: number;
  /** First and last column to fill, inclusive. */
  from: number;
  to: number;
  blocks: number;
  /** Empty squares between the centre line and the first block, or null if it starts on the line. */
  gap: number | null;
}

export interface QuarterGuide {
  /** Empty rows between the edge of the footprint and the first row of blocks. */
  inset: number;
  rows: RowStep[];
  /** Whether the quarter still has to be repeated to finish the shape. */
  repeats: boolean;
}

/**
 * Round shapes are symmetrical, so you only have to read a quarter of the plan.
 * Place the full top row, work down the right-hand quarter one row at a time,
 * then repeat it on the other sides.
 */
export function quarterGuide(grid: Grid): QuarterGuide {
  const { width, height } = grid;
  const middle = Math.floor(width / 2);
  const rows: RowStep[] = [];
  let inset = -1;

  for (let row = 0; row < Math.ceil(height / 2); row++) {
    const first = inset < 0;
    let from = -1;
    let to = -1;
    let blocks = 0;
    for (let col = first ? 0 : middle; col < width; col++) {
      if (cellAt(grid, col, row) !== Cell.block) continue;
      if (from < 0) from = col;
      to = col;
      blocks++;
    }
    if (blocks === 0) continue;
    if (first) inset = row;
    rows.push({ row, from, to, blocks, gap: from > middle ? from - middle - 1 : null });
  }

  return { inset: Math.max(0, inset), rows, repeats: rows.length > 1 || rows[0]?.blocks > 1 };
}
