import { ATTR } from "./constants";

export type ShapeKind = "text" | "media" | "control" | "block";

/** One painted bar. Coordinates are CSS pixels from the origin element's top-left corner. */
export interface Shape {
  kind: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Corner radius as CSS. Absent means "use the theme radius". */
  radius?: string;
}

export type ElementClass = "ignore" | "media" | "control" | "block" | "container";

const IGNORED = new Set([
  "SCRIPT",
  "STYLE",
  "TEMPLATE",
  "NOSCRIPT",
  "HEAD",
  "META",
  "LINK",
  "BR",
  "WBR",
]);
const MEDIA = new Set([
  "IMG",
  "PICTURE",
  "VIDEO",
  "CANVAS",
  "SVG",
  "IFRAME",
  "OBJECT",
  "EMBED",
  "AUDIO",
]);
const CONTROLS = new Set(["INPUT", "SELECT", "TEXTAREA", "BUTTON", "PROGRESS", "METER"]);

function isTransparent(color: string): boolean {
  return color === "transparent" || /^rgba?\([^)]*[,/]\s*0\s*\)$/.test(color);
}

function paintsItself(style: CSSStyleDeclaration): boolean {
  if (style.backgroundImage !== "none") return true;
  if (!isTransparent(style.backgroundColor)) return true;
  return (
    (style.borderTopStyle !== "none" && parseFloat(style.borderTopWidth) > 0) ||
    (style.borderBottomStyle !== "none" && parseFloat(style.borderBottomWidth) > 0) ||
    (style.borderLeftStyle !== "none" && parseFloat(style.borderLeftWidth) > 0) ||
    (style.borderRightStyle !== "none" && parseFloat(style.borderRightWidth) > 0)
  );
}

function hasRenderedChildren(el: Element): boolean {
  for (let node = el.firstChild; node; node = node.nextSibling) {
    if (node.nodeType === 1) return true;
    if (node.nodeType === 3 && /\S/.test((node as Text).data)) return true;
  }
  return false;
}

/** Decide how an element contributes to the skeleton. */
export function classify(el: Element, style: CSSStyleDeclaration): ElementClass {
  const tag = el.tagName.toUpperCase();
  if (IGNORED.has(tag) || el.hasAttribute(ATTR.ignore) || el.hasAttribute(ATTR.layer))
    return "ignore";
  if (style.display === "none" || style.contentVisibility === "hidden") return "ignore";
  if (tag === "INPUT" && (el as HTMLInputElement).type === "hidden") return "ignore";
  if (el.hasAttribute(ATTR.block)) return "block";
  if (MEDIA.has(tag)) return "media";
  if (CONTROLS.has(tag)) return "control";
  // An empty box that paints itself (avatar placeholder, divider, colour chip) is a shape too.
  if (!hasRenderedChildren(el) && paintsItself(style)) return "block";
  return "container";
}

/** First component of a possibly elliptical corner value ("8px 4px" → "8px"). */
function corner(value: string): string {
  return value.split(" ")[0] || "0px";
}

/** The element's own corner radii as a CSS `border-radius` value. */
export function resolveRadius(style: CSSStyleDeclaration): string {
  const tl = corner(style.borderTopLeftRadius);
  const tr = corner(style.borderTopRightRadius);
  const br = corner(style.borderBottomRightRadius);
  const bl = corner(style.borderBottomLeftRadius);
  return tl === tr && tr === br && br === bl ? tl : `${tl} ${tr} ${br} ${bl}`;
}
