// Turns dist/boot.iife.js into the "@ngx-skullet/core/inline" module: the boot
// script as a string, for a server to inline into the HTML it sends.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const source = readFileSync(new URL("boot.iife.js", dist), "utf8").trim();
if (source.includes("</script")) throw new Error("boot script contains </script");

writeFileSync(
  new URL("inline.js", dist),
  `/** Source of the boot script. Defines a local \`__skBoot\`; use \`bootScript()\` instead. */
export const BOOT_SOURCE = ${JSON.stringify(source)};

/** A complete classic script that paints every server-rendered skeleton. Put it after the app's HTML. */
export function bootScript(config = {}) {
  // "<" is escaped so no config value can close the script element.
  const json = JSON.stringify(config).replace(/</g, "\\\\u003c");
  return "(function(){" + BOOT_SOURCE + ";__skBoot.boot(" + json + ")})()";
}
`,
);

writeFileSync(
  new URL("inline.d.ts", dist),
  `import type { BootConfig } from "./index.js";
export type { BootConfig };
/** Source of the boot script. Defines a local \`__skBoot\`; use \`bootScript()\` instead. */
export declare const BOOT_SOURCE: string;
/**
 * A complete classic script that paints every server-rendered skeleton before
 * any framework code runs. Inline it after the app's HTML (end of body).
 */
export declare function bootScript(config?: BootConfig): string;
`,
);

console.log(`inline boot script: ${source.length} B, ${gzipSync(source).length} B gzip`);
