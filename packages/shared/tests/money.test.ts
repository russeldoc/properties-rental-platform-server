import { describe, it, expect } from 'vitest';
import {
  roundTaka,
  splitByShares,
  splitByWeights,
  formatTaka,
} from '../src/money/index.js';

describe('roundTaka', () => {
  it('rounds to nearest integer', () => {
    expect(roundTaka(10.4)).toBe(10);
    expect(roundTaka(10.5)).toBe(11);
    expect(roundTaka(10.6)).toBe(11);
    expect(roundTaka(0)).toBe(0);
    expect(roundTaka(-5.5)).toBe(-5);
  });

  it('rejects non-finite values', () => {
    expect(() => roundTaka(NaN)).toThrow();
    expect(() => roundTaka(Infinity)).toThrow();
  });
});

describe('splitByShares', () => {
  it('splits evenly when divisible', () => {
    const result = splitByShares(1000, [
      { ownerId: 'A', sharePercent: 50 },
      { ownerId: 'B', sharePercent: 50 },
    ]);
    expect(result).toEqual([
      { ownerId: 'A', amount: 500 },
      { ownerId: 'B', amount: 500 },
    ]);
  });

  it('gives leftover to largest share', () => {
    const result = splitByShares(1001, [
      { ownerId: 'A', sharePercent: 50 },
      { ownerId: 'B', sharePercent: 50 },
    ]);
    // Tie broken by ownerId: A < B, so A gets the extra
    const total = result.reduce((s, r) => s + r.amount, 0);
    expect(total).toBe(1001);
    expect(result.find((r) => r.ownerId === 'A')!.amount).toBe(501);
  });

  it('handles 3-way split with uneven remainder', () => {
    const result = splitByShares(1000, [
      { ownerId: 'A', sharePercent: 33.33 },
      { ownerId: 'B', sharePercent: 33.33 },
      { ownerId: 'C', sharePercent: 33.34 },
    ]);
    const total = result.reduce((s, r) => s + r.amount, 0);
    expect(total).toBe(1000);
    // C has largest share, should get the extra
    expect(result.find((r) => r.ownerId === 'C')!.amount).toBe(334);
  });

  it('handles 100% single owner', () => {
    const result = splitByShares(12500, [{ ownerId: 'A', sharePercent: 100 }]);
    expect(result).toEqual([{ ownerId: 'A', amount: 12500 }]);
  });

  it('rejects shares not summing to 100', () => {
    expect(() =>
      splitByShares(1000, [
        { ownerId: 'A', sharePercent: 50 },
        { ownerId: 'B', sharePercent: 40 },
      ])
    ).toThrow(/sum to 100/);
  });

  it('rejects non-integer total', () => {
    expect(() =>
      splitByShares(1000.5, [{ ownerId: 'A', sharePercent: 100 }])
    ).toThrow(/integer/);
  });

  it('handles zero total', () => {
    const result = splitByShares(0, [
      { ownerId: 'A', sharePercent: 50 },
      { ownerId: 'B', sharePercent: 50 },
    ]);
    expect(result).toEqual([
      { ownerId: 'A', amount: 0 },
      { ownerId: 'B', amount: 0 },
    ]);
  });
});

describe('splitByWeights', () => {
  it('splits by units owned', () => {
    const result = splitByWeights(1000, [
      { key: 'A', weight: 3 },
      { key: 'B', weight: 7 },
    ]);
    const total = result.reduce((s, r) => s + r.amount, 0);
    expect(total).toBe(1000);
    expect(result.find((r) => r.key === 'A')!.amount).toBe(300);
    expect(result.find((r) => r.key === 'B')!.amount).toBe(700);
  });

  it('uses largest-remainder method', () => {
    const result = splitByWeights(100, [
      { key: 'A', weight: 1 },
      { key: 'B', weight: 1 },
      { key: 'C', weight: 1 },
    ]);
    const total = result.reduce((s, r) => s + r.amount, 0);
    expect(total).toBe(100);
    // Each gets 33, leftover 1 goes to first by key
    const amounts = result.map((r) => r.amount).sort();
    expect(amounts).toEqual([33, 33, 34]);
  });

  it('rejects zero total weight', () => {
    expect(() => splitByWeights(1000, [{ key: 'A', weight: 0 }])).toThrow();
  });
});

describe('formatTaka', () => {
  it('formats in English with ৳ and Bangladeshi grouping', () => {
    const result = formatTaka(1234567, 'en');
    // en-BD uses lakh/crore grouping: 12,34,567
    expect(result).toContain('৳');
    expect(result).toContain('12,34,567');
  });

  it('formats in Bengali with Bengali digits', () => {
    const result = formatTaka(12500, 'bn');
    expect(result).toContain('৳');
    // Bengali digits: ১২,৫০০
    expect(result).toMatch(/[০-৯]/);
  });

  it('rejects non-integer', () => {
    expect(() => formatTaka(100.5)).toThrow();
  });
});