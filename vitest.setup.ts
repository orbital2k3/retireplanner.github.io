import { vi } from 'vitest';
import { PINNED_NOW } from './src/engine/__regression__/snapshotUtil';

// Every test starts on a pinned "today" (Jan 1, so year 1 is a whole year). The engine prorates year-1
// growth and contributions by the real date, which would otherwise move every year-1 number daily.
// Tests of the proration itself pass `asOf` to runProjection or set their own system time.
// Only Date is faked, so timers the optimizer relies on keep working.
vi.useFakeTimers({ toFake: ['Date'] });
vi.setSystemTime(new Date(PINNED_NOW));

// Node 26 ships an experimental global `localStorage` that throws/is undefined unless --localstorage-file is
// given, and it shadows jsdom's. The zustand persist middleware then fails on every set. Install an in-memory
// Storage when the global is unusable (jsdom-environment tests only; node-environment tests have no window).
if (typeof window !== 'undefined') {
  let usable = false;
  try { window.localStorage.setItem('__probe', '1'); window.localStorage.removeItem('__probe'); usable = true; } catch { /* unusable */ }
  if (!usable) {
    const data = new Map<string, string>();
    const mem: Storage = {
      get length() { return data.size; },
      clear: () => data.clear(),
      getItem: (k) => data.get(k) ?? null,
      key: (i) => Array.from(data.keys())[i] ?? null,
      removeItem: (k) => { data.delete(k); },
      setItem: (k, v) => { data.set(k, String(v)); },
    };
    Object.defineProperty(globalThis, 'localStorage', { value: mem, configurable: true });
    Object.defineProperty(window, 'localStorage', { value: mem, configurable: true });
  }
}
