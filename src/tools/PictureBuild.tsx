import { useMemo, useState } from "react";
import { columnRuns, type Mosaic } from "../core/mosaic";
import { readStored, useProgress, writeStored } from "../lib/hooks";
import { BlockIcon } from "../plan/BlockIcon";
import { Board } from "../plan/Board";
import type { Emphasis, Plan } from "../plan/plan";
import { BuildBar } from "../ui/BuildBar";

/** Follow a picture one column at a time, reading each as runs of the same block. */
export function PictureBuild({ mosaic, plan, planKey }: { mosaic: Mosaic; plan: Plan; planKey: string }) {
  const [column, setColumn] = useProgress("picture", planKey, mosaic.width);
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
      <div className="runs">
        <button type="button" className="button" onClick={flip}>
          {fromGround ? "Read from the top" : "Read from the ground up"}
        </button>
        <ol>
          {runs.map(({ block, count }, i) => (
            <li key={i}>
              <strong>{count}</strong>
              {block ? <BlockIcon block={block} /> : <span className="block-icon gap" />}
              {block ? block.name : "Leave empty"}
            </li>
          ))}
        </ol>
      </div>
      <BuildBar unit="Column" step={column} total={mosaic.width} onStep={setColumn}>
        <strong>
          Column {column + 1}, {fromGround ? "bottom to top" : "top to bottom"}
        </strong>
      </BuildBar>
    </>
  );
}
