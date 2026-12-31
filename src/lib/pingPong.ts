/** The position after `tick` steps of going back and forth over 0..steps-1, at a steady pace. */
export function pingPong(tick: number, steps: number): number {
  const span = steps - 1;
  if (span <= 0) return 0;
  return span - Math.abs((tick % (2 * span)) - span);
}
