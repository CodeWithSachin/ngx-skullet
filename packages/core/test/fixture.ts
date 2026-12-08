/** Mount HTML in a fixed-width, offset stage so coordinates are never accidentally zero-based. */
export function mount(
  html: string,
  width = 320,
): { stage: HTMLElement; content: HTMLElement; layer: HTMLElement } {
  const stage = document.createElement("div");
  stage.style.cssText = `position:absolute;left:37px;top:53px;width:${width}px;font:16px/1.5 Arial,Helvetica,sans-serif;`;
  stage.innerHTML = `<div data-sk-content>${html}</div><div data-sk-layer></div>`;
  document.body.append(stage);
  return {
    stage,
    content: stage.querySelector<HTMLElement>("[data-sk-content]")!,
    layer: stage.querySelector<HTMLElement>("[data-sk-layer]")!,
  };
}

export function cleanup(): void {
  document.body.replaceChildren();
}

/** Line count from an independent source: block height over line height. */
export function lineCount(el: Element): number {
  const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
  return Math.round(el.getBoundingClientRect().height / lineHeight);
}

export const LOREM =
  "Skeletons should take exactly the space of the content they stand in for, so nothing moves when the real thing arrives and the reader never loses their place.";

/** 1x1 transparent GIF, so images lay out without a network request. */
export const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

export const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve());
    step();
  });

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
