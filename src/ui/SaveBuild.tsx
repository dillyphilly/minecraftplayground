import { useState } from "react";
import { Link } from "wouter";
import { buildId, saveBuild, useBuilds, type Settings } from "../lib/builds";
import { readPalette, thumbnail, type Plan } from "../plan/plan";

/** Saves to My builds. Once saved, it becomes the way back to the list. */
export function SaveBuild({ settings, plan, picture }: { settings: Settings; plan: Plan; picture?: HTMLCanvasElement }) {
  const id = buildId(settings);
  const saved = useBuilds().some((build) => build.id === id);
  const [failed, setFailed] = useState(false);

  if (saved) {
    return (
      <Link href="/" className="button saved">
        ✓ In My builds
      </Link>
    );
  }
  return (
    <button
      type="button"
      className="button primary"
      onClick={async (e) => {
        const thumb = thumbnail(plan, readPalette(e.currentTarget));
        setFailed(!(await saveBuild(settings, thumb, picture?.toDataURL("image/png"))));
      }}
    >
      {failed ? "Couldn't save, try again" : "Save build"}
    </button>
  );
}
