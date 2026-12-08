import { IMAGE_TIMEOUT_MS } from "./constants";

/**
 * Resolve when every image inside `root` has decoded (or failed), or when the
 * timeout passes, whichever is first. Never rejects: a broken image must not
 * keep a skeleton on screen.
 */
export function imagesReady(root: Element, timeoutMs: number = IMAGE_TIMEOUT_MS): Promise<void> {
  const pending: Promise<unknown>[] = [];
  for (const img of root.querySelectorAll("img")) {
    if (img.complete || (!img.currentSrc && !img.src)) continue;
    pending.push(typeof img.decode === "function" ? img.decode().catch(() => {}) : loaded(img));
  }
  if (pending.length === 0) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    void Promise.all(pending).then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function loaded(img: HTMLImageElement): Promise<void> {
  return new Promise((resolve) => {
    img.addEventListener("load", () => resolve(), { once: true });
    img.addEventListener("error", () => resolve(), { once: true });
  });
}
