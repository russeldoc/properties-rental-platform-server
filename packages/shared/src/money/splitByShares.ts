export interface ShareInput {
  ownerId: string;
  sharePercent: number; // 0-100, up to 2 decimals
}

export interface ShareOutput {
  ownerId: string;
  amount: number; // whole taka
}

/**
 * Splits a whole-taka total among owners by percentage.
 * Floors each portion, then distributes leftover taka one at a time
 * to owners with the largest share (ties broken by ownerId order).
 *
 * @throws if shares don't sum to 100 (within 0.01 tolerance)
 */
export function splitByShares(total: number, shares: ShareInput[]): ShareOutput[] {
  if (!Number.isInteger(total) || total < 0) {
    throw new Error(`splitByShares: total must be a non-negative integer, got ${total}`);
  }
  if (shares.length === 0) return [];

  const sum = shares.reduce((s, sh) => s + sh.sharePercent, 0);
  if (Math.abs(sum - 100) > 0.01) {
    throw new Error(`splitByShares: shares must sum to 100, got ${sum}`);
  }

  // Floor each portion and track remainders
  const portions = shares.map((sh) => {
    const exact = (total * sh.sharePercent) / 100;
    const floored = Math.floor(exact);
    return {
      ownerId: sh.ownerId,
      amount: floored,
      sharePercent: sh.sharePercent,
    };
  });

  let leftover = total - portions.reduce((s, p) => s + p.amount, 0);

  // Sort by share desc, then ownerId asc for tie-breaking
  const sorted = [...portions].sort((a, b) => {
    if (b.sharePercent !== a.sharePercent) return b.sharePercent - a.sharePercent;
    return a.ownerId.localeCompare(b.ownerId);
  });

  // Distribute leftover one at a time, cycling through largest-share owners
  let idx = 0;
  while (leftover > 0) {
    sorted[idx % sorted.length].amount += 1;
    leftover -= 1;
    idx += 1;
  }

  return sorted.map(({ ownerId, amount }) => ({ ownerId, amount }));
}