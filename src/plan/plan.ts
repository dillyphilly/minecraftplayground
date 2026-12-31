import { BLOCKS } from "../core/blocks";
import { Cell, cellAt, type Grid } from "../core/grid";
import { NO_BLOCK, type Mosaic } from "../core/mosaic";
import { COLUMNS, TILE } from "./atlas";

export interface Palette {
  board: string;
  line: string;
  block: string;
  blockLight: string;
  blockDark: string;
  inside: string;
  mark: string;
}

/** Anything the board can show: it knows its size and how to draw one square. */
export interface Plan {
  width: number;
  height: number;
  draw(ctx: CanvasRenderingContext2D, col: number, row: number, x: number, y: number, size: number, palette: Palette): void;
  /** What's in a square, for the readout. */
  describe(col: number, row: number): string;
}

/** Picks out part of a plan. 1 is full strength, 0 leaves only the grid. */
export type Emphasis = (col: number, row: number) => number;

function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, palette: Palette) {
  ctx.fillStyle = palette.block;
  ctx.fillRect(x, y, size, size);
  if (size < 8) return;
  const edge = Math.max(1, Math.round(size / 9));
  ctx.fillStyle = palette.blockLight;
  ctx.fillRect(x, y, size, edge);
  ctx.fillRect(x, y, edge, size);
  ctx.fillStyle = palette.blockDark;
  ctx.fillRect(x, y + size - edge, size, edge);
  ctx.fillRect(x + size - edge, y, edge, size);
}

const CELL_NAMES: Record<Cell, string> = {
  [Cell.empty]: "empty",
  [Cell.inside]: "inside",
  [Cell.block]: "block",
  [Cell.centreLine]: "centre line",
  [Cell.centrePoint]: "centre",
};

export function shapePlan(grid: Grid): Plan {
  return {
    width: grid.width,
    height: grid.height,
    draw(ctx, col, row, x, y, size, palette) {
      const cell = cellAt(grid, col, row);
      if (cell === Cell.empty) return;
      if (cell === Cell.block) return drawBlock(ctx, x, y, size, palette);
      ctx.fillStyle = cell === Cell.inside ? palette.inside : palette.mark;
      ctx.fillRect(x, y, size, size);
      if (cell === Cell.centrePoint) ctx.fillRect(x, y, size, size);
    },
    describe: (col, row) => CELL_NAMES[cellAt(grid, col, row)],
  };
}

export function mosaicPlan(mosaic: Mosaic, atlas: HTMLImageElement | null): Plan {
  const at = (col: number, row: number) => mosaic.cells[row * mosaic.width + col];
  return {
    width: mosaic.width,
    height: mosaic.height,
    draw(ctx, col, row, x, y, size) {
      const index = at(col, row);
      if (index === NO_BLOCK) return;
      if (!atlas || size < 6) {
        const [r, g, b] = BLOCKS[index].rgb;
        ctx.fillStyle = `rgb(${r} ${g} ${b})`;
        ctx.fillRect(x, y, size, size);
        return;
      }
      ctx.imageSmoothingEnabled = false;
      const sx = (index % COLUMNS) * TILE;
      const sy = Math.floor(index / COLUMNS) * TILE;
      ctx.drawImage(atlas, sx, sy, TILE, TILE, x, y, size, size);
    },
    describe: (col, row) => (at(col, row) === NO_BLOCK ? "no block" : BLOCKS[at(col, row)].name),
  };
}

export function readPalette(el: Element): Palette {
  const css = getComputedStyle(el);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    board: v("--board"),
    line: v("--board-line"),
    block: v("--dye"),
    blockLight: v("--dye-light"),
    blockDark: v("--dye-dark"),
    inside: v("--board-inside"),
    mark: v("--dye-mark"),
  };
}

export interface Area {
  col: number;
  row: number;
  cols: number;
  rows: number;
}

/** Draws part of a plan with its top-left square at the canvas origin. Sizes are in device pixels. */
export function paint(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  area: Area,
  size: number,
  palette: Palette,
  emphasis?: Emphasis,
) {
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.board;
  ctx.fillRect(0, 0, area.cols * size, area.rows * size);
  for (let r = 0; r < area.rows; r++) {
    for (let c = 0; c < area.cols; c++) {
      const col = area.col + c;
      const row = area.row + r;
      if (col < 0 || row < 0 || col >= plan.width || row >= plan.height) continue;
      ctx.globalAlpha = emphasis ? emphasis(col, row) : 1;
      if (ctx.globalAlpha > 0) plan.draw(ctx, col, row, c * size, r * size, size, palette);
    }
  }
  ctx.globalAlpha = 1;
  if (size < 7) return;
  ctx.fillStyle = palette.line;
  const thick = Math.max(1, Math.round(size / 24));
  for (let c = 0; c <= area.cols; c++) ctx.fillRect(Math.min(c * size, area.cols * size - thick), 0, thick, area.rows * size);
  for (let r = 0; r <= area.rows; r++) ctx.fillRect(0, Math.min(r * size, area.rows * size - thick), area.cols * size, thick);
}

/** A small picture of the whole plan, for lists. */
export function thumbnail(plan: Plan, palette: Palette, px = 112): string {
  const full = document.createElement("canvas");
  const size = Math.max(1, Math.ceil((px * 2) / Math.max(plan.width, plan.height)));
  full.width = plan.width * size;
  full.height = plan.height * size;
  paint(full.getContext("2d")!, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, size, {
    ...palette,
    line: "transparent",
  });
  const small = document.createElement("canvas");
  const scale = px / Math.max(full.width, full.height);
  small.width = Math.max(1, Math.round(full.width * scale));
  small.height = Math.max(1, Math.round(full.height * scale));
  small.getContext("2d")!.drawImage(full, 0, 0, small.width, small.height);
  return small.toDataURL("image/png");
}

/** Saves a plan as a picture big enough to read on another screen. */
export function savePlan(plan: Plan, palette: Palette, name: string) {
  const size = Math.max(8, Math.min(24, Math.floor(4096 / Math.max(plan.width, plan.height))));
  const canvas = document.createElement("canvas");
  canvas.width = plan.width * size;
  canvas.height = plan.height * size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  paint(ctx, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, size, palette);
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${name}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  });
}
