import type { Block } from "../core/blocks";
import { COLUMNS, ROWS, atlasUrl } from "./atlas";

export function BlockIcon({ block, size = 32 }: { block: Block; size?: number }) {
  return (
    <span
      className="block-icon"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${atlasUrl})`,
        backgroundSize: `${COLUMNS * size}px ${ROWS * size}px`,
        backgroundPosition: `${-(block.index % COLUMNS) * size}px ${-Math.floor(block.index / COLUMNS) * size}px`,
      }}
    />
  );
}
