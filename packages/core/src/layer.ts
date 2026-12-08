import { ATTR, BAR_CLASS, BAR_PART } from "./constants";
import type { Shape } from "./shapes";
import { syncShimmer } from "./shimmer";
import { adoptStyles } from "./styles";

export interface LayerOptions {
  /** CSP nonce, used only where constructable stylesheets are unavailable. */
  nonce?: string;
  /**
   * Colour mode of this layer. Default is light. "auto" follows the operating
   * system's `prefers-color-scheme`. Omit to leave the layer's mode unchanged.
   */
  mode?: "light" | "dark" | "auto";
  /** Bar animation. Default is shimmer. Omit to leave the layer's animation unchanged. */
  animation?: "shimmer" | "pulse" | "none";
}

const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/**
 * Give `host` its shadow root and stylesheet without painting anything. After
 * this the host is positioned over its container, so it can be used as the
 * `origin` for `measure`.
 */
export function ensureLayer(host: Element, options: LayerOptions = {}): ShadowRoot | null {
  if (typeof document === "undefined") return null;
  const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  adoptStyles(root, options.nonce);
  if (options.mode) host.setAttribute(ATTR.mode, options.mode);
  if (options.animation) host.setAttribute(ATTR.animation, options.animation);
  return root;
}

/**
 * Paint shapes into the shadow root of `host`.
 *
 * The host is rendered empty by the framework and the engine never adds light
 * DOM children to it, so framework hydration has nothing to reconcile. If a
 * shadow root already exists (painted by the boot script before hydration) it
 * is adopted and its bars are reused, so nothing blanks between the two paints.
 */
export function paintLayer(
  host: Element,
  shapes: readonly Shape[],
  options: LayerOptions = {},
): ShadowRoot | null {
  const root = ensureLayer(host, options);
  if (!root) return null;

  const doc = host.ownerDocument;
  const bars = root.querySelectorAll<HTMLElement>(`.${BAR_CLASS}`);
  let i = 0;
  for (; i < shapes.length; i++) {
    const shape = shapes[i]!;
    let bar = bars[i];
    if (!bar) {
      bar = doc.createElement("div");
      bar.className = BAR_CLASS;
      bar.setAttribute("part", BAR_PART);
      root.append(bar);
    }
    bar.dataset["kind"] = shape.kind;
    const s = bar.style;
    s.setProperty("--x", px(shape.x));
    s.left = px(shape.x);
    s.top = px(shape.y);
    s.width = px(shape.width);
    s.height = px(shape.height);
    if (shape.radius === undefined) s.removeProperty("border-radius");
    else s.borderRadius = shape.radius;
  }
  for (; i < bars.length; i++) bars[i]!.remove();
  syncShimmer(root);
  return root;
}

/** Remove every bar. The shadow root and its stylesheet stay, ready for the next paint. */
export function clearLayer(host: Element): void {
  const root = host.shadowRoot;
  if (!root) return;
  for (const bar of root.querySelectorAll(`.${BAR_CLASS}`)) bar.remove();
}

/** Number of bars currently painted. */
export function barCount(host: Element): number {
  return host.shadowRoot?.querySelectorAll(`.${BAR_CLASS}`).length ?? 0;
}
