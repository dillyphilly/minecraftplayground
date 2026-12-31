import data from "./blocks.data.json";
import { nearestIndex } from "./color";

export interface Block {
  /** Position in the texture atlas. */
  index: number;
  id: string;
  name: string;
  rgb: readonly number[];
  lab: readonly number[];
  materials: readonly string[];
}

export interface Material {
  id: string;
  name: string;
  /** Block shown beside the material's name. */
  icon: Block;
}

export interface BlockFilter {
  /** Only use these materials. Empty means use everything. */
  materials: string[];
  /** Block ids never to use. */
  excluded: string[];
}

export const NO_FILTER: BlockFilter = { materials: [], excluded: [] };

const title = (id: string) =>
  id.split("_").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

export const BLOCKS: readonly Block[] = data.blocks.map((block, index) => ({
  ...block,
  index,
  name: title(block.id),
}));

const byId = new Map(BLOCKS.map((block) => [block.id, block]));

export function blockById(id: string): Block {
  const block = byId.get(id);
  if (!block) throw new Error(`Unknown block: ${id}`);
  return block;
}

export const MATERIALS: readonly Material[] = data.materials.map(({ id, icon }) => ({
  id,
  name: title(id),
  icon: blockById(icon),
}));

export function filterBlocks({ materials, excluded }: BlockFilter): Block[] {
  return BLOCKS.filter(
    (block) =>
      !excluded.includes(block.id) &&
      (materials.length === 0 || block.materials.some((m) => materials.includes(m))),
  );
}

const blocksLeftIn = (material: string, excluded: string[]) =>
  BLOCKS.some((b) => b.materials.includes(material) && !excluded.includes(b.id));

/** Stop using a block. A chosen material with no blocks left is dropped too. */
export function excludeBlock(filter: BlockFilter, id: string): BlockFilter {
  if (filter.excluded.includes(id)) return filter;
  const excluded = [...filter.excluded, id];
  const next = { materials: filter.materials.filter((m) => blocksLeftIn(m, excluded)), excluded };
  return filterBlocks(next).length > 0 ? next : filter;
}

export function restoreBlock(filter: BlockFilter, id: string): BlockFilter {
  return { ...filter, excluded: filter.excluded.filter((other) => other !== id) };
}

/** Turn a material on or off. Turning on one that was fully excluded brings its blocks back. */
export function toggleMaterial(filter: BlockFilter, id: string): BlockFilter {
  if (filter.materials.includes(id)) {
    return { ...filter, materials: filter.materials.filter((m) => m !== id) };
  }
  const excluded = blocksLeftIn(id, filter.excluded)
    ? filter.excluded
    : filter.excluded.filter((b) => !blockById(b).materials.includes(id));
  return { materials: [...filter.materials, id], excluded };
}

export function nearestBlock(pool: readonly Block[], lab: readonly number[]): Block {
  return pool[nearestIndex(pool, lab[0], lab[1], lab[2])];
}
