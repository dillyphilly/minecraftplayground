/** One cycle of the home page previews: smallest to largest and back. */
export const SPRING_MS = 3200;

/**
 * How far along the previews are: 0 is smallest, 1 is largest. Quickest off the
 * smallest, easing toward the largest, and straight back without pausing there.
 */
export function spring(ms: number): number {
  const phase = (ms % SPRING_MS) / SPRING_MS;
  const t = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
  return (t * (7 - 2 * t)) / 5;
}

/**
 * The dome takes turns. It grows once, then repeats: climb its levels and come back
 * down at full size, then shrink and grow again at ground level. `size` and `level`
 * both run from 0 to 1.
 */
export function domeTurn(ms: number): { size: number; level: number } {
  const sinceFull = ms - SPRING_MS / 2;
  const climbing = sinceFull >= 0 && Math.floor(sinceFull / SPRING_MS) % 2 === 0;
  return climbing ? { size: 1, level: 1 - spring(ms) } : { size: spring(ms), level: 0 };
}

/**
 * A preview's width in blocks: odd numbers from 1 to `max`. The end sizes get half a
 * step each way, so turning around takes no longer than passing through a size.
 */
export function blocksAt(air: number, max: number): number {
  return 1 + 2 * Math.round((air * (max - 1)) / 2);
}
