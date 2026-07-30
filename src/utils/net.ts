export function clampNet(value: string, total: number): string | number {
  if (value === "" || value === null) return "";
  const n = parseFloat(value);
  if (isNaN(n)) return "";
  return Math.max(0, Math.min(total, n));
}
