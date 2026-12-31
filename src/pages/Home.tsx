import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { BLOCKS } from "../core/blocks";
import { makeCircle } from "../core/circle";
import { domeLevelPlan, domeLevels, makeDome } from "../core/dome";
import { makeMosaic } from "../core/mosaic";
import { MyBuilds } from "./MyBuilds";
import { useDarkMode, useReducedMotion, useTitle } from "../lib/hooks";
import { SPRING_MS, blocksAt, domeTurn, spring } from "../lib/spring";
import { mosaicPlan, paint, readPalette, shapePlan, type Plan } from "../plan/plan";
import { loadPicture, samplePicture } from "../tools/picture";
import sampleUrl from "../tools/sample.png";

const HOLE = 264;
/** Largest preview, in blocks: fewer on a phone, where the windows are small. */
const widest = () => (matchMedia("(max-width: 655px)").matches ? 25 : 49);

export function Home() {
  useTitle("Minecraft Playground");
  // All three previews move to one clock, so they stay in step.
  const [start] = useState(() => performance.now());
  return (
    <main className="home">
      <div className="intro">
        <h1>Minecraft Playground</h1>
        <p>Plans for circles, domes and pictures. Pick a size, then build it one row at a time while you play.</p>
      </div>
      <MyBuilds />
      <div className="doors">
        <Door href="/circle" tool="circle" name="Circles" text="Towers, wells, arenas. Up to 256 blocks across.">
          <CirclePreview start={start} />
        </Door>
        <Door href="/dome" tool="dome" name="Domes" text="A plan for every level, plus the whole thing in 3D.">
          <DomePreview start={start} />
        </Door>
        <Door href="/image" tool="picture" name="Pictures" text="Turn any image into block art with a shopping list.">
          <PicturePreview start={start} />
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

/** One to three blocks sit small in the window. From five up, the plan fills it. */
const widthFor = (blocks: number) => Math.min(0.955, blocks * 0.2);

function CirclePreview({ start }: { start: number }) {
  const frame = useCallback((ms: number) => {
    const size = blocksAt(spring(ms), widest());
    return { key: `${size}`, width: widthFor(size), plan: () => shapePlan(makeCircle(size)) };
  }, []);
  return <Preview start={start} frame={frame} />;
}

function DomePreview({ start }: { start: number }) {
  const frame = useCallback((ms: number) => {
    const turn = domeTurn(ms);
    const size = blocksAt(turn.size, widest());
    const level = 1 + Math.round((domeLevels(size) - 1) * turn.level);
    return { key: `${size}:${level}`, width: widthFor(size), plan: () => shapePlan(domeLevelPlan(makeDome(size), level)) };
  }, []);
  return <Preview start={start} frame={frame} />;
}

function PicturePreview({ start }: { start: number }) {
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    let live = true;
    loadPicture(sampleUrl).then((canvas) => live && setPicture(canvas), () => {});
    return () => {
      live = false;
    };
  }, []);
  // Sharpens from a single block, in flat colour so it stays readable this small.
  const frame = useMemo(
    () =>
      picture &&
      ((ms: number) => {
        const size = blocksAt(spring(ms), widest());
        return {
          key: `${size}`,
          width: widthFor(size),
          plan: () => mosaicPlan(makeMosaic(samplePicture(picture, size), BLOCKS), null),
        };
      }),
    [picture],
  );
  return <Preview start={start} frame={frame} gaps />;
}

interface Frame {
  /** Names the drawing: each is made once and reused. */
  key: string;
  /** How much of the window's width it fills. */
  width: number;
  plan: () => Plan;
}

interface PreviewProps {
  start: number;
  frame: ((ms: number) => Frame) | null;
  /** Separate the blocks with the window's colour rather than faint grid lines. */
  gaps?: boolean;
}

/** An animated window. It holds still, full size, for people who prefer less motion. */
function Preview({ start, frame, gaps }: PreviewProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useDarkMode();
  const still = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !frame) return;
    canvas.width = canvas.height = HOLE * 2;
    const colours = readPalette(canvas);
    const palette = gaps ? { ...colours, line: colours.board } : colours;
    const drawn = new Map<string, HTMLCanvasElement>();

    const render = ({ key, plan: make }: Frame) => {
      let image = drawn.get(key);
      if (!image) {
        const plan = make();
        const cell = Math.floor((HOLE * 2) / plan.width);
        image = document.createElement("canvas");
        image.width = plan.width * cell;
        image.height = plan.height * cell;
        paint(image.getContext("2d")!, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, cell, palette);
        drawn.set(key, image);
      }
      return image;
    };

    let request = 0;
    const tick = (now: number) => {
      // Half a cycle in is full size at ground level.
      const next = frame(still ? SPRING_MS / 2 - 1 : Math.max(0, now - start));
      const image = render(next);
      const width = next.width * canvas.width;
      const height = (width * image.height) / image.width;
      ctx.fillStyle = palette.board;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
      if (!still) request = requestAnimationFrame(tick);
    };
    tick(performance.now());
    return () => cancelAnimationFrame(request);
  }, [start, frame, gaps, dark, still]);

  return <canvas ref={ref} className="hole" aria-hidden="true" />;
}
