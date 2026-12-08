import { ensureLayer, paintLayer, type LayerOptions } from "./layer";
import { measure, type MeasureOptions } from "./measure";
import type { Shape } from "./shapes";

export interface SkeletonizeOptions extends LayerOptions {
  text?: MeasureOptions["text"];
}

/**
 * Measure `content` and paint its skeleton into `layer`, in the right order:
 * the layer is positioned first, then used as the measuring origin, so bars
 * land exactly over the content. Both must share a positioned container.
 */
export function skeletonize(
  content: Element,
  layer: Element,
  options: SkeletonizeOptions = {},
): Shape[] {
  if (!ensureLayer(layer, options)) return [];
  const measureOptions: MeasureOptions = { origin: layer };
  if (options.text) measureOptions.text = options.text;
  const shapes = measure(content, measureOptions);
  paintLayer(layer, shapes, options);
  return shapes;
}
