import { ATTR } from "./constants";
import { ensureLayer, paintLayer, type LayerOptions } from "./layer";
import { measure, type MeasureOptions } from "./measure";
import { recallShapes } from "./memory";
import { applyTheme, type Theme } from "./theme";

/** What the boot script needs to paint the same skeleton the engine will. Must be JSON-serialisable. */
export interface BootConfig extends LayerOptions {
  theme?: Theme;
  text?: MeasureOptions["text"];
}

/**
 * Paint every server-rendered skeleton under `root`, before any framework
 * code runs. A skeleton is a `[data-sk-layer]` element whose sibling
 * `[data-sk-content]` was rendered as a ghost (`data-sk-ghost`).
 *
 * It paints what `Reveal.load()` would: the shape remembered under the
 * container's `data-sk-key` when it fits, otherwise the ghost's own shape.
 * The engine later adopts the same shadow root and bars, so nothing blanks.
 *
 * Returns the number of skeletons painted.
 */
export function boot(config: BootConfig = {}, root: ParentNode | null = null): number {
  if (typeof document === "undefined") return 0;
  let painted = 0;
  for (const layer of (root ?? document).querySelectorAll<HTMLElement>(`[${ATTR.layer}]`)) {
    const container = layer.parentElement;
    const content = container?.querySelector<HTMLElement>(
      `:scope > [${ATTR.content}][${ATTR.ghost}]`,
    );
    if (!container || !content) continue;
    try {
      if (config.theme) applyTheme(container, config.theme);
      if (!ensureLayer(layer, config)) continue;

      const key = container.getAttribute(ATTR.key);
      const remembered = key ? recallShapes(key) : null;
      if (remembered && Math.abs(remembered.width - layer.getBoundingClientRect().width) <= 1) {
        // Same reservation the engine makes; the marker tells it this value is not the author's.
        container.style.minHeight = `${remembered.height}px`;
        layer.setAttribute(ATTR.booted, "");
        paintLayer(layer, remembered.shapes, config);
      } else {
        const options: MeasureOptions = { origin: layer };
        if (config.text) options.text = config.text;
        paintLayer(layer, measure(content, options), config);
      }
      painted++;
    } catch {
      /* one broken skeleton must not stop the rest, or the page's own scripts */
    }
  }
  return painted;
}
