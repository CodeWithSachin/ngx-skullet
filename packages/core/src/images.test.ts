import { afterEach, describe, expect, it } from "vitest";
import { cleanup, mount, PIXEL } from "../test/fixture";
import { imagesReady } from "./images";

afterEach(cleanup);

const elapsed = async (work: Promise<unknown>) => {
  const start = performance.now();
  await work;
  return performance.now() - start;
};

describe("imagesReady", () => {
  it("resolves at once when there are no images", async () => {
    const { content } = mount("<p>text</p>");
    expect(await elapsed(imagesReady(content, 1000))).toBeLessThan(50);
  });

  it("waits for an image to decode", async () => {
    const { content } = mount(`<img src="${PIXEL}" width="10" height="10">`);
    await imagesReady(content, 1000);
    expect(content.querySelector("img")!.complete).toBe(true);
  });

  it("does not wait for a broken image", async () => {
    const { content } = mount(`<img src="data:image/png;base64,AAAA" width="10" height="10">`);
    expect(await elapsed(imagesReady(content, 1500))).toBeLessThan(1000);
  });

  it("gives up at the timeout when an image never arrives", async () => {
    const { content } = mount(`<img width="10" height="10">`);
    const img = content.querySelector("img")!;
    Object.defineProperty(img, "complete", { value: false });
    Object.defineProperty(img, "src", { value: "https://example.invalid/never.png" });
    img.decode = () => new Promise<void>(() => {});
    const took = await elapsed(imagesReady(content, 120));
    expect(took).toBeGreaterThanOrEqual(100);
    expect(took).toBeLessThan(600);
  });
});
