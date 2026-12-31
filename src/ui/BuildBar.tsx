import type { ReactNode } from "react";
import { useArrowKeys, useWakeLock } from "../lib/hooks";

interface BuildBarProps {
  /** "Row" or "Column". */
  unit: string;
  step: number;
  total: number;
  onStep: (step: number) => void;
  children: ReactNode;
  /** Replaces the disabled Next button on the last step. */
  finish?: ReactNode;
}

/** The controls for following a plan: what to do now, and back/next. */
export function BuildBar({ unit, step, total, onStep, children, finish }: BuildBarProps) {
  useWakeLock(true);
  const back = () => step > 0 && onStep(step - 1);
  const next = () => step < total - 1 && onStep(step + 1);
  useArrowKeys(back, next);

  return (
    <div className="build-bar">
      <div className="build-text" aria-live="polite">
        {children}
      </div>
      <input
        type="range"
        aria-label={`${unit} to build`}
        aria-valuetext={`Step ${step + 1} of ${total}`}
        min={0}
        max={Math.max(0, total - 1)}
        value={step}
        onChange={(e) => onStep(e.target.valueAsNumber)}
      />
      <div className="build-buttons">
        <button type="button" className="button" onClick={back} disabled={step === 0}>
          Back
        </button>
        <p>
          {step + 1} of {total}
        </p>
        {step === total - 1 && finish ? (
          finish
        ) : (
          <button type="button" className="button primary" onClick={next} disabled={step === total - 1}>
            Next
          </button>
        )}
      </div>
    </div>
  );
}
