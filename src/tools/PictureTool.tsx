import { useEffect, useMemo, useState } from "react";
import { NO_FILTER, filterBlocks, type BlockFilter } from "../core/blocks";
import { MAX_MOSAIC, countMosaic, makeMosaic } from "../core/mosaic";
import { buildId, type Settings } from "../lib/builds";
import { useTitle, useUrlNumber, useView } from "../lib/hooks";
import { readStored, writeStored } from "../lib/storage";
import { useAtlas } from "../plan/atlas";
import { Board } from "../plan/Board";
import { mosaicPlan } from "../plan/plan";
import { NumberField } from "../ui/NumberField";
import { PlanActions } from "../ui/PlanActions";
import { ViewSwitch } from "../ui/ViewSwitch";
import { BlockList, MaterialPicker } from "./BlockList";
import { loadPicture, samplePicture } from "./picture";
import { PictureBuild } from "./PictureBuild";
import { PictureInput } from "./PictureInput";

const VIEWS = [
  { id: "plan", name: "Plan" },
  { id: "build", name: "Build it" },
] as const;

/** The picture, remembered between visits so a phone can drop the tab mid-build. */
function usePicture() {
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const [id, setId] = useState(() => readStored("pictureId", 0));

  useEffect(() => {
    const saved = readStored<string | null>("picture", null);
    if (!saved) return;
    let live = true;
    loadPicture(saved).then(
      (canvas) => live && setPicture((current) => current ?? canvas),
      () => writeStored("picture", null),
    );
    return () => {
      live = false;
    };
  }, []);

  function change(next: HTMLCanvasElement | null) {
    setPicture(next);
    const nextId = Date.now();
    setId(nextId);
    writeStored("pictureId", nextId);
    writeStored("picture", null);
    if (next) writeStored("picture", next.toDataURL("image/png"));
  }
  return { picture, id, change };
}

export function PictureTool() {
  useTitle("Pictures | Minecraft Playground");
  const { picture, id, change } = usePicture();
  const [loading, setLoading] = useState(false);
  const [size, setSize] = useUrlNumber("r", 48, 1, MAX_MOSAIC);
  const [filter, setFilter] = useState<BlockFilter>(() => readStored("filter", NO_FILTER));
  const [view, setView] = useView<"plan" | "build">("plan");
  const atlas = useAtlas();

  useEffect(() => {
    writeStored("filter", filter);
  }, [filter]);

  const pool = useMemo(() => filterBlocks(filter), [filter]);
  const pixels = useMemo(() => picture && samplePicture(picture, size), [picture, size]);
  const mosaic = useMemo(() => pixels && makeMosaic(pixels, pool), [pixels, pool]);
  const plan = useMemo(() => mosaic && mosaicPlan(mosaic, atlas), [mosaic, atlas]);
  const counts = useMemo(() => (mosaic ? countMosaic(mosaic) : []), [mosaic]);

  const settings: Settings | null = mosaic && {
    tool: "picture",
    size,
    width: mosaic.width,
    height: mosaic.height,
    pictureId: id,
    filter,
  };

  return (
    <main className="tool" data-tool="picture">
      <section className="tool-size">
        <h1>Picture</h1>
        <PictureInput picture={picture} onChange={change} loading={loading} onLoading={setLoading} />
        {picture && (
          <NumberField
            label="Blocks along the longest side"
            value={size}
            max={MAX_MOSAIC}
            maxMessage={`${MAX_MOSAIC} blocks is the biggest picture this can plan.`}
            onChange={setSize}
          />
        )}
      </section>
      <section className="tool-plan" aria-label="Plan" aria-busy={loading}>
        {picture && mosaic && plan && settings ? (
          <>
            <div className="tool-bar">
              <ViewSwitch views={VIEWS} current={view} onChange={setView} />
              <PlanActions plan={plan} fileName={`picture-${mosaic.width}x${mosaic.height}`} settings={settings} picture={picture} />
            </div>
            {view === "plan" ? (
              <Board plan={plan} label={`Your picture in blocks, ${mosaic.width} wide and ${mosaic.height} high`} />
            ) : (
              <PictureBuild buildId={buildId(settings)} mosaic={mosaic} plan={plan} planKey={`${id}:${mosaic.width}x${mosaic.height}`} />
            )}
          </>
        ) : (
          <div className="board empty">
            <p>Choose a picture and it shows up here, rebuilt from Minecraft blocks.</p>
          </div>
        )}
      </section>
      {mosaic && (
        <section className="tool-more">
          <MaterialPicker filter={filter} onFilter={setFilter} />
          <BlockList counts={counts} filter={filter} onFilter={setFilter} />
        </section>
      )}
    </main>
  );
}
