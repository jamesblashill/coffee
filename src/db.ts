// All data lives in this browser's IndexedDB. Nothing here leaves the device.

export const ROASTS = ['light', 'medium-light', 'medium', 'medium-dark', 'dark'] as const;
export type Roast = (typeof ROASTS)[number];

export interface Coffee {
  id: string;
  name: string;
  roaster: string;
  roast?: Roast;
  description: string;
  /** Bag finished: hidden from the shot picker, history kept. */
  archived?: boolean;
  createdAt: number;
}

export interface Shot {
  id: string;
  at: number;
  coffeeId: string;
  /** Grams of ground coffee in the basket. */
  dose?: number;
  /** Grinder setting, whatever scale the grinder uses. */
  grind?: number;
  /** Grams of espresso out. */
  yield?: number;
  /** Seconds. */
  time?: number;
  /** 1–5 stars. */
  rating?: number;
  notes?: string;
}

type StoreName = 'coffees' | 'shots';

const DB_NAME = 'coffee';
const DB_VERSION = 1;

let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('coffees')) db.createObjectStore('coffees', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('shots')) {
        const s = db.createObjectStore('shots', { keyPath: 'id' });
        s.createIndex('at', 'at');
        s.createIndex('coffeeId', 'coffeeId');
      }
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbp;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store(name: StoreName | 'kv', mode: IDBTransactionMode = 'readonly') {
  return (await open()).transaction(name, mode).objectStore(name);
}

export async function getAll<T>(name: StoreName): Promise<T[]> {
  return wrap((await store(name)).getAll()) as Promise<T[]>;
}

export async function put(name: StoreName, value: Coffee | Shot): Promise<void> {
  await wrap((await store(name, 'readwrite')).put(value));
}

export async function del(name: StoreName, id: string): Promise<void> {
  await wrap((await store(name, 'readwrite')).delete(id));
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  return wrap((await store('kv')).get(key)) as Promise<T | undefined>;
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  await wrap((await store('kv', 'readwrite')).put(value, key));
}

/** Replace everything (used by import). */
export async function replaceAll(coffees: Coffee[], shots: Shot[]): Promise<void> {
  const db = await open();
  const tx = db.transaction(['coffees', 'shots'], 'readwrite');
  const cs = tx.objectStore('coffees');
  const ss = tx.objectStore('shots');
  cs.clear();
  ss.clear();
  for (const c of coffees) cs.put(c);
  for (const s of shots) ss.put(s);
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function uid(): string {
  return crypto.randomUUID();
}
