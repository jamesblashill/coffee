import { describe, expect, it } from 'vitest';
import { coffeeStats, defaultCoffee, num, prefill, ratio, round } from '../src/brew';
import type { Coffee, Shot } from '../src/db';

const coffee = (id: string, archived = false): Coffee => ({ id, name: id, roaster: '', description: '', archived, createdAt: 0 });
const shot = (id: string, coffeeId: string, at: number, extra: Partial<Shot> = {}): Shot => ({ id, coffeeId, at, ...extra });

describe('formatting', () => {
  it('rounds stepping noise', () => {
    expect(round(18.1 + 0.1)).toBe(18.2);
    expect(num(18.0)).toBe('18');
    expect(num(undefined)).toBe('–');
  });
  it('computes ratio', () => {
    expect(ratio(18, 36)).toBe('1:2.0');
    expect(ratio(18, 40.5)).toBe('1:2.3');
    expect(ratio(undefined, 36)).toBe('');
  });
});

describe('prefill', () => {
  const shots = [
    shot('s3', 'b', 3, { dose: 20, grind: 8, yield: 45, time: 30 }),
    shot('s2', 'a', 2, { dose: 18, grind: 12, yield: 36, time: 28, rating: 4 }),
    shot('s1', 'a', 1, { dose: 18, grind: 11, yield: 38, time: 25 }),
  ];
  it('uses the last shot of the same coffee', () => {
    const p = prefill(shots, 'a');
    expect(p.from?.id).toBe('s2');
    expect(p.recipe).toEqual({ dose: 18, grind: 12, yield: 36, time: 28 });
  });
  it('falls back to dose and yield of the last shot for a new coffee', () => {
    expect(prefill(shots, 'c')).toEqual({ recipe: { dose: 20, yield: 45 } });
  });
  it('is empty with no history', () => {
    expect(prefill([], 'a')).toEqual({ recipe: {} });
  });
});

describe('defaultCoffee', () => {
  it('picks the coffee of the latest shot that is still active', () => {
    const coffees = [coffee('a'), coffee('b', true)];
    expect(defaultCoffee([shot('x', 'b', 2), shot('y', 'a', 1)], coffees)).toBe('a');
  });
  it('picks the only active coffee when there are no shots', () => {
    expect(defaultCoffee([], [coffee('a'), coffee('b', true)])).toBe('a');
    expect(defaultCoffee([], [coffee('a'), coffee('b')])).toBeUndefined();
  });
});

describe('coffeeStats', () => {
  it('averages ratings and finds the best shot', () => {
    const shots = [
      shot('s4', 'a', 4, { rating: 4 }),
      shot('s3', 'a', 3, { rating: 5 }),
      shot('s2', 'b', 2, { rating: 1 }),
      shot('s1', 'a', 1, { rating: 3 }),
      shot('s0', 'a', 0),
    ];
    const st = coffeeStats(shots, 'a');
    expect(st.count).toBe(4);
    expect(st.avgRating).toBe(4);
    expect(st.best?.id).toBe('s3');
    expect(st.last?.id).toBe('s4');
  });
});

describe('weights', () => {
  it('shows one decimal at least', async () => {
    const { grams, parseNum } = await import('../src/brew');
    expect(grams(18)).toBe('18.0');
    expect(grams(36.5)).toBe('36.5');
    expect(grams(36.45)).toBe('36.45');
    expect(grams(undefined)).toBe('–');
    expect(parseNum('36,5')).toBe(36.5);
    expect(parseNum('18.')).toBe(18);
    expect(parseNum('')).toBeUndefined();
  });
});
