import { fileURLToPath } from "node:url";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// Tests run against the BUILT package (partial-compiled FESM in dist), in real
// browsers: that is the artifact users install, and skeletons need real layout.
const browsers = (process.env["SK_BROWSERS"] ?? "chromium,firefox,webkit")
  .split(",")
  .map((name) => name.trim())
  .filter((name): name is "chromium" | "firefox" | "webkit" =>
    ["chromium", "firefox", "webkit"].includes(name),
  );

export default defineConfig({
  resolve: {
    alias: {
      "@ngx-skullet/angular": fileURLToPath(
        new URL("./dist/fesm2022/ngx-skullet-angular.mjs", import.meta.url),
      ),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      screenshotFailures: false,
      viewport: { width: 1024, height: 768 },
      instances: browsers.map((browser) => ({ browser })),
    },
  },
});
