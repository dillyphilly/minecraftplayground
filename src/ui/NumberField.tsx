import { useId, useState } from "react";
import { clamp } from "../lib/hooks";

interface NumberFieldProps {
  label: string;
  value: number;
  max: number;
  /** Shown when someone asks for more than `max`. */
  maxMessage: string;
  onChange: (value: number) => void;
}

/** Type a size, step it by one, or drag the slider. */
export function NumberField({ label, value, max, maxMessage, onChange }: NumberFieldProps) {
  const id = useId();
  // While typing, the box may be empty or half-finished; the plan keeps its last valid size.
  const [draft, setDraft] = useState<string | null>(null);
  const [tooBig, setTooBig] = useState(false);

  function change(next: number) {
    setTooBig(next > max);
    onChange(clamp(next, 1, max));
  }

  return (
    <div className="number-field">
      <label htmlFor={id}>{label}</label>
      <div className="number-row">
        <button type="button" className="round-button" aria-label="One smaller" disabled={value <= 1} onClick={() => change(value - 1)}>
          −
        </button>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? value}
          aria-describedby={tooBig ? `${id}-max` : undefined}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 5);
            const n = Number.parseInt(digits, 10);
            if (n >= 1) change(n);
            setDraft(n > max ? String(max) : digits);
          }}
          onBlur={() => setDraft(null)}
        />
        <button type="button" className="round-button" aria-label="One bigger" onClick={() => change(value + 1)}>
          +
        </button>
      </div>
      <input
        type="range"
        aria-label={`${label} slider`}
        min={1}
        max={max}
        value={value}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
      <p id={`${id}-max`} className="hint" role="status">
        {tooBig ? maxMessage : ""}
      </p>
    </div>
  );
}
