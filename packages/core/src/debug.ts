import { ATTR, BAR_CLASS } from "./constants";

const LAYER_DEBUG_CSS = `.${BAR_CLASS}{background:rgba(255,0,170,.28)!important;outline:1px solid rgba(255,0,170,.9);outline-offset:-1px;animation:none!important;opacity:1!important}`;
// !important in a stylesheet beats the engine's inline (non-important) visibility.
const PAGE_DEBUG_CSS = `[${ATTR.content}],[data-sk-debug-ghost]{visibility:visible!important;opacity:.55!important}`;

export interface DebugHandle {
  /** Remove the overlay and stop watching for new skeletons. */
  stop(): void;
}

/**
 * Development aid: shows every skeleton's bars as outlined boxes *on top of*
 * the content they were measured from, which stays visible at reduced opacity.
 * Use it to check that a skeleton lines up with what it stands in for.
 *
 * This lives in its own entry (`@ngx-skullet/core/debug`) and is never part of
 * the main bundle. Call it from development code only.
 */
export function debugSkeletons(doc: Document | null = null): DebugHandle {
  if (typeof document === "undefined") return { stop() {} };
  const target = doc ?? document;
  const view = target.defaultView;
  if (!view || typeof view.CSSStyleSheet !== "function") return { stop() {} };

  const layerSheet = new view.CSSStyleSheet();
  layerSheet.replaceSync(LAYER_DEBUG_CSS);
  const pageSheet = new view.CSSStyleSheet();
  pageSheet.replaceSync(PAGE_DEBUG_CSS);
  target.adoptedStyleSheets = [...target.adoptedStyleSheets, pageSheet];

  const roots = new Set<ShadowRoot>();
  const marked = new Set<Element>();
  let frame = 0;

  // Layers get their shadow root lazily, so new ones are found by looking each frame.
  const scan = () => {
    for (const layer of target.querySelectorAll(`[${ATTR.layer}]`)) {
      const root = layer.shadowRoot;
      if (root && !roots.has(root)) {
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, layerSheet];
        roots.add(root);
      }
      // A container that is its own content (no content pane) is hidden inline too.
      const container = layer.parentElement;
      if (container && !container.querySelector(`:scope > [${ATTR.content}]`)) {
        container.setAttribute("data-sk-debug-ghost", "");
        marked.add(container);
      }
    }
    frame = view.requestAnimationFrame(scan);
  };
  scan();

  return {
    stop() {
      view.cancelAnimationFrame(frame);
      target.adoptedStyleSheets = target.adoptedStyleSheets.filter((s) => s !== pageSheet);
      for (const root of roots) {
        root.adoptedStyleSheets = root.adoptedStyleSheets.filter((s) => s !== layerSheet);
      }
      for (const el of marked) el.removeAttribute("data-sk-debug-ghost");
      roots.clear();
      marked.clear();
    },
  };
}
