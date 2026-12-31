import { insideCircle } from "./circle";
import { Cell, centreMark, countBlocks, type Grid } from "./grid";

export const MAX_DOME = 128;

export interface Dome {
  diameter: number;
  /** Number of layers. Level 1 is the base. */
  levels: number;
  /** One grid per level, base first: shell blocks, centre lines and hollow interior. */
  layers: Uint8Array[];
  blocksPerLevel: number[];
  totalBlocks: number;
}

export const domeLevels = (diameter: number): number => Math.ceil(diameter / 2);

/** The upper half of a hollow sphere, one block thick. */
export function makeDome(diameter: number): Dome {
  const r = diameter / 2;
  const levels = domeLevels(diameter);
  const base = Math.floor(r);

  const inside = (level: number, col: number, row: number): boolean => {
    if (col < 0 || row < 0 || col >= diameter || row >= diameter) return false;
    const dx = col + 0.5 - r;
    const dy = row + 0.5 - r;
    // Levels below zero still test the sphere, so the base isn't treated as a floor.
    const dz = base + level + 0.5 - r;
    return dx * dx + dy * dy + dz * dz <= r * r;
  };

  const layers: Uint8Array[] = [];
  for (let level = 0; level < levels; level++) {
    const cells = new Uint8Array(diameter * diameter);
    for (let row = 0; row < diameter; row++) {
      for (let col = 0; col < diameter; col++) {
        if (!inside(level, col, row)) continue;
        const onShell =
          !inside(level + 1, col, row) ||
          !inside(level - 1, col, row) ||
          !inside(level, col - 1, row) ||
          !inside(level, col + 1, row) ||
          !inside(level, col, row - 1) ||
          !inside(level, col, row + 1);
        cells[row * diameter + col] = onShell
          ? Cell.block
          : (centreMark(col, row, diameter) ?? Cell.inside);
      }
    }
    layers.push(cells);
  }

  const blocksPerLevel = layers.map(countBlocks);
  return {
    diameter,
    levels,
    layers,
    blocksPerLevel,
    totalBlocks: blocksPerLevel.reduce((a, b) => a + b, 0),
  };
}

/** One level seen from above, drawn over the dome's full footprint. `level` starts at 1. */
export function domeLevelPlan(dome: Dome, level: number): Grid {
  const { diameter } = dome;
  const layer = dome.layers[level - 1];
  const cells = new Uint8Array(diameter * diameter);
  for (let i = 0; i < cells.length; i++) {
    const inFootprint = insideCircle(i % diameter, Math.floor(i / diameter), diameter);
    cells[i] = layer[i] !== Cell.empty ? layer[i] : inFootprint ? Cell.inside : Cell.empty;
  }
  return { width: diameter, height: diameter, cells };
}

/** A cut through the middle of the dome, top level first, with one level marked. */
export function domeSection(dome: Dome, level: number): Grid {
  const { diameter, levels } = dome;
  const cells = new Uint8Array(diameter * levels);
  const middle = Math.floor(diameter / 2) * diameter;
  for (let row = 0; row < levels; row++) {
    const z = levels - 1 - row;
    for (let col = 0; col < diameter; col++) {
      const cell = dome.layers[z][middle + col];
      const hollow = cell !== Cell.empty && cell !== Cell.block;
      cells[row * diameter + col] = hollow && z !== level - 1 ? Cell.inside : cell;
    }
  }
  return { width: diameter, height: levels, cells };
}
