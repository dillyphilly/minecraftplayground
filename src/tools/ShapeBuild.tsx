import { useMemo, useState, type ReactNode } from "react";
import { blocks } from "../core/format";
import { Cell, cellAt, type Grid } from "../core/grid";
import { quarterGuide } from "../core/steps";
import { clamp, useProgress } from "../lib/hooks";
import { Board } from "../plan/Board";
import type { Area, Emphasis, Plan } from "../plan/plan";
import { BuildBar } from "../ui/BuildBar";

/** Plans wider than this open zoomed in on the row being built. */
const CLOSE_UP = 21;

interface ShapeBuildProps {
  tool: string;
  /** The saved build this plan belongs to, if it has been saved. */
  buildId: string;
  /** Identifies this plan, so progress is kept for it. */
  planKey: string;
  grid: Grid;
  plan: Plan;
  /** "circle" or "level". */
  shape: string;
  /** Goes before each instruction, e.g. "Level 3, ". */
  title?: string;
  finish?: ReactNode;
}

/** Follow a round plan: one quarter, row by row, then repeat it. */
export function ShapeBuild({ tool, buildId, planKey, grid, plan, shape, title = "", finish }: ShapeBuildProps) {
  const guide = useMemo(() => quarterGuide(grid), [grid]);
  const total = guide.rows.length + (guide.repeats ? 1 : 0);
  const [step, setStep] = useProgress(tool, planKey, total, buildId);
  const [closeUp, setCloseUp] = useState(true);

  const current = guide.rows.at(step);
  const canZoom = grid.width > CLOSE_UP && current !== undefined;

  const area = useMemo<Area | undefined>(() => {
    if (!canZoom || !closeUp) return undefined;
    const cols = Math.min(grid.width, Math.max(CLOSE_UP, current.to - current.from + 5));
    const place = (centre: number) => clamp(Math.round(centre - cols / 2), 0, grid.width - cols);
    return { col: place((current.from + current.to + 1) / 2), row: place(current.row), cols, rows: cols };
  }, [canZoom, closeUp, current, grid.width]);

  const emphasis = useMemo<Emphasis | undefined>(() => {
    if (!current) return undefined;
    const middle = Math.floor(grid.width / 2);
    return (col, row) => {
      if (cellAt(grid, col, row) !== Cell.block) return 0.7;
      const inGuide = row === guide.rows[0].row || col >= middle;
      if (!inGuide || row > current.row) return 0.14;
      return row === current.row ? 1 : 0.5;
    };
  }, [current, grid, guide]);

  return (
    <>
      <Board plan={plan} area={area} emphasis={emphasis} label={`Row ${step + 1} of the ${shape}, highlighted on the plan`} />
      {canZoom && (
        <button type="button" className="button zoom" onClick={() => setCloseUp(!closeUp)}>
          {closeUp ? "Show whole plan" : "Zoom to this row"}
        </button>
      )}
      <BuildBar unit="Row" step={step} total={total} onStep={setStep} finish={finish}>
        {!current ? (
          <>
            <strong>Repeat that quarter on the other sides</strong>
            <span>The {shape} is the same all the way round, so mirror what you've built to close it.</span>
          </>
        ) : step === 0 ? (
          <>
            <strong>
              {title}Row 1: place {blocks(current.blocks)}
            </strong>
            <span>
              {guide.inset > 0
                ? `This is the top edge on the plan, ${blocks(guide.inset)} in from the edge of the base.`
                : `This is the top edge of the ${shape} on the plan.`}
            </span>
          </>
        ) : (
          <>
            <strong>
              {title}Row {step + 1}: place {blocks(current.blocks)}
            </strong>
            <span>
              {current.gap === null
                ? "Start on the centre line and work right."
                : current.gap === 0
                  ? "Start right beside the centre line."
                  : `Leave ${current.gap} empty to the right of the centre line first.`}
            </span>
          </>
        )}
      </BuildBar>
    </>
  );
}
