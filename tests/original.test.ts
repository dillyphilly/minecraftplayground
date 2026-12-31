/**
 * original.json was recorded by running the first version of this app
 * (drphilllips/minecraft-playground). These tests keep every plan identical to it.
 */
import { expect, test } from "vitest";
import { filterBlocks, nearestBlock } from "../src/core/blocks";
import { makeCircle } from "../src/core/circle";
import { rgbToLab } from "../src/core/color";
import { domeLevelPlan, domeSection, makeDome } from "../src/core/dome";
import { countBlocks, type Grid } from "../src/core/grid";
import { quarterGuide } from "../src/core/steps";
import original from "./fixtures/original.json";

function hash(grid: Grid): number {
  let h = 2166136261;
  for (const cell of grid.cells) h = Math.imul(h ^ cell, 16777619);
  return h >>> 0;
}

/** [blocks in row 1, inset, blocks in row 2, ...], the numbers the old instructions gave. */
function guideNumbers(grid: Grid): number[] {
  const { inset, rows } = quarterGuide(grid);
  return rows.flatMap((row, i) => (i === 0 ? [row.blocks, inset] : [row.blocks]));
}

test("circles match, from 1 to 100 blocks wide", () => {
  for (const want of original.circles) {
    const circle = makeCircle(want.d);
    expect(countBlocks(circle.cells), `diameter ${want.d}`).toBe(want.blocks);
    expect(hash(circle), `diameter ${want.d}`).toBe(want.hash);
    expect(guideNumbers(circle), `diameter ${want.d}`).toEqual(want.steps);
  }
});

test("domes match, on every level", () => {
  for (const want of original.domes) {
    const dome = makeDome(want.d);
    expect(dome.totalBlocks).toBe(want.blocks);
    expect(dome.levels).toBe(want.levels.length);
    want.levels.forEach((level, i) => {
      const at = `diameter ${want.d}, level ${i + 1}`;
      const plan = domeLevelPlan(dome, i + 1);
      expect(dome.blocksPerLevel[i], at).toBe(level.blocks);
      expect(hash(plan), at).toBe(level.hash);
      expect(hash(domeSection(dome, i + 1)), at).toBe(level.side);
      expect(guideNumbers(plan), at).toEqual(level.steps);
    });
  }
});

test("colours match the same blocks, with and without filters", () => {
  for (const { filter, pool: size, samples } of original.matches) {
    const pool = filterBlocks({
      materials: filter.materials ?? [],
      excluded: filter.removeBlocks ?? [],
    });
    expect(pool).toHaveLength(size);
    for (const [r, g, b, id] of samples as [number, number, number, string][]) {
      expect(nearestBlock(pool, rgbToLab(r, g, b)).id).toBe(id);
    }
  }
});
