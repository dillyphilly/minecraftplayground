import { useMemo } from "react";
import { MAX_CIRCLE, makeCircle } from "../core/circle";
import { countBlocks } from "../core/grid";
import { buildId } from "../lib/builds";
import { useTitle, useUrlNumber, useView } from "../lib/hooks";
import { Board } from "../plan/Board";
import { shapePlan } from "../plan/plan";
import { Facts } from "../ui/Facts";
import { NumberField } from "../ui/NumberField";
import { PlanActions } from "../ui/PlanActions";
import { ViewSwitch } from "../ui/ViewSwitch";
import { ShapeBuild } from "./ShapeBuild";

const VIEWS = [
  { id: "plan", name: "Plan" },
  { id: "build", name: "Build it" },
] as const;

export function CircleTool() {
  useTitle("Circles | Minecraft Playground");
  const [diameter, setDiameter] = useUrlNumber("d", 31, 1, MAX_CIRCLE);
  const [view, setView] = useView<"plan" | "build">("plan");

  const grid = useMemo(() => makeCircle(diameter), [diameter]);
  const plan = useMemo(() => shapePlan(grid), [grid]);
  const settings = { tool: "circle", diameter } as const;
  const total = useMemo(() => countBlocks(grid.cells), [grid]);

  return (
    <main className="tool" data-tool="circle">
      <section className="tool-size">
        <h1>Circle</h1>
        <NumberField
          label="Blocks across"
          value={diameter}
          max={MAX_CIRCLE}
          maxMessage={`${MAX_CIRCLE} blocks is the widest circle this can plan.`}
          onChange={setDiameter}
        />
      </section>
      <section className="tool-plan" aria-label="Plan">
        <div className="tool-bar">
          <ViewSwitch views={VIEWS} current={view} onChange={setView} />
          <PlanActions plan={plan} fileName={`circle-${diameter}`} settings={settings} shareable />
        </div>
        {view === "plan" ? (
          <Board plan={plan} label={`Circle ${diameter} blocks across, made of ${total} blocks`} />
        ) : (
          <ShapeBuild tool="circle" buildId={buildId(settings)} planKey={String(diameter)} grid={grid} plan={plan} shape="circle" />
        )}
      </section>
      <section className="tool-more">
        <Facts facts={[{ label: "Blocks you need", count: total }]} />
      </section>
    </main>
  );
}
