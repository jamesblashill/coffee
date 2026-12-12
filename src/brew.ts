// Pure helpers: formatting, ratios, prefill and per-coffee stats. No DOM, so they're easy to test.
import type { Coffee, Roast, Shot } from './db';

export const ROAST_LABEL: Record<Roast, string> = {
  light: 'Light',
  'medium-light': 'Med-light',
  medium: 'Medium',
  'medium-dark': 'Med-dark',
  dark: 'Dark',
};

/** Rounds away float noise from +/- stepping (e.g. 18.1 + 0.1). */
export function round(n: number, places = 2): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

/** "18", "18.5", "18.25": no trailing zeros. */
export function num(n: number | undefined, places = 2): string {
  if (n === undefined || !Number.isFinite(n)) return '–';
  return String(round(n, places));
}

/** Weights always show one decimal at least: "18.0", "36.45". */
export function grams(n: number | undefined): string {
  if (n === undefined || !Number.isFinite(n)) return '–';
  const r = round(n, 2);
  return r.toFixed(Number.isInteger(r * 10) ? 1 : 2);
}

/** Parses typed input ("36,5", "18.", "") to a number, or undefined when blank or invalid. */
export function parseNum(s: string): number | undefined {
  const n = parseFloat(s.trim().replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Brew ratio as "1:2.0", or "" when either side is missing. */
export function ratio(dose?: number, out?: number): string {
  if (!dose || !out) return '';
  return `1:${(out / dose).toFixed(1)}`;
}

/** The fields carried over to a new shot. */
export type Recipe = Pick<Shot, 'dose' | 'grind' | 'yield' | 'time'>;

/**
 * What to prefill for a new shot of `coffeeId`: the last shot of that coffee if there is one,
 * otherwise dose and yield from the last shot of anything (grind is coffee-specific, so leave it).
 * `shots` must be newest first.
 */
export function prefill(shots: Shot[], coffeeId: string | undefined): { recipe: Recipe; from?: Shot } {
  const same = coffeeId ? shots.find((s) => s.coffeeId === coffeeId) : undefined;
  if (same) return { recipe: { dose: same.dose, grind: same.grind, yield: same.yield, time: same.time }, from: same };
  const any = shots[0];
  if (any) return { recipe: { dose: any.dose, yield: any.yield } };
  return { recipe: {} };
}

/** The coffee to preselect for a new shot: whatever was pulled last, if it's still in use. */
export function defaultCoffee(shots: Shot[], coffees: Coffee[]): string | undefined {
  const active = coffees.filter((c) => !c.archived);
  for (const s of shots) {
    if (active.some((c) => c.id === s.coffeeId)) return s.coffeeId;
  }
  return active.length === 1 ? active[0].id : undefined;
}

export interface CoffeeStats {
  count: number;
  avgRating?: number;
  best?: Shot;
  last?: Shot;
}

/** `shots` must be newest first. Best = highest rated, newest wins ties. */
export function coffeeStats(shots: Shot[], coffeeId: string): CoffeeStats {
  const mine = shots.filter((s) => s.coffeeId === coffeeId);
  const rated = mine.filter((s) => s.rating);
  const avgRating = rated.length ? rated.reduce((a, s) => a + s.rating!, 0) / rated.length : undefined;
  let best: Shot | undefined;
  for (const s of rated) if (!best || s.rating! > best.rating!) best = s;
  return { count: mine.length, avgRating, best, last: mine[0] };
}

export function fmtDate(ts: number, now = Date.now()): string {
  const d = new Date(ts);
  const today = new Date(now);
  const yest = new Date(now - 86_400_000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Today';
  if (same(d, yest)) return 'Yesterday';
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  });
}

export function fmtTime(ts: number): string {
  return new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function toLocalInput(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
