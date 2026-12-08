import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts", debug: "src/debug.ts" },
    format: ["esm"],
    target: "es2022",
    dts: true,
    sourcemap: true,
    // dist is emptied by the build script; cleaning here would race the other builds.
    clean: false,
    treeshake: true,
  },
  {
    // Classic-script build: used by pages that must paint before any module
    // script runs (the SSR boot path) and by the hydration spike.
    entry: { "skullet.iife": "src/index.ts" },
    format: ["iife"],
    globalName: "NgxSkullet",
    target: "es2022",
    minify: true,
    sourcemap: false,
    clean: false,
    outExtension: () => ({ js: ".js" }),
  },
  {
    // The boot script alone, as small as it gets. scripts/build-inline.mjs
    // wraps this file's text into the "@ngx-skullet/core/inline" module.
    entry: { "boot.iife": "src/boot.ts" },
    format: ["iife"],
    globalName: "__skBoot",
    target: "es2022",
    minify: true,
    sourcemap: false,
    clean: false,
    outExtension: () => ({ js: ".js" }),
  },
]);
