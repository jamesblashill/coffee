import { useEffect, useState } from 'preact/hooks';
import * as db from './db';
import type { Coffee, Shot } from './db';

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  theme: Theme;
  /** How much the grind +/- buttons move the setting. */
  grindStep: number;
}

export interface State {
  ready: boolean;
  /** Alphabetical by name. */
  coffees: Coffee[];
  /** Newest first. */
  shots: Shot[];
  settings: Settings;
}

const defaultSettings = (): Settings => ({ theme: 'system', grindStep: 1 });

let state: State = { ready: false, coffees: [], shots: [], settings: defaultSettings() };
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function getState() {
  return state;
}

export function useStore(): State {
  const [, force] = useState(0);
  const seen = state;
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    // State may have changed between render and this effect (e.g. a fast initial load).
    if (state !== seen) l();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}

const byName = (a: Coffee, b: Coffee) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
const byNewest = (a: Shot, b: Shot) => b.at - a.at;

export async function load() {
  const [coffees, shots, saved] = await Promise.all([
    db.getAll<Coffee>('coffees'),
    db.getAll<Shot>('shots'),
    db.kvGet<Settings>('settings'),
  ]);
  const settings = { ...defaultSettings(), ...saved };
  if (!saved) await db.kvSet('settings', settings);
  set({ ready: true, coffees: coffees.sort(byName), shots: shots.sort(byNewest), settings });
  // Ask the browser not to evict our data under storage pressure.
  navigator.storage?.persist?.().catch(() => {});
}

export async function saveCoffee(c: Coffee) {
  await db.put('coffees', c);
  set({ coffees: state.coffees.filter((x) => x.id !== c.id).concat(c).sort(byName) });
}

/** Deletes the coffee and every shot pulled with it. */
export async function deleteCoffee(id: string) {
  const doomed = state.shots.filter((s) => s.coffeeId === id);
  await Promise.all(doomed.map((s) => db.del('shots', s.id)));
  await db.del('coffees', id);
  set({ coffees: state.coffees.filter((c) => c.id !== id), shots: state.shots.filter((s) => s.coffeeId !== id) });
}

export async function saveShot(s: Shot) {
  await db.put('shots', s);
  set({ shots: state.shots.filter((x) => x.id !== s.id).concat(s).sort(byNewest) });
}

export async function deleteShot(id: string) {
  await db.del('shots', id);
  set({ shots: state.shots.filter((s) => s.id !== id) });
}

export async function updateSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch };
  await db.kvSet('settings', settings);
  set({ settings });
}

export async function importData(coffees: Coffee[], shots: Shot[]) {
  await db.replaceAll(coffees, shots);
  set({ coffees: coffees.sort(byName), shots: shots.sort(byNewest) });
}
