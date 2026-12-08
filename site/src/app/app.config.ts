import { ApplicationConfig, provideBrowserGlobalErrorListeners } from "@angular/core";
import { provideClientHydration } from "@angular/platform-browser";
import { provideSkullet } from "@ngx-skullet/angular";

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(),
    // The page follows the operating system's colour scheme, so its skeletons do too.
    provideSkullet({ mode: "auto" }),
  ],
};
