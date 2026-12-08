import { BAR_CLASS } from "./constants";
import { planDelays, type RevealSpec } from "./reveals";
import type { Shape } from "./shapes";

export interface Crossfade {
  /** Resolves when every fade has ended or been cancelled. Never rejects. */
  finished: Promise<void>;
  cancel(): void;
}

/**
 * Fade the bars out and the content in. Content elements are animated in
 * place with opacity only, so nothing is moved or re-laid-out, and every
 * animation is removed afterwards, leaving no inline styles behind.
 */
export function crossfade(
  content: HTMLElement,
  layer: Element,
  shapes: readonly Shape[],
  sources: readonly (Element | undefined)[],
  spec: Required<RevealSpec>,
): Crossfade {
  const delays = planDelays(shapes, sources, spec);
  const animations: Animation[] = [];
  const timing = { duration: spec.duration, easing: spec.easing };

  const bars = layer.shadowRoot?.querySelectorAll<HTMLElement>(`.${BAR_CLASS}`) ?? [];
  bars.forEach((bar, i) => {
    animations.push(
      bar.animate([{ opacity: 1 }, { opacity: 0 }], {
        ...timing,
        delay: delays[i] ?? 0,
        fill: "forwards",
      }),
    );
  });

  // Each source element fades in once, at the earliest delay of its shapes.
  const starts = new Map<Element, number>();
  sources.forEach((source, i) => {
    if (!source || source === content || !content.contains(source)) return;
    const delay = delays[i] ?? 0;
    const current = starts.get(source);
    if (current === undefined || delay < current) starts.set(source, delay);
  });
  if (starts.size === 0) starts.set(content, 0);
  for (const [element, delay] of starts) {
    animations.push(
      element.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, delay, fill: "backwards" }),
    );
  }

  const settle = () => {
    for (const animation of animations) animation.cancel();
  };
  const finished = Promise.all(animations.map((a) => a.finished.catch(() => {}))).then(settle);
  return { finished, cancel: settle };
}
