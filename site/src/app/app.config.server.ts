import { ApplicationConfig, mergeApplicationConfig } from "@angular/core";
import { provideServerRendering, RenderMode, withRoutes } from "@angular/ssr";
import { provideSkulletSsr } from "@ngx-skullet/angular/ssr";
import { appConfig } from "./app.config";

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes([{ path: "**", renderMode: RenderMode.Prerender }])),
    // The prerendered page ships with its hero skeleton already painted.
    provideSkulletSsr(),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
