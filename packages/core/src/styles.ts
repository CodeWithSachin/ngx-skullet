import { ATTR, BAR_CLASS, SHIMMER_MS, VAR } from "./constants";

const LIGHT = "#e4e5e9";
const DARK = "#2b2d33";
const LIGHT_HL = "#f3f4f6";
const DARK_HL = "#3b3e46";

/** Stylesheet of a layer's shadow root. The host is the Angular-rendered, otherwise empty, layer element. */
/**
 * Stylesheet of a layer's shadow root. The host is the framework-rendered,
 * otherwise empty, layer element.
 *
 * Colour is deterministic: light unless the layer says otherwise. Browsers
 * disagree on what `light-dark()` returns for a page that declares no
 * `color-scheme`, so the engine never guesses from the operating system
 * unless a layer opts in with mode "auto".
 *
 * The shimmer is one gradient as wide as the layer (`100cqw`), offset per bar
 * by its `--x`, so the highlight crosses the whole skeleton as a single band.
 */
export const LAYER_CSS = `
:host{position:absolute;inset:0;display:block;overflow:hidden;pointer-events:none;visibility:visible;container-type:size;--_sk:var(${VAR.base},${LIGHT});--_hl:var(${VAR.highlight},${LIGHT_HL})}
:host([${ATTR.mode}=dark]){--_sk:var(${VAR.base},${DARK});--_hl:var(${VAR.highlight},${DARK_HL})}
@media (prefers-color-scheme:dark){:host([${ATTR.mode}=auto]){--_sk:var(${VAR.base},${DARK});--_hl:var(${VAR.highlight},${DARK_HL})}}
.${BAR_CLASS}{position:absolute;box-sizing:border-box;background-color:var(--_sk);border-radius:var(${VAR.radius},4px);background-image:linear-gradient(90deg,transparent,var(--_hl),transparent);background-repeat:no-repeat;background-size:100cqw 100%;background-position-x:-200cqw;animation:sk-shimmer var(${VAR.speed},${SHIMMER_MS}ms) linear infinite}
:host([${ATTR.animation}=pulse]) .${BAR_CLASS}{background-image:none;animation:sk-pulse var(${VAR.speed},${SHIMMER_MS}ms) ease-in-out infinite}
:host([${ATTR.animation}=none]) .${BAR_CLASS}{background-image:none;animation:none}
@keyframes sk-shimmer{from{background-position-x:calc(var(--x,0px) * -1 - 100cqw)}to{background-position-x:calc(var(--x,0px) * -1 + 100cqw)}}
@keyframes sk-pulse{50%{opacity:.55}}
@media (prefers-reduced-motion:reduce){.${BAR_CLASS}{background-image:none!important;animation:none!important}}
@media (forced-colors:active){.${BAR_CLASS}{background-color:GrayText;background-image:none}}
`.trim();

/**
 * The sheet lives on the document under a global symbol, not in module state.
 * The boot script and the engine are separate bundles of this module; both
 * must find the same sheet or every layer would adopt two.
 */
const SHEET_KEY = Symbol.for("ngx-skullet.sheet");
type SheetHolder = Document & { [SHEET_KEY]?: CSSStyleSheet };

function sharedSheet(doc: Document): CSSStyleSheet | null {
  const holder = doc as SheetHolder;
  const existing = holder[SHEET_KEY];
  if (existing) return existing;
  const Ctor = doc.defaultView?.CSSStyleSheet;
  if (!Ctor || !("adoptedStyleSheets" in doc)) return null;
  try {
    const sheet = new Ctor();
    sheet.replaceSync(LAYER_CSS);
    holder[SHEET_KEY] = sheet;
    return sheet;
  } catch {
    return null;
  }
}

/**
 * Give a layer's shadow root the engine stylesheet. One constructable sheet is
 * shared by every layer in a document, so no `<style>` element (and no CSP
 * nonce) is needed. Where constructable sheets are missing, a `<style>` with
 * the nonce is used instead.
 */
export function adoptStyles(root: ShadowRoot, nonce?: string): void {
  const doc = root.ownerDocument;
  const sheet = sharedSheet(doc);
  if (sheet) {
    if (!root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    }
    return;
  }
  if (root.querySelector("style[data-sk]")) return;
  const style = doc.createElement("style");
  style.setAttribute("data-sk", "");
  if (nonce) style.nonce = nonce;
  style.textContent = LAYER_CSS;
  root.prepend(style);
}
