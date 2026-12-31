/** What a square on a shape plan means to the person building it. */
export const Cell = {
  empty: 0,
  /** Inside the footprint, but nothing to place. */
  inside: 1,
  /** A block to place. */
  block: 2,
  centreLine: 3,
  centrePoint: 4,
} as const;
export type Cell = (typeof Cell)[keyof typeof Cell];

/** A flat, row-major grid. */
export interface Grid {
  width: number;
  height: number;
  cells: Uint8Array;
}

export const cellAt = (grid: Grid, col: number, row: number): Cell =>
  grid.cells[row * grid.width + col] as Cell;

export function countBlocks(cells: Uint8Array): number {
  let total = 0;
  for (const cell of cells) if (cell === Cell.block) total++;
  return total;
}

/** The middle column/row index of an odd size, or both middle indexes of an even one. */
export const isCentre = (index: number, size: number): boolean =>
  index === Math.floor(size / 2) || index === Math.ceil(size / 2) - 1;

export function centreMark(col: number, row: number, size: number): Cell | null {
  const vertical = isCentre(col, size);
  const horizontal = isCentre(row, size);
  if (vertical && horizontal) return Cell.centrePoint;
  return vertical || horizontal ? Cell.centreLine : null;
}
