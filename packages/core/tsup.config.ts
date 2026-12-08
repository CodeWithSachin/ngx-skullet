import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts" },
    format: ["esm"],
    target: "es2022",
    dts: true,
    sourcemap: true,
    clean: true,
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
]);
