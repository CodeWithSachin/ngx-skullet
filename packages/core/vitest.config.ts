import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

// Geometry only means something in a real layout engine, so every test runs in
// Chromium, Firefox and WebKit. There is no jsdom/happy-dom project on purpose.
// SK_BROWSERS=chromium,webkit narrows the run on a machine where one engine will not start.
const browsers = (process.env["SK_BROWSERS"] ?? "chromium,firefox,webkit")
  .split(",")
  .map((name) => name.trim())
  .filter((name): name is "chromium" | "firefox" | "webkit" =>
    ["chromium", "firefox", "webkit"].includes(name),
  );

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    globals: true,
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
