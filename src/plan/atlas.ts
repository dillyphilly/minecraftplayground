import { useEffect, useState } from "react";
import { BLOCKS } from "../core/blocks";
import url from "./atlas.png";

export const TILE = 16;
export const COLUMNS = 16; // keep in step with scripts/assets.mjs
export const ROWS = Math.ceil(BLOCKS.length / COLUMNS);
export const atlasUrl = url;

let loading: Promise<HTMLImageElement> | undefined;

export function loadAtlas(): Promise<HTMLImageElement> {
  loading ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      loading = undefined;
      reject(new Error("Block textures did not load"));
    };
    img.src = url;
  });
  return loading;
}

/** The texture sheet, or null until it is ready. Plans fall back to flat colours without it. */
export function useAtlas(): HTMLImageElement | null {
  const [atlas, setAtlas] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    let live = true;
    loadAtlas().then((img) => live && setAtlas(img), () => {});
    return () => {
      live = false;
    };
  }, []);
  return atlas;
}
