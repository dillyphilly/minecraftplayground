/** One cycle: out from the smallest size and back again. */
export const SPRING_MS = 4500;

/**
 * How far the previews are stretched (0 to 1) at a given time. They leave the smallest
 * size fast, slow to a stop at the largest, then speed up on the way back and rebound.
 */
export function spring(ms: number): number {
  return Math.sin((Math.PI * (ms % SPRING_MS)) / SPRING_MS);
}
