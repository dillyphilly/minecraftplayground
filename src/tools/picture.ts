import type { Pixels } from "../core/mosaic";
import { fitSize } from "../core/mosaic";

/** Pictures are kept at this size: plenty for a 256-block plan, small enough to remember. */
const KEEP_SIZE = 512;

/** Loads any picture the browser can open and shrinks it. */
export async function loadPicture(src: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const w = img.naturalWidth || KEEP_SIZE;
  const h = img.naturalHeight || KEEP_SIZE;
  return draw(img, fitSize(w, h, Math.min(KEEP_SIZE, Math.max(w, h))));
}

export async function loadPictureFile(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    return await loadPicture(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function draw(source: CanvasImageSource, size: { width: number; height: number }): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, size.width, size.height);
  return canvas;
}

/** One pixel per block, `size` blocks along the longest edge. */
export function samplePicture(picture: HTMLCanvasElement, size: number): Pixels {
  const fitted = draw(picture, fitSize(picture.width, picture.height, size));
  return fitted.getContext("2d")!.getImageData(0, 0, fitted.width, fitted.height);
}
