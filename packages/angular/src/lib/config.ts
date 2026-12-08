import { type EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from "@angular/core";
import type { MeasureOptions, RevealOption, Theme } from "@ngx-skullet/core";

export interface SkulletConfig {
  /** Colours, radius and speed, as CSS values. `var(--token)` works. */
  theme?: Theme;
  /** Skeleton colours. Default "light". "auto" follows the operating system. */
  mode?: "light" | "dark" | "auto";
  /** Bar animation. Default "shimmer". */
  animation?: "shimmer" | "pulse" | "none";
  /** Where a text bar starts and ends. Default cap-height to baseline. */
  text?: MeasureOptions["text"];
  /** How content replaces a skeleton. Default "smart". */
  reveal?: RevealOption;
  /** Longest a reveal waits for images to decode, ms. */
  imageTimeout?: number;
  /** CSP nonce. Falls back to Angular's `CSP_NONCE`. */
  nonce?: string;
}

/** Skullet configuration. Provide it app-wide with `provideSkullet`, or per component in `providers`. */
export const SKULLET_CONFIG = new InjectionToken<SkulletConfig>("SKULLET_CONFIG", {
  providedIn: "root",
  factory: () => ({}),
});

/** App-wide or route-level skeleton configuration. */
export function provideSkullet(config: SkulletConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: SKULLET_CONFIG, useValue: config }]);
}
