import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { BLOCKS } from "../core/blocks";
import { makeCircle } from "../core/circle";
import { domeSection, makeDome } from "../core/dome";
import { makeMosaic } from "../core/mosaic";
import { MyBuilds } from "./MyBuilds";
import { useDarkMode, useReducedMotion, useTitle } from "../lib/hooks";
import { spring } from "../lib/spring";
import { useAtlas } from "../plan/atlas";
import { mosaicPlan, paint, readPalette, shapePlan, type Plan } from "../plan/plan";
import { loadPicture, samplePicture } from "../tools/picture";
import sampleUrl from "../tools/sample.png";

const HOLE = 264;
const WIDEST = 21;

export function Home() {
  useTitle("Minecraft Playground");
  return (
    <main className="home">
      <div className="intro">
        <h1>Minecraft Playground</h1>
        <p>Plans for circles, domes and pictures. Pick a size, then build it one row at a time while you play.</p>
      </div>
      <MyBuilds />
      <div className="doors">
        <Door href="/circle" tool="circle" name="Circles" text="Towers, wells, arenas. Up to 256 blocks across.">
          <CirclePreview />
        </Door>
        <Door href="/dome" tool="dome" name="Domes" text="A plan for every level, plus the whole thing in 3D.">
          <DomePreview />
        </Door>
        <Door href="/image" tool="picture" name="Pictures" text="Turn any image into block art with a shopping list.">
          <PicturePreview />
        </Door>
      </div>
    </main>
  );
}

function Door(props: { href: string; tool: string; name: string; text: string; children: React.ReactNode }) {
  return (
    <Link href={props.href} className="door" data-tool={props.tool}>
      <div>
        <h2>{props.name}</h2>
        <p>{props.text}</p>
      </div>
      {props.children}
    </Link>
  );
}

const odd = (n: number) => 2 * Math.round((n - 1) / 2) + 1;
/** Shapes grow from 1 to 21 blocks across, in a window 22 blocks wide: room to overshoot. */
const shapeAcross = (air: number) => 1 + (WIDEST - 1) * air;
const shapeSize = (across: number) => Math.min(WIDEST, odd(across));
const SHARPEST = 44;

function CirclePreview() {
  const frame = useCallback((air: number) => {
    const across = shapeAcross(air);
    const size = shapeSize(across);
    return { size, width: across / (WIDEST + 1), plan: () => shapePlan(makeCircle(size)) };
  }, []);
  return <Preview frame={frame} />;
}

function DomePreview() {
  const frame = useCallback((air: number) => {
    const across = shapeAcross(air);
    const size = shapeSize(across);
    return { size, width: across / (WIDEST + 1), plan: () => shapePlan(domeSection(makeDome(size), 1)) };
  }, []);
  return <Preview frame={frame} grounded />;
}

function PicturePreview() {
  const atlas = useAtlas();
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let live = true;
    loadPicture(sampleUrl).then((canvas) => live && setPicture(canvas), () => {});
    return () => {
      live = false;
    };
  }, []);
  // Grows in size and sharpens together.
  const frame = useMemo(
    () =>
      picture &&
      ((air: number) => {
        const size = Math.min(SHARPEST, Math.max(1, Math.round(1 + (SHARPEST - 1) * air)));
        return {
          size,
          width: shapeAcross(air) / (WIDEST + 1),
          plan: () => mosaicPlan(makeMosaic(samplePicture(picture, size), BLOCKS), atlas),
        };
      }),
    [picture, atlas],
  );
  return <Preview frame={frame} />;
}

interface Frame {
  /** Plan size in blocks: each is drawn once and reused. */
  size: number;
  /** How much of the window's width it fills right now. */
  width: number;
  plan: () => Plan;
}

/** A window that springs in and out. It holds still, full, for people who prefer less motion. */
function Preview({ frame, grounded }: { frame: ((air: number) => Frame) | null; grounded?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useDarkMode();
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !frame) return;
    canvas.width = canvas.height = HOLE * 2;
    const palette = { ...readPalette(canvas), line: "transparent" };
    const drawn = new Map<number, HTMLCanvasElement>();

    const render = ({ size, plan: make }: Frame) => {
      let image = drawn.get(size);
      if (!image) {
        const plan = make();
        const cell = Math.floor((HOLE * 2) / plan.width);
        image = document.createElement("canvas");
        image.width = plan.width * cell;
        image.height = plan.height * cell;
        paint(image.getContext("2d")!, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, cell, palette);
        drawn.set(size, image);
      }
      return image;
    };

    let request = 0;
    const tick = (now: number) => {
      const next = frame(still ? 1 : spring(now));
      const image = render(next);
      const width = next.width * canvas.width;
      const height = (width * image.height) / image.width;
      const top = grounded ? canvas.height - height : (canvas.height - height) / 2;
      ctx.fillStyle = palette.board;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, (canvas.width - width) / 2, top, width, height);
      if (!still) request = requestAnimationFrame(tick);
    };
    tick(performance.now());
    return () => cancelAnimationFrame(request);
  }, [frame, grounded, dark, still]);

  return <canvas ref={ref} className="hole" aria-hidden="true" />;
}
