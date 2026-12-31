import { useState } from "react";
import { useLocation } from "wouter";
import { openBuild, removeBuild, useBuilds, type Build } from "../lib/builds";

function describe(build: Build) {
  const name =
    build.tool === "picture"
      ? `Picture, ${build.width} × ${build.height}`
      : `${build.tool === "circle" ? "Circle" : "Dome"}, ${build.diameter} across`;

  const notes: string[] = [];
  const { place } = build;
  if (build.tool === "dome") {
    const level = place?.key.split(":")[1] ?? build.level;
    notes.push(place ? `Level ${level}, row ${place.step + 1}` : `Level ${level}`);
  } else if (place) {
    notes.push(`${build.tool === "picture" ? "Column" : "Row"} ${place.step + 1}`);
  }
  if (build.tool === "picture") {
    const { materials, excluded } = build.filter;
    if (materials.length) notes.push(`${materials.length} ${materials.length === 1 ? "material" : "materials"}`);
    if (excluded.length) notes.push(`${excluded.length} left out`);
  }
  return { name, notes: notes.join(", ") };
}

export function MyBuilds() {
  const builds = useBuilds();
  if (builds.length === 0) return null;
  return (
    <section className="my-builds" aria-labelledby="my-builds">
      <h2 id="my-builds">My builds</h2>
      <ul>
        {builds.map((build) => (
          <BuildCard key={build.id} build={build} />
        ))}
      </ul>
    </section>
  );
}

function BuildCard({ build }: { build: Build }) {
  const [, navigate] = useLocation();
  const [confirming, setConfirming] = useState(false);
  const [missing, setMissing] = useState(false);
  const { name, notes } = describe(build);

  async function open() {
    const href = await openBuild(build);
    if (!href) return setMissing(true);
    // Carry on in the build view if they'd started building.
    navigate(href, { state: { view: build.place ? "build" : "plan" } });
  }

  return (
    <li data-tool={build.tool}>
      <button type="button" className="open" onClick={open}>
        <img src={build.thumb} alt="" />
        <strong>{name}</strong>
        <span>{missing ? "Couldn't open this one" : notes}</span>
      </button>
      <button
        type="button"
        className="delete"
        aria-label={confirming ? `Confirm deleting ${name}` : `Delete ${name}`}
        onClick={() => (confirming ? void removeBuild(build.id) : setConfirming(true))}
        onBlur={() => setConfirming(false)}
      >
        {confirming ? "Tap again to delete" : "Delete"}
      </button>
    </li>
  );
}
