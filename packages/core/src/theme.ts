import { VAR } from "./constants";

export type ColorMode = "light" | "dark" | "auto";

export interface Theme {
  /** Bar colour. Any CSS colour, including `var(--token)`. */
  base?: string;
  /** Shimmer highlight colour. */
  highlight?: string;
  /** Corner radius of text bars. */
  radius?: string;
  /** Shimmer cycle length, e.g. `1.4s`. */
  speed?: string;
}

/** The CSS custom properties a theme sets, as a plain record. */
export function themeVariables(theme: Theme): Record<string, string> {
  const out: Record<string, string> = {};
  if (theme.base !== undefined) out[VAR.base] = theme.base;
  if (theme.highlight !== undefined) out[VAR.highlight] = theme.highlight;
  if (theme.radius !== undefined) out[VAR.radius] = theme.radius;
  if (theme.speed !== undefined) out[VAR.speed] = theme.speed;
  return out;
}

/**
 * Set theme variables on an element. Every skeleton inside it inherits them.
 * Uses the CSSOM, so it works under a strict Content Security Policy.
 *
 * Colour mode is per layer, not inherited: pass `mode` to `paintLayer`.
 */
export function applyTheme(target: HTMLElement, theme: Theme): void {
  for (const [name, value] of Object.entries(themeVariables(theme))) {
    target.style.setProperty(name, value);
  }
}
