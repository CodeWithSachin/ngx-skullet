import { FADE_MS, MAX_SPREAD_MS, STAGGER_MS } from "./constants";
import type { Shape } from "./shapes";

/** Built-in reveal modes. "smart" picks one of the others from the skeleton's shape. */
export type RevealMode = "smart" | "together" | "sequence" | "sweep";

export interface RevealSpec {
  /** together: one crossfade. sequence: piece by piece in document order. sweep: top to bottom by position. */
  order: "together" | "sequence" | "sweep";
  /** Length of each fade, ms. */
  duration?: number;
  /** Delay between steps, ms. The whole reveal is still capped, so long lists do not drag. */
  stagger?: number;
  easing?: string;
}

export type RevealOption = RevealMode | RevealSpec;

/** Above this many shapes "smart" sweeps by position instead of stepping piece by piece. */
const SMART_SWEEP_FROM = 12;

/** Turn a mode name or partial spec into a full spec. */
export function resolveReveal(
  option: RevealOption | undefined,
  shapeCount: number,
): Required<RevealSpec> {
  const spec: RevealSpec =
    typeof option === "object" ? option : { order: pickOrder(option ?? "smart", shapeCount) };
  return {
    order: spec.order,
    duration: spec.duration ?? FADE_MS,
    stagger: spec.stagger ?? STAGGER_MS,
    easing: spec.easing ?? "ease-out",
  };
}

function pickOrder(mode: RevealMode, shapeCount: number): RevealSpec["order"] {
  if (mode !== "smart") return mode;
  if (shapeCount <= 1) return "together";
  return shapeCount >= SMART_SWEEP_FROM ? "sweep" : "sequence";
}

/**
 * The start delay (ms) of each shape's fade. `sources[i]` is the element shape
 * `i` came from; shapes from one element (the lines of a paragraph) start together.
 */
export function planDelays(
  shapes: readonly Shape[],
  sources: readonly (Element | undefined)[],
  spec: Required<RevealSpec>,
): number[] {
  if (spec.order === "together" || shapes.length < 2) return shapes.map(() => 0);

  if (spec.order === "sweep") {
    let top = Infinity;
    let bottom = -Infinity;
    for (const shape of shapes) {
      top = Math.min(top, shape.y);
      bottom = Math.max(bottom, shape.y);
    }
    const span = bottom - top;
    if (span <= 0) return shapes.map(() => 0);
    return shapes.map((shape) => Math.round(((shape.y - top) / span) * MAX_SPREAD_MS));
  }

  // sequence: one step per distinct source element, in document order.
  const stepOf = new Map<Element | number, number>();
  const steps = shapes.map((_, i) => {
    const id = sources[i] ?? i;
    let step = stepOf.get(id);
    if (step === undefined) {
      step = stepOf.size;
      stepOf.set(id, step);
    }
    return step;
  });
  const last = stepOf.size - 1;
  const gap = last > 0 ? Math.min(spec.stagger, MAX_SPREAD_MS / last) : 0;
  return steps.map((step) => Math.round(step * gap));
}
