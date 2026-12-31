/** "My builds": plans someone chose to keep, with where they'd got to. */
import { useSyncExternalStore } from "react";
import type { BlockFilter } from "../core/blocks";
import { deletePicture, getPicture, putPicture } from "./pictureStore";
import { readStored, writeStored } from "./storage";

/** A step reached, for one particular plan (`key`). */
export interface Place {
  key: string;
  step: number;
}

export type Settings =
  | { tool: "circle"; diameter: number }
  | { tool: "dome"; diameter: number; level: number }
  | { tool: "picture"; size: number; width: number; height: number; pictureId: number; filter: BlockFilter };

export type Build = Settings & { id: string; thumb: string; savedAt: number; place: Place | null };

/** The same settings always give the same id, so saving twice can't make copies. */
export function buildId(settings: Settings): string {
  if (settings.tool !== "picture") return `${settings.tool}:${settings.diameter}`;
  const { pictureId, size, filter } = settings;
  return ["picture", pictureId, size, [...filter.materials].sort(), [...filter.excluded].sort()].join(":");
}

/** The place belongs to this build if it's for the same plan (or, for domes, any of its levels). */
export function placeFor(settings: Settings, place: Place | null): Place | null {
  if (!place) return null;
  if (settings.tool === "circle") return place.key === String(settings.diameter) ? place : null;
  if (settings.tool === "dome") return place.key.startsWith(`${settings.diameter}:`) ? place : null;
  return place.key === `${settings.pictureId}:${settings.width}x${settings.height}` ? place : null;
}

let cache: Build[] | undefined;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());
const list = () => (cache ??= readStored<Build[]>("builds", []));

function write(next: Build[]): boolean {
  if (!writeStored("builds", next)) return false;
  cache = next;
  changed();
  return true;
}

globalThis.addEventListener?.("storage", () => {
  cache = undefined;
  changed();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useBuilds = () => useSyncExternalStore(subscribe, list);
export const findBuild = (id: string) => list().find((build) => build.id === id);

/** Returns false if this browser wouldn't store it. */
export async function saveBuild(settings: Settings, thumb: string, picture?: string): Promise<boolean> {
  try {
    if (settings.tool === "picture") {
      if (!picture) return false;
      await putPicture(settings.pictureId, picture);
    }
  } catch {
    return false;
  }
  const id = buildId(settings);
  const place = placeFor(settings, readStored<Place | null>(`step:${settings.tool}`, null));
  // Ask the browser not to clear this site's data when space runs low.
  void navigator.storage?.persist?.();
  return write([{ ...settings, id, thumb, savedAt: Date.now(), place }, ...list().filter((b) => b.id !== id)]);
}

/** Keeps a saved build's place up to date as someone builds it. */
export function keepPlace(id: string, place: Place) {
  if (findBuild(id)) write(list().map((b) => (b.id === id ? { ...b, place } : b)));
}

export async function removeBuild(id: string) {
  const build = findBuild(id);
  const rest = list().filter((b) => b.id !== id);
  if (!build || !write(rest)) return;
  if (build.tool === "picture" && !rest.some((b) => b.tool === "picture" && b.pictureId === build.pictureId)) {
    await deletePicture(build.pictureId).catch(() => {});
  }
}

/** Puts a saved build back on the workbench and returns the address to open. */
export async function openBuild(build: Build): Promise<string | null> {
  if (build.tool === "picture") {
    const picture = await getPicture(build.pictureId).catch(() => undefined);
    if (!picture || !writeStored("picture", picture)) return null;
    writeStored("pictureId", build.pictureId);
    writeStored("filter", build.filter);
  }
  writeStored(`step:${build.tool}`, build.place);
  if (build.tool === "circle") return `/circle?d=${build.diameter}`;
  if (build.tool === "picture") return `/image?r=${build.size}`;
  const level = Number(build.place?.key.split(":")[1] ?? build.level);
  return `/dome?d=${build.diameter}&level=${level}`;
}
