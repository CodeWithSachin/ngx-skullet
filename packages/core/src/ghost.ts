import { ATTR } from "./constants";
import { oncePerFrame } from "./frame";
import { resetFontMetrics } from "./measure";

interface Saved {
  visibility: string;
  inert: boolean;
  ariaHidden: string | null;
}

const saved = new WeakMap<HTMLElement, Saved>();

/**
 * Turn content into a ghost: laid out at full size, but invisible, not
 * focusable, not clickable and hidden from assistive technology. Safe to call
 * twice; the original state is kept for `showContent`.
 *
 * Pass `ariaHidden: false` when the element also carries the loading label.
 */
export function hideContent(content: HTMLElement, ariaHidden = true): void {
  if (!saved.has(content)) {
    // A server-rendered ghost arrives hidden; that state is ours, not the author's.
    const preHidden = content.hasAttribute(ATTR.ghost);
    saved.set(content, {
      visibility: preHidden ? "" : content.style.visibility,
      inert: preHidden ? false : content.inert,
      ariaHidden: preHidden ? null : content.getAttribute("aria-hidden"),
    });
  }
  content.style.visibility = "hidden";
  content.inert = true;
  if (ariaHidden) content.setAttribute("aria-hidden", "true");
}

/** Undo `hideContent`, restoring whatever the element had before. */
export function showContent(content: HTMLElement): void {
  const before = saved.get(content);
  saved.delete(content);
  content.removeAttribute(ATTR.ghost);
  content.style.visibility = before?.visibility ?? "";
  content.inert = before?.inert ?? false;
  if (before?.ariaHidden == null) content.removeAttribute("aria-hidden");
  else content.setAttribute("aria-hidden", before.ariaHidden);
}

export function isGhost(content: HTMLElement): boolean {
  return saved.has(content);
}

/**
 * Call `onChange` (at most once per frame) whenever the ghost's geometry may
 * have changed: it or its container resized, or a web font finished loading.
 * Returns a function that stops watching.
 */
export function watchGhost(content: Element, onChange: () => void): () => void {
  const view = content.ownerDocument.defaultView;
  if (!view) return () => {};
  const frame = oncePerFrame(onChange);
  // The observer always fires once on observe(). Comparing sizes, not counting
  // callbacks, tells that apart from a real change made before it fired.
  let last = content.getBoundingClientRect();

  const resize =
    typeof view.ResizeObserver === "function"
      ? new view.ResizeObserver(() => {
          const now = content.getBoundingClientRect();
          if (now.width === last.width && now.height === last.height) return;
          last = now;
          frame.request();
        })
      : null;
  resize?.observe(content);

  const fonts = content.ownerDocument.fonts;
  const onFonts = () => {
    resetFontMetrics();
    frame.request();
  };
  fonts?.addEventListener?.("loadingdone", onFonts);

  return () => {
    frame.cancel();
    resize?.disconnect();
    fonts?.removeEventListener?.("loadingdone", onFonts);
  };
}
