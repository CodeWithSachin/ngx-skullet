// ng-packagr copies package.json verbatim, so "workspace:" ranges would reach
// npm unresolved. Replace each with the real version of that workspace package.
import { readFileSync, writeFileSync } from "node:fs";

const distManifest = new URL("../dist/package.json", import.meta.url);
const manifest = JSON.parse(readFileSync(distManifest, "utf8"));

for (const [name, range] of Object.entries(manifest.dependencies ?? {})) {
  if (!String(range).startsWith("workspace:")) continue;
  const folder = name.split("/")[1];
  const source = new URL(`../../${folder}/package.json`, import.meta.url);
  const { version } = JSON.parse(readFileSync(source, "utf8"));
  const prefix = String(range).slice("workspace:".length);
  manifest.dependencies[name] =
    prefix === "*" || prefix === "" ? version : `${prefix[0]}${version}`;
}

// "directory" tells pnpm to publish this dist folder; inside it, it would point nowhere.
if (manifest.publishConfig) delete manifest.publishConfig.directory;

writeFileSync(distManifest, `${JSON.stringify(manifest, null, 2)}\n`);
