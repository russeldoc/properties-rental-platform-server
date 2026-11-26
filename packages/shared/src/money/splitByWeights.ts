export interface WeightInput {
  key: string;
  weight: number; // non-negative number
}

export interface WeightOutput {
  key: string;
  amount: number;
}

/**
 * Splits a whole-taka total using the largest-remainder method.
 * Used for building-wide cost splits where weights are "units owned".
 */
export function splitByWeights(total: number, weights: WeightInput[]): WeightOutput[] {
  if (!Number.isInteger(total) || total < 0) {
    throw new Error(`splitByWeights: total must be a non-negative integer, got ${total}`);
  }
  if (weights.length === 0) return [];

  const totalWeight = weights.reduce((s, w) => s + w.weight, 0);
  if (totalWeight <= 0) {
    throw new Error(`splitByWeights: total weight must be positive, got ${totalWeight}`);
  }

  // Floor each portion and track remainders
  const portions = weights.map((w) => {
    const exact = (total * w.weight) / totalWeight;
    const floored = Math.floor(exact);
    return {
      key: w.key,
      amount: floored,
      remainder: exact - floored,
    };
  });

  let leftover = total - portions.reduce((s, p) => s + p.amount, 0);

  // Sort by remainder desc, then key asc for tie-breaking
  const sorted = [...portions].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    return a.key.localeCompare(b.key);
  });

  // Give 1 taka to each of the top `leftover` remainders
  for (let i = 0; i < leftover; i++) {
    sorted[i].amount += 1;
  }

  return sorted.map(({ key, amount }) => ({ key, amount }));
}