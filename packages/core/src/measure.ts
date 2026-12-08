import { LINE_JOIN_GAP, MIN_SHAPE_SIZE } from "./constants";
import { classify, resolveRadius, type Shape } from "./shapes";

export type TextTop = "ascender" | "cap-height" | "x-height";
export type TextBottom = "baseline" | "descender";

export interface MeasureOptions {
  /**
   * Element whose top-left corner is (0, 0) for the returned shapes. Pass the
   * layer element so bars land exactly over the content. Defaults to `root`.
   */
  origin?: Element;
  /** Where a text bar starts and ends vertically. Default: cap-height to baseline. */
  text?: { top?: TextTop; bottom?: TextBottom };
  /**
   * Filled, in step with the returned shapes, with the element each shape came
   * from: the image or control itself, or the block that holds a line of text.
   */
  sources?: Element[];
}

interface FontMetrics {
  /** Fractions of the font's content area (ascent + descent), measured down from its top. */
  capTop: number;
  xTop: number;
  baseline: number;
}

const FALLBACK_METRICS: FontMetrics = { capTop: 0.2, xTop: 0.38, baseline: 0.8 };
const metricsCache = new Map<string, FontMetrics>();
let scratch: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;

function scratchContext(doc: Document) {
  if (scratch !== undefined) return scratch;
  try {
    scratch =
      typeof OffscreenCanvas === "function"
        ? new OffscreenCanvas(1, 1).getContext("2d")
        : doc.createElement("canvas").getContext("2d");
  } catch {
    scratch = null;
  }
  return scratch;
}

function fontMetrics(doc: Document, style: CSSStyleDeclaration): FontMetrics {
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const hit = metricsCache.get(font);
  if (hit) return hit;
  let result = FALLBACK_METRICS;
  const ctx = scratchContext(doc);
  if (ctx) {
    ctx.font = font;
    const cap = ctx.measureText("H");
    const ascent = cap.fontBoundingBoxAscent;
    const descent = cap.fontBoundingBoxDescent;
    const area = ascent + descent;
    if (area > 0 && Number.isFinite(area)) {
      const xHeight = ctx.measureText("x").actualBoundingBoxAscent;
      result = {
        capTop: (ascent - cap.actualBoundingBoxAscent) / area,
        xTop: (ascent - xHeight) / area,
        baseline: ascent / area,
      };
    }
  }
  metricsCache.set(font, result);
  return result;
}

/** Forget cached font metrics. Call after web fonts finish loading. */
export function resetFontMetrics(): void {
  metricsCache.clear();
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Fragment extends Box {
  /** Whitespace only: never drawn, but lets the words on either side join. */
  space: boolean;
}

function sameLine(a: Box, b: Box): boolean {
  const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return overlap > 0.5 * Math.min(a.bottom - a.top, b.bottom - b.top);
}

/**
 * Join fragments that sit on one line and touch, so `Hello <b>big</b> <a>world</a>`
 * is one bar. A whitespace fragment bridges its neighbours without widening the bar.
 */
function joinLines(fragments: Fragment[]): Box[] {
  const out: Box[] = [];
  /** Horizontal reach of the last bar including any whitespace hanging off it. */
  let reachLeft = 0;
  let reachRight = 0;
  for (const frag of fragments) {
    const prev = out[out.length - 1];
    const touches =
      prev !== undefined &&
      sameLine(prev, frag) &&
      frag.left <= reachRight + LINE_JOIN_GAP &&
      frag.right >= reachLeft - LINE_JOIN_GAP;
    if (touches) {
      reachLeft = Math.min(reachLeft, frag.left);
      reachRight = Math.max(reachRight, frag.right);
      if (!frag.space) {
        prev.left = Math.min(prev.left, frag.left);
        prev.right = Math.max(prev.right, frag.right);
        prev.top = Math.min(prev.top, frag.top);
        prev.bottom = Math.max(prev.bottom, frag.bottom);
      }
    } else if (!frag.space) {
      out.push({ left: frag.left, top: frag.top, right: frag.right, bottom: frag.bottom });
      reachLeft = frag.left;
      reachRight = frag.right;
    }
  }
  return out;
}

/**
 * Walk `root` and return one shape per rendered line of text, and one per
 * image, form control or self-painting empty box. `root` must be laid out
 * (`visibility: hidden` is fine, `display: none` is not).
 *
 * Returns an empty list when there is no DOM, so it is safe to call on a server.
 */
export function measure(root: Element, options: MeasureOptions = {}): Shape[] {
  if (typeof document === "undefined" || !root.isConnected) return [];
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view) return [];

  if (options.sources) options.sources.length = 0;
  const origin = (options.origin ?? root).getBoundingClientRect();
  const top = options.text?.top ?? "cap-height";
  const bottom = options.text?.bottom ?? "baseline";
  const shapes: Shape[] = [];
  const range = doc.createRange();
  let pendingText: Fragment[] = [];
  /** Nearest non-inline element being walked: the owner of pending text. */
  let block: Element = root;

  const flushText = () => {
    for (const box of joinLines(pendingText)) {
      push("text", box, block);
    }
    pendingText = [];
  };

  const push = (kind: Shape["kind"], box: Box, source: Element, radius?: string) => {
    const width = box.right - box.left;
    const height = box.bottom - box.top;
    if (width < MIN_SHAPE_SIZE || height < MIN_SHAPE_SIZE) return;
    const shape: Shape = {
      kind,
      x: box.left - origin.left,
      y: box.top - origin.top,
      width,
      height,
    };
    if (radius !== undefined) shape.radius = radius;
    shapes.push(shape);
    options.sources?.push(source);
  };

  const visitText = (node: Text, style: CSSStyleDeclaration) => {
    if (style.visibility === "collapse") return;
    const space = !/\S/.test(node.data);
    range.selectNodeContents(node);
    const metrics = fontMetrics(doc, style);
    const from = top === "ascender" ? 0 : top === "x-height" ? metrics.xTop : metrics.capTop;
    const to = bottom === "descender" ? 1 : metrics.baseline;
    for (const rect of range.getClientRects()) {
      if (rect.width <= 0 || rect.height <= 0) continue;
      pendingText.push({
        space,
        left: rect.left,
        right: rect.right,
        top: rect.top + rect.height * from,
        bottom: rect.top + rect.height * to,
      });
    }
  };

  const visit = (el: Element) => {
    const style = view.getComputedStyle(el);
    const kind = classify(el, style);
    if (kind === "ignore") return;
    if (kind !== "container") {
      flushText();
      const rect = el.getBoundingClientRect();
      push(kind, rect, el, resolveRadius(style));
      return;
    }
    // Text fragments only join across inline boundaries, never across blocks.
    const inline = style.display.startsWith("inline") || style.display === "contents";
    const outer = block;
    if (!inline) {
      flushText();
      block = el;
    }
    for (let node = el.firstChild; node; node = node.nextSibling) {
      if (node.nodeType === 3) visitText(node as Text, style);
      else if (node.nodeType === 1) visit(node as Element);
    }
    if (!inline) {
      flushText();
      block = outer;
    }
  };

  visit(root);
  flushText();
  range.detach();
  return shapes;
}
