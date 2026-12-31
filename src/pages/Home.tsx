import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { BLOCKS } from "../core/blocks";
import { makeCircle } from "../core/circle";
import { domeSection, makeDome } from "../core/dome";
import { makeMosaic } from "../core/mosaic";
import { useDarkMode, useReducedMotion, useTitle } from "../lib/hooks";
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

/** Eases back and forth through 0..steps-1. Holds still for people who prefer less motion. */
function useBreathing(steps: number, rest: number): number {
  const still = useReducedMotion();
  const [step, setStep] = useState(rest);
  useEffect(() => {
    if (still) return;
    const started = performance.now();
    const timer = setInterval(() => {
      const phase = ((performance.now() - started) / 9000) * 2 * Math.PI;
      setStep(Math.round((0.5 - 0.5 * Math.cos(phase + Math.PI)) * (steps - 1)));
    }, 80);
    return () => clearInterval(timer);
  }, [steps, still]);
  return still ? rest : step;
}

const odd = (step: number) => 3 + step * 2;
const SHAPE_STEPS = (WIDEST - 3) / 2 + 1;

function CirclePreview() {
  const step = useBreathing(SHAPE_STEPS, SHAPE_STEPS - 1);
  const plan = useMemo(() => shapePlan(makeCircle(odd(step))), [step]);
  return <Preview plan={plan} across={WIDEST + 1} />;
}

function DomePreview() {
  const step = useBreathing(SHAPE_STEPS, SHAPE_STEPS - 1);
  const plan = useMemo(() => shapePlan(domeSection(makeDome(odd(step)), 1)), [step]);
  return <Preview plan={plan} across={WIDEST + 1} grounded />;
}

function PicturePreview() {
  const atlas = useAtlas();
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const step = useBreathing(10, 7);
  const size = [4, 6, 8, 11, 12, 16, 22, 24, 33, 44][step];
  useEffect(() => {
    let live = true;
    loadPicture(sampleUrl).then((canvas) => live && setPicture(canvas), () => {});
    return () => {
      live = false;
    };
  }, []);
  const plan = useMemo(
    () => picture && mosaicPlan(makeMosaic(samplePicture(picture, size), BLOCKS), atlas),
    [picture, size, atlas],
  );
  return <Preview plan={plan} across={size} />;
}

function Preview({ plan, across, grounded }: { plan: Plan | null; across: number; grounded?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useDarkMode();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !plan) return;
    canvas.width = canvas.height = HOLE * 2;
    const size = (HOLE * 2) / across;
    const palette = readPalette(canvas);
    ctx.fillStyle = palette.board;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const left = Math.round(((across - plan.width) / 2) * size);
    const top = grounded ? canvas.height - plan.height * size : ((across - plan.height) / 2) * size;
    ctx.translate(left, Math.round(top));
    paint(ctx, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, size, { ...palette, line: "transparent" });
  }, [plan, across, grounded, dark]);
  return <canvas ref={ref} className="hole" aria-hidden="true" />;
}
