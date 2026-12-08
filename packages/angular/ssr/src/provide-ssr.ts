import { DOCUMENT } from "@angular/common";
import {
  CSP_NONCE,
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
} from "@angular/core";
import { BEFORE_APP_SERIALIZED } from "@angular/platform-server";
import { SKULLET_CONFIG } from "@ngx-skullet/angular";
import { type BootConfig, bootScript } from "@ngx-skullet/core/inline";

export interface SkulletSsrOptions {
  /**
   * CSP nonce for the inline boot script. Default: the `nonce` given to
   * `provideSkullet`, else Angular's `CSP_NONCE`.
   */
  nonce?: string;
}

/**
 * Add to the server configuration only. After each render it appends one
 * inline script to the document body that paints every skeleton in the
 * response before Angular's own scripts load, so the page never shows blank
 * space where a skeleton will be. Responses without a skeleton get no script.
 *
 * The script uses the app-wide `provideSkullet` configuration; configuration
 * provided on a single component is applied once Angular has hydrated.
 */
export function provideSkulletSsr(options: SkulletSsrOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: BEFORE_APP_SERIALIZED,
      multi: true,
      useFactory: () => {
        const doc = inject(DOCUMENT);
        const config = inject(SKULLET_CONFIG);
        const nonce = options.nonce ?? config.nonce ?? inject(CSP_NONCE, { optional: true });
        return () => {
          if (!doc.body || !doc.querySelector("[data-sk-layer]")) return;
          const boot: BootConfig = {};
          if (config.theme) boot.theme = config.theme;
          if (config.mode) boot.mode = config.mode;
          if (config.animation) boot.animation = config.animation;
          if (config.text) boot.text = config.text;
          const script = doc.createElement("script");
          if (nonce) script.setAttribute("nonce", nonce);
          script.textContent = bootScript(boot);
          doc.body.appendChild(script);
        };
      },
    },
  ]);
}
