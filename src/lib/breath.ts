/** One breath: in, a short hold, then a longer way out. There's no rest when empty. */
export const BREATH_MS = 4500;
const IN = 0.42;
const HOLD = 0.06;

const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** How full the lungs are (0 to 1) at a given time. */
export function breath(ms: number): number {
  const phase = (ms % BREATH_MS) / BREATH_MS;
  if (phase < IN) return ease(phase / IN);
  if (phase < IN + HOLD) return 1;
  return 1 - ease((phase - IN - HOLD) / (1 - IN - HOLD));
}
