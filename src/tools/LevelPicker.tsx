import { useEffect, useMemo, useRef, type MouseEvent } from "react";
import { domeSection, type Dome } from "../core/dome";
import { clamp, useDarkMode, useSize } from "../lib/hooks";
import { paint, readPalette, shapePlan } from "../plan/plan";

interface LevelPickerProps {
  dome: Dome;
  level: number;
  onChange: (level: number) => void;
}

/** The dome cut in half. Tap or click a level, or use the slider, to choose a level. */
export function LevelPicker({ dome, level, onChange }: LevelPickerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { width } = useSize(frame);
  const dark = useDarkMode();
  const plan = useMemo(() => shapePlan(domeSection(dome, level)), [dome, level]);
  const ratio = window.devicePixelRatio || 1;
  const size = Math.max(1, Math.floor(Math.min(width / dome.diameter, 24) * ratio));

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx || !width) return;
    el.width = plan.width * size;
    el.height = plan.height * size;
    const row = dome.levels - level;
    paint(ctx, plan, { col: 0, row: 0, cols: plan.width, rows: plan.height }, size, readPalette(el), (_, r) =>
      r === row ? 1 : 0.4,
    );
  }, [plan, size, width, dome, level, dark]);

  function pick(e: MouseEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const row = Math.floor(((e.clientY - box.top) / box.height) * dome.levels);
    onChange(clamp(dome.levels - row, 1, dome.levels));
  }

  return (
    <div className="level-picker">
      <label htmlFor="level">
        Level <strong>{level}</strong> of {dome.levels}
      </label>
      <div ref={frame} className="section">
        <canvas
          ref={canvas}
          aria-hidden="true"
          style={{ width: (plan.width * size) / ratio, height: (plan.height * size) / ratio }}
          // Mouse can drag; touch taps, so swiping over the dome still scrolls the page.
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            pick(e);
          }}
          onPointerMove={(e) => e.pointerType === "mouse" && e.buttons > 0 && pick(e)}
          onClick={pick}
        />
      </div>
      <div className="level-row">
        <button type="button" className="round-button" aria-label="One level down" disabled={level <= 1} onClick={() => onChange(level - 1)}>
          −
        </button>
        <input
          id="level"
          type="range"
          min={1}
          max={dome.levels}
          value={level}
          onChange={(e) => onChange(e.target.valueAsNumber)}
        />
        <button type="button" className="round-button" aria-label="One level up" disabled={level >= dome.levels} onClick={() => onChange(level + 1)}>
          +
        </button>
      </div>
    </div>
  );
}
