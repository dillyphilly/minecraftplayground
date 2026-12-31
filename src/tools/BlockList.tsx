import {
  MATERIALS,
  NO_FILTER,
  blockById,
  excludeBlock,
  restoreBlock,
  toggleMaterial,
  type BlockFilter,
} from "../core/blocks";
import { stacks } from "../core/format";
import type { BlockCount } from "../core/mosaic";
import { BlockIcon } from "../plan/BlockIcon";

interface FilterProps {
  filter: BlockFilter;
  onFilter: (filter: BlockFilter) => void;
}

/** Choose which materials the picture may use. */
export function MaterialPicker({ filter, onFilter }: FilterProps) {
  const active = filter.materials.length + filter.excluded.length;
  return (
    <details className="materials">
      <summary>
        Materials
        <span>
          {filter.materials.length === 0 ? "all in use" : `${filter.materials.length} of ${MATERIALS.length} in use`}
        </span>
      </summary>
      <p className="hint">Pick the ones you have. With none picked, every material is used.</p>
      <div className="chips">
        {MATERIALS.map((material) => (
          <button
            key={material.id}
            type="button"
            className="chip"
            aria-pressed={filter.materials.includes(material.id)}
            onClick={() => onFilter(toggleMaterial(filter, material.id))}
          >
            <BlockIcon block={material.icon} size={20} />
            {material.name}
          </button>
        ))}
      </div>
      {active > 0 && (
        <button type="button" className="button" onClick={() => onFilter(NO_FILTER)}>
          Use everything again
        </button>
      )}
    </details>
  );
}

/** The shopping list, with a way to rule out blocks you don't want. */
export function BlockList({ counts, filter, onFilter }: FilterProps & { counts: BlockCount[] }) {
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  return (
    <section className="block-list">
      <h2>
        {total.toLocaleString("en")} blocks, {counts.length} {counts.length === 1 ? "kind" : "kinds"}
      </h2>
      {filter.excluded.length > 0 && (
        <div className="excluded">
          <p className="hint">Not using these. Tap one to bring it back.</p>
          <div className="chips">
            {filter.excluded.map((id) => (
              <button key={id} type="button" className="chip" onClick={() => onFilter(restoreBlock(filter, id))}>
                <BlockIcon block={blockById(id)} size={20} />
                {blockById(id).name}
              </button>
            ))}
          </div>
        </div>
      )}
      <ul>
        {counts.map(({ block, count }) => (
          <li key={block.id}>
            <BlockIcon block={block} />
            <div>
              {block.name}
              <span>
                <strong>{count.toLocaleString("en")}</strong> {stacks(count) && `(${stacks(count)})`}
              </span>
            </div>
            {counts.length > 1 && (
              <button
                type="button"
                className="round-button small"
                aria-label={`Don't use ${block.name}`}
                title="Don't use this block"
                onClick={() => onFilter(excludeBlock(filter, block.id))}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
