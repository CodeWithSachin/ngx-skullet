import { MEMORY_PREFIX, MEMORY_VERSION } from "./constants";
import type { Shape, ShapeKind } from "./shapes";

/** The last real shape of a skeleton: layout only, never content. */
export interface Remembered {
  /** Layer size the shapes were measured at. */
  width: number;
  height: number;
  shapes: Shape[];
}

const KINDS: readonly ShapeKind[] = ["text", "media", "control", "block"];
type Row = [kind: number, x: number, y: number, w: number, h: number, radius?: string];
interface Stored {
  v: number;
  w: number;
  h: number;
  s: Row[];
}

const round = (n: number) => Math.round(n * 2) / 2;

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    // Access itself throws when storage is blocked.
    return null;
  }
}

/** Save the shape of real content under `key`. Fails silently when storage is full or blocked. */
export function rememberShapes(key: string, value: Remembered): void {
  const stored: Stored = {
    v: MEMORY_VERSION,
    w: round(value.width),
    h: round(value.height),
    s: value.shapes.map((shape) => {
      const row: Row = [
        KINDS.indexOf(shape.kind),
        round(shape.x),
        round(shape.y),
        round(shape.width),
        round(shape.height),
      ];
      if (shape.radius !== undefined) row.push(shape.radius);
      return row;
    }),
  };
  try {
    storage()?.setItem(MEMORY_PREFIX + key, JSON.stringify(stored));
  } catch {
    /* quota or privacy mode: remembering is best-effort */
  }
}

/**
 * Read back the shape saved under `key`. Returns null when there is none, when
 * it is from another format version, or when it is not valid.
 */
export function recallShapes(key: string): Remembered | null {
  try {
    const raw = storage()?.getItem(MEMORY_PREFIX + key);
    if (!raw) return null;
    const stored = JSON.parse(raw) as Partial<Stored>;
    if (stored.v !== MEMORY_VERSION || !Array.isArray(stored.s)) return null;
    if (typeof stored.w !== "number" || typeof stored.h !== "number") return null;
    const shapes: Shape[] = [];
    for (const row of stored.s) {
      if (!Array.isArray(row)) return null;
      const [k, x, y, width, height, radius] = row;
      const kind = KINDS[k];
      if (!kind || ![x, y, width, height].every((n) => typeof n === "number" && isFinite(n))) {
        return null;
      }
      const shape: Shape = { kind, x, y, width, height };
      if (typeof radius === "string") shape.radius = radius;
      shapes.push(shape);
    }
    return { width: stored.w, height: stored.h, shapes };
  } catch {
    return null;
  }
}

/** Forget one remembered shape, or all of them. Call with no key on sign-out. */
export function forgetShapes(key?: string): void {
  const store = storage();
  if (!store) return;
  try {
    if (key !== undefined) {
      store.removeItem(MEMORY_PREFIX + key);
      return;
    }
    const doomed: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const name = store.key(i);
      if (name?.startsWith(MEMORY_PREFIX)) doomed.push(name);
    }
    for (const name of doomed) store.removeItem(name);
  } catch {
    /* nothing to forget */
  }
}
