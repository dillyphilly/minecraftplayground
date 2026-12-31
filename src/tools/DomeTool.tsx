import { lazy, Suspense, useMemo } from "react";
import { MAX_DOME, domeLevelPlan, domeLevels, makeDome } from "../core/dome";
import { buildId } from "../lib/builds";
import { useTitle, useUrlNumber, useView } from "../lib/hooks";
import { reloadOnce } from "../lib/reloadOnce";
import { Board } from "../plan/Board";
import { shapePlan } from "../plan/plan";
import { Facts } from "../ui/Facts";
import { NumberField } from "../ui/NumberField";
import { PlanActions } from "../ui/PlanActions";
import { ViewSwitch } from "../ui/ViewSwitch";
import { LevelPicker } from "./LevelPicker";
import { ShapeBuild } from "./ShapeBuild";

// three.js is large, so it only loads when someone opens the 3D view.
const DomeModel = lazy(() =>
  reloadOnce(() => import("./DomeModel"), "model", { default: Unavailable }),
);

function Unavailable() {
  return <div className="board">The 3D view didn't load. Check your connection, then reopen the app.</div>;
}

const VIEWS = [
  { id: "plan", name: "Plan" },
  { id: "model", name: "3D" },
  { id: "build", name: "Build it" },
] as const;

export function DomeTool() {
  useTitle("Domes | Minecraft Playground");
  const [diameter, setDiameter] = useUrlNumber("d", 25, 1, MAX_DOME);
  const [savedLevel, setLevel] = useUrlNumber("level", 1, 1, domeLevels(MAX_DOME));
  const [view, setView] = useView<"plan" | "model" | "build">("plan");

  const dome = useMemo(() => makeDome(diameter), [diameter]);
  const level = Math.min(savedLevel, dome.levels);
  const grid = useMemo(() => domeLevelPlan(dome, level), [dome, level]);
  const plan = useMemo(() => shapePlan(grid), [grid]);
  const settings = { tool: "dome", diameter, level } as const;
  const levelBlocks = dome.blocksPerLevel[level - 1];

  return (
    <main className="tool" data-tool="dome">
      <section className="tool-size">
        <h1>Dome</h1>
        <NumberField
          label="Blocks across the base"
          value={diameter}
          max={MAX_DOME}
          maxMessage={`${MAX_DOME} blocks is the widest dome this can plan.`}
          onChange={setDiameter}
        />
        <LevelPicker dome={dome} level={level} onChange={setLevel} />
      </section>
      <section className="tool-plan" aria-label="Plan">
        <div className="tool-bar">
          <ViewSwitch views={VIEWS} current={view} onChange={setView} />
          <PlanActions plan={plan} fileName={`dome-${diameter}-level-${level}`} settings={settings} shareable />
        </div>
        {view === "plan" && (
          <Board plan={plan} label={`Level ${level} of a dome ${diameter} blocks across, made of ${levelBlocks} blocks, seen from above`} />
        )}
        {view === "model" && (
          <Suspense fallback={<div className="board">Loading the 3D view</div>}>
            <DomeModel dome={dome} level={level} />
          </Suspense>
        )}
        {view === "build" && (
          <ShapeBuild
            tool="dome"
            buildId={buildId(settings)}
            planKey={`${diameter}:${level}`}
            grid={grid}
            plan={plan}
            shape="level"
            title={`Level ${level}, `}
            finish={
              level < dome.levels && (
                <button type="button" className="button primary" onClick={() => setLevel(level + 1)}>
                  Go to level {level + 1}
                </button>
              )
            }
          />
        )}
      </section>
      <section className="tool-more">
        <Facts
          facts={[
            { label: "Blocks in this level", count: levelBlocks },
            { label: "Blocks in the whole dome", count: dome.totalBlocks },
          ]}
        />
      </section>
    </main>
  );
}
