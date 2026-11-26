/**
 * Rounds a number to the nearest whole taka.
 * Uses standard rounding (half-up).
 */
export function roundTaka(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new Error(`roundTaka: amount must be finite, got ${amount}`);
  }
  return Math.round(amount);
}