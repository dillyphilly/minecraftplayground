export const blocks = (n: number): string => `${n.toLocaleString("en")} ${n === 1 ? "block" : "blocks"}`;

/** How a pile of blocks fills inventory slots, e.g. "2 stacks + 5". */
export function stacks(n: number): string {
  const full = Math.floor(n / 64);
  const rest = n % 64;
  if (full === 0) return "";
  const label = `${full.toLocaleString("en")} ${full === 1 ? "stack" : "stacks"}`;
  return rest ? `${label} + ${rest}` : label;
}
