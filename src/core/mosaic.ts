import { BLOCKS, type Block } from "./blocks";
import { nearestIndex, rgbToLab } from "./color";

export const MAX_MOSAIC = 256;
/** Marks a square with no block, for see-through parts of the picture. */
export const NO_BLOCK = -1;

/** A picture made of blocks. Each cell is an index into BLOCKS, or NO_BLOCK. */
export interface Mosaic {
  width: number;
  height: number;
  cells: Int16Array;
}

export interface Pixels {
  width: number;
  height: number;
  /** RGBA, as ImageData gives it. */
  data: Uint8ClampedArray;
}

/** Fits a picture to `size` blocks along its longest edge. */
export function fitSize(width: number, height: number, size: number) {
  const scale = size / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function makeMosaic(pixels: Pixels, pool: readonly Block[]): Mosaic {
  const { width, height, data } = pixels;
  const cells = new Int16Array(width * height);
  const seen = new Map<number, number>();
  for (let i = 0; i < cells.length; i++) {
    const p = i * 4;
    if (data[p + 3] < 128) {
      cells[i] = NO_BLOCK;
      continue;
    }
    const key = (data[p] << 16) | (data[p + 1] << 8) | data[p + 2];
    let index = seen.get(key);
    if (index === undefined) {
      index = pool[nearestIndex(pool, ...rgbToLab(data[p], data[p + 1], data[p + 2]))].index;
      seen.set(key, index);
    }
    cells[i] = index;
  }
  return { width, height, cells };
}

export interface BlockCount {
  block: Block;
  count: number;
}

/** Shopping list, most-used first. */
export function countMosaic(mosaic: Mosaic): BlockCount[] {
  const counts = new Map<number, number>();
  for (const index of mosaic.cells) {
    if (index !== NO_BLOCK) counts.set(index, (counts.get(index) ?? 0) + 1);
  }
  return [...counts]
    .map(([index, count]) => ({ block: BLOCKS[index], count }))
    .sort((a, b) => b.count - a.count || a.block.index - b.block.index);
}

export interface Run {
  /** null is a gap. */
  block: Block | null;
  count: number;
}

/** One column as runs of the same block, from the top or from the ground up. */
export function columnRuns(mosaic: Mosaic, col: number, fromGround = false): Run[] {
  const runs: Run[] = [];
  for (let i = 0; i < mosaic.height; i++) {
    const row = fromGround ? mosaic.height - 1 - i : i;
    const index = mosaic.cells[row * mosaic.width + col];
    const block = index === NO_BLOCK ? null : BLOCKS[index];
    const last = runs.at(-1);
    if (last && last.block === block) last.count++;
    else runs.push({ block, count: 1 });
  }
  return runs;
}
