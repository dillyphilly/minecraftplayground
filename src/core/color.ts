const linear = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});

const curve = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);

/** sRGB to CIELAB (D65), where distance is close to how different two colours look. */
export function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  const R = linear[r];
  const G = linear[g];
  const B = linear[b];
  const x = curve((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047);
  const y = curve(R * 0.2126 + G * 0.7152 + B * 0.0722);
  const z = curve((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

export function nearestIndex(
  pool: readonly { lab: readonly number[] }[],
  L: number,
  a: number,
  b: number,
): number {
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < pool.length; i++) {
    const lab = pool[i].lab;
    const dL = L - lab[0];
    const da = a - lab[1];
    const db = b - lab[2];
    const distance = dL * dL + da * da + db * db;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = i;
    }
  }
  return best;
}
