import { expect, test } from "vitest";
import { buildId, placeFor } from "../src/lib/builds";
import { SPRING_MS, spring } from "../src/lib/spring";
import { makeCircle } from "../src/core/circle";
import { quarterGuide } from "../src/core/steps";
import { BLOCKS, NO_FILTER, excludeBlock, filterBlocks, restoreBlock, toggleMaterial } from "../src/core/blocks";
import { stacks } from "../src/core/format";
import { NO_BLOCK, columnRuns, countMosaic, fitSize, makeMosaic } from "../src/core/mosaic";

const pixels = (width: number, colours: number[][]) => ({
  width,
  height: colours.length / width,
  data: Uint8ClampedArray.from(colours.flat()),
});
const white = [247, 248, 248, 255];
const black = [8, 10, 15, 255];
const clear = [0, 0, 0, 0];

test("pictures keep their shape", () => {
  expect(fitSize(1000, 500, 50)).toEqual({ width: 50, height: 25 });
  expect(fitSize(10, 5000, 50)).toEqual({ width: 1, height: 50 });
});

test("see-through pixels need no block", () => {
  const mosaic = makeMosaic(pixels(2, [white, clear, white, black]), BLOCKS);
  expect(mosaic.cells[1]).toBe(NO_BLOCK);
  expect(countMosaic(mosaic).map((c) => [c.block.id, c.count])).toEqual([
    ["white_wool", 2],
    ["black_concrete", 1],
  ]);
});

test("columns read as runs, in either direction", () => {
  const mosaic = makeMosaic(pixels(1, [white, white, clear, black]), BLOCKS);
  const read = (up: boolean) => columnRuns(mosaic, 0, up).map((r) => [r.block?.id, r.count]);
  expect(read(false)).toEqual([["white_wool", 2], [undefined, 1], ["black_concrete", 1]]);
  expect(read(true)).toEqual([["black_concrete", 1], [undefined, 1], ["white_wool", 2]]);
});

test("filters never leave you without blocks", () => {
  const bamboo = BLOCKS.filter((b) => b.materials.includes("bamboo"));
  let filter = toggleMaterial(NO_FILTER, "bamboo");
  for (const block of bamboo) filter = excludeBlock(filter, block.id);
  expect(filter.materials).toEqual([]);
  expect(filterBlocks(filter)).toHaveLength(BLOCKS.length - bamboo.length);

  filter = toggleMaterial(filter, "bamboo");
  expect(filterBlocks(filter)).toEqual(bamboo);

  let everything = NO_FILTER;
  for (const block of BLOCKS) everything = excludeBlock(everything, block.id);
  expect(filterBlocks(everything)).toHaveLength(1);
  expect(filterBlocks(restoreBlock(everything, BLOCKS[0].id))).toHaveLength(2);
});

test("stacks", () => {
  expect([5, 64, 133].map(stacks)).toEqual(["", "1 stack", "2 stacks + 5"]);
});

test("rows say how far to start from the centre line", () => {
  // 7 wide: the top row is 3, then one block straight after the row above.
  const { rows } = quarterGuide(makeCircle(7));
  expect(rows.map((r) => [r.blocks, r.gap])).toEqual([
    [3, null],
    [1, 1],
    [1, 2],
    [1, 2],
  ]);
});

test("previews spring: launch, overshoot, settle, then drop and rebound", () => {
  const frames = Array.from({ length: SPRING_MS }, (_, ms) => spring(ms));
  expect(frames[0]).toBe(0);
  expect(spring(SPRING_MS * 0.55)).toBeCloseTo(1);
  expect(Math.max(...frames)).toBeGreaterThan(1.03);
  expect(Math.max(...frames)).toBeLessThan(1.05);
  expect(Math.min(...frames)).toBeGreaterThanOrEqual(0);
  // Quickest at the bottom, on the way out and on the way in.
  expect(frames[16]).toBeGreaterThan(0.03);
  expect(frames[SPRING_MS - 16]).toBeGreaterThan(0.02);
  for (let ms = 0; ms < 2 * SPRING_MS; ms += 16) expect(Math.abs(spring(ms + 16) - spring(ms))).toBeLessThan(0.05);
});

test("a saved build is recognised by its settings, and only takes its own place", () => {
  const picture = { tool: "picture", size: 4, width: 4, height: 3, pictureId: 7 } as const;
  const a = { ...picture, filter: { materials: ["wood", "stone"], excluded: [] } };
  const b = { ...picture, filter: { materials: ["stone", "wood"], excluded: [] } };
  expect(buildId(a)).toBe(buildId(b));
  expect(placeFor(a, { key: "7:4x3", step: 2 })?.step).toBe(2);
  const dome = { tool: "dome", diameter: 2, level: 1 } as const;
  expect(placeFor(dome, { key: "2:1", step: 1 })?.step).toBe(1);
  expect(placeFor(dome, { key: "25:1", step: 1 })).toBeNull();
});
