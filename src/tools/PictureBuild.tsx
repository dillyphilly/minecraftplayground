import { useMemo, useState } from "react";
import { columnRuns, type Mosaic } from "../core/mosaic";
import { useProgress } from "../lib/hooks";
import { readStored, writeStored } from "../lib/storage";
import { BlockIcon } from "../plan/BlockIcon";
import { Board } from "../plan/Board";
import type { Emphasis, Plan } from "../plan/plan";
import { BuildBar } from "../ui/BuildBar";

/** Follow a picture one column at a time, reading each as runs of the same block. */
interface PictureBuildProps {
  mosaic: Mosaic;
  plan: Plan;
  planKey: string;
  buildId: string;
}

export function PictureBuild({ mosaic, plan, planKey, buildId }: PictureBuildProps) {
  const [column, setColumn] = useProgress("picture", planKey, mosaic.width, buildId);
  const [fromGround, setFromGround] = useState(() => readStored("fromGround", false));
  const runs = useMemo(() => columnRuns(mosaic, column, fromGround), [mosaic, column, fromGround]);
  const emphasis = useMemo<Emphasis>(() => (col) => (col === column ? 1 : 0.25), [column]);

  function flip() {
    setFromGround(!fromGround);
    writeStored("fromGround", !fromGround);
  }

  return (
    <>
      <Board plan={plan} emphasis={emphasis} label={`Column ${column + 1} of the picture, highlighted`} />
      <BuildBar unit="Column" step={column} total={mosaic.width} onStep={setColumn}>
        <div className="column-head">
          <strong>Column {column + 1}</strong>
          <button type="button" className="button" onClick={flip}>
            {fromGround ? "Bottom to top" : "Top to bottom"} ⇅
          </button>
        </div>
        {/* Scrolls on its own, so a busy column never pushes Next or the picture away. */}
        <ol className="runs" key={column} tabIndex={0} aria-label="Blocks in this column, in order">
          {runs.map(({ block, count }, i) => (
            <li key={i}>
              <strong>{count}</strong>
              {block ? <BlockIcon block={block} /> : <span className="block-icon gap" />}
              <span>{block ? block.name : "Leave empty"}</span>
            </li>
          ))}
        </ol>
      </BuildBar>
    </>
  );
}
