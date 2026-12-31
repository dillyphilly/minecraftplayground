/** One bounce: up from the smallest size and back down to it. */
export const SPRING_MS = 3200;
const RISE = 0.55;
/** How hard it overshoots the largest size: 1.1 is a little under 5%. */
const PEP = 1.1;

/**
 * How far the previews are stretched at a given time: 0 is smallest, 1 is full.
 * They launch off the smallest size, overshoot and settle back to full, then drop,
 * gaining speed until they rebound.
 */
export function spring(ms: number): number {
  const phase = (ms % SPRING_MS) / SPRING_MS;
  if (phase < RISE) {
    const t = phase / RISE - 1;
    return 1 + (PEP + 1) * t ** 3 + PEP * t ** 2;
  }
  return 1 - ((phase - RISE) / (1 - RISE)) ** 2.4;
}
