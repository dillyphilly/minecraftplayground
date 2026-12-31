import { useEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { clamp, useDarkMode, useSize } from "../lib/hooks";
import { paint, readPalette, type Area, type Emphasis, type Plan } from "./plan";

const LOUPE_CELLS = 9;
const LOUPE_CELL_PX = 20;
const LOUPE_PX = LOUPE_CELLS * LOUPE_CELL_PX;
/** Below this many pixels per square, pointing at the plan opens the magnifier. */
const EASY_TO_READ = 15;

interface BoardProps {
  plan: Plan;
  label: string;
  /** Show only part of the plan. */
  area?: Area;
  emphasis?: Emphasis;
}

interface Pointer {
  col: number;
  row: number;
  x: number;
  y: number;
  touch: boolean;
}

export function Board({ plan, label, area, emphasis }: BoardProps) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const { width, height } = useSize(frame);
  const dark = useDarkMode();
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const touched = useRef(false);

  const view = useMemo(
    () => area ?? { col: 0, row: 0, cols: plan.width, rows: plan.height },
    [area, plan.width, plan.height],
  );
  const ratio = window.devicePixelRatio || 1;
  // Whole device pixels per square keeps every square the same size.
  const fit = Math.min(width / view.cols, height / view.rows, 44) * ratio;
  const size = Math.max(1, Math.floor(fit));
  const cssSize = size / ratio;
  const magnify = cssSize < EASY_TO_READ;

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || width === 0) return;
    el.width = view.cols * size;
    el.height = view.rows * size;
    paint(ctx, plan, view, size, readPalette(el), emphasis);
  }, [plan, view, emphasis, size, width, dark]);

  const spot = pointer && pointer.col < plan.width && pointer.row < plan.height ? pointer : null;

  useEffect(() => {
    const el = loupe.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !spot) return;
    const cell = Math.round(LOUPE_CELL_PX * ratio);
    el.width = LOUPE_CELLS * cell;
    el.height = LOUPE_CELLS * cell;
    const half = Math.floor(LOUPE_CELLS / 2);
    const palette = readPalette(el);
    paint(ctx, plan, { col: spot.col - half, row: spot.row - half, cols: LOUPE_CELLS, rows: LOUPE_CELLS }, cell, palette, emphasis);
    ctx.strokeStyle = getComputedStyle(el).color;
    ctx.lineWidth = 2 * ratio;
    ctx.strokeRect(half * cell, half * cell, cell, cell);
  }, [plan, spot, emphasis, ratio, dark]);

  // A magnifier opened by touch stays up until the next tap elsewhere.
  const touching = pointer?.touch ?? false;
  useEffect(() => {
    if (!touching) return;
    const close = (e: Event) => {
      if (e.target !== canvas.current) setPointer(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [touching]);

  function show(e: MouseEvent<HTMLCanvasElement>, touch: boolean) {
    const canvasBox = e.currentTarget.getBoundingClientRect();
    const frameBox = frame.current!.getBoundingClientRect();
    setPointer({
      col: view.col + clamp(Math.floor((e.clientX - canvasBox.left) / cssSize), 0, view.cols - 1),
      row: view.row + clamp(Math.floor((e.clientY - canvasBox.top) / cssSize), 0, view.rows - 1),
      x: e.clientX - frameBox.left,
      y: e.clientY - frameBox.top,
      touch,
    });
  }

  const hover = (e: PointerEvent<HTMLCanvasElement>) => e.pointerType === "mouse" && show(e, false);

  const loupeStyle = spot && {
    left: clamp(spot.x - LOUPE_PX / 2, 0, Math.max(0, width - LOUPE_PX)),
    // Above the pointer when there's room, so a finger doesn't cover it.
    top: spot.y > LOUPE_PX + 28 ? spot.y - LOUPE_PX - 28 : spot.y + 28,
  };

  return (
    <div className="board" ref={frame}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={label}
        style={{ width: view.cols * cssSize, height: view.rows * cssSize }}
        // A finger has to tap. Browsers don't send a click for a swipe, so scrolling is left alone.
        onPointerDown={(e) => {
          touched.current = e.pointerType !== "mouse";
          hover(e);
        }}
        onPointerMove={hover}
        onClick={(e) => touched.current && show(e, true)}
        // The browser cancels the touch when it starts scrolling: get out of the way.
        onPointerCancel={() => setPointer(null)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPointer(null)}
      />
      {spot && loupeStyle && (
        <div className="loupe" style={loupeStyle} aria-hidden="true">
          {magnify && <canvas ref={loupe} style={{ width: LOUPE_PX, height: LOUPE_PX }} />}
          <p>
            Row {spot.row + 1}, column {spot.col + 1}: {plan.describe(spot.col, spot.row)}
          </p>
        </div>
      )}
    </div>
  );
}
