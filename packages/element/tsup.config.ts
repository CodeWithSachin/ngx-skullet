import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/index.ts", register: "src/register.ts" },
    format: ["esm"],
    target: "es2022",
    dts: true,
    sourcemap: true,
    clean: false,
    treeshake: true,
  },
  {
    // One classic script with the engine inside, for pages without a bundler:
    // <script src=".../skullet-reveal.js"></script> registers <skullet-reveal>.
    entry: { "skullet-reveal": "src/register.ts" },
    format: ["iife"],
    target: "es2022",
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    clean: false,
    outExtension: () => ({ js: ".js" }),
  },
]);
