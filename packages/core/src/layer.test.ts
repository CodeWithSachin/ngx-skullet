import { afterEach, describe, expect, it } from "vitest";
import { cleanup, LOREM, mount, PIXEL } from "../test/fixture";
import { barCount, clearLayer, ensureLayer, paintLayer } from "./layer";
import { skeletonize } from "./skeletonize";
import type { Shape } from "./shapes";
import { applyTheme } from "./theme";

afterEach(cleanup);

const bars = (host: Element) => [...host.shadowRoot!.querySelectorAll<HTMLElement>(".b")];
const rgb = (el: Element) => getComputedStyle(el).backgroundColor;

const SHAPES: Shape[] = [
  { kind: "text", x: 10, y: 20, width: 100, height: 12 },
  { kind: "media", x: 0, y: 40, width: 48, height: 48, radius: "50%" },
];

describe("paintLayer", () => {
  it("paints bars into a shadow root and leaves the light DOM empty", () => {
    const { layer } = mount("");
    const root = paintLayer(layer, SHAPES);
    expect(root).toBe(layer.shadowRoot);
    expect(layer.childNodes).toHaveLength(0);
    expect(barCount(layer)).toBe(2);
  });

  it("positions each bar exactly where its shape says", () => {
    const { layer } = mount("");
    paintLayer(layer, SHAPES);
    const origin = layer.getBoundingClientRect();
    bars(layer).forEach((bar, i) => {
      const rect = bar.getBoundingClientRect();
      const shape = SHAPES[i]!;
      expect(rect.left - origin.left).toBeCloseTo(shape.x, 1);
      expect(rect.top - origin.top).toBeCloseTo(shape.y, 1);
      expect(rect.width).toBeCloseTo(shape.width, 1);
      expect(rect.height).toBeCloseTo(shape.height, 1);
    });
    expect(getComputedStyle(bars(layer)[1]!).borderTopLeftRadius).toBe("50%");
    expect(getComputedStyle(bars(layer)[0]!).borderTopLeftRadius).toBe("4px");
  });

  it("covers the stage without taking part in its layout or pointer events", () => {
    const { layer, stage } = mount(`<p style="margin:0">${LOREM}</p>`);
    const before = stage.getBoundingClientRect().height;
    paintLayer(layer, SHAPES);
    expect(stage.getBoundingClientRect().height).toBe(before);
    const style = getComputedStyle(layer);
    expect(style.position).toBe("absolute");
    expect(style.pointerEvents).toBe("none");
    expect(layer.getBoundingClientRect().height).toBe(before);
  });

  it("adopts an existing shadow root and reuses its bars", () => {
    const { layer } = mount("");
    const first = paintLayer(layer, SHAPES)!;
    const firstBars = bars(layer);
    const second = paintLayer(layer, [SHAPES[0]!]);
    expect(second).toBe(first);
    expect(bars(layer)).toEqual([firstBars[0]]);
    paintLayer(layer, [...SHAPES, SHAPES[0]!]);
    expect(barCount(layer)).toBe(3);
    expect(bars(layer)[0]).toBe(firstBars[0]);
  });

  it("adopts a root created by someone else before the engine ran", () => {
    const { layer } = mount("");
    const boot = layer.attachShadow({ mode: "open" });
    expect(paintLayer(layer, SHAPES)).toBe(boot);
    expect(barCount(layer)).toBe(2);
  });

  it("shares one stylesheet between every layer", () => {
    const a = mount("").layer;
    const b = mount("").layer;
    paintLayer(a, SHAPES);
    paintLayer(b, SHAPES);
    paintLayer(a, SHAPES);
    expect(a.shadowRoot!.adoptedStyleSheets).toHaveLength(1);
    expect(a.shadowRoot!.adoptedStyleSheets[0]).toBe(b.shadowRoot!.adoptedStyleSheets[0]);
    expect(a.shadowRoot!.querySelector("style")).toBeNull();
  });

  it("finds the sheet a separate bundle of the engine already created", () => {
    // The boot script is its own bundle: it shares nothing with the engine but the document.
    const sheet = (document as unknown as Record<symbol, CSSStyleSheet>)[
      Symbol.for("ngx-skullet.sheet")
    ];
    const { layer } = mount("");
    const boot = layer.attachShadow({ mode: "open" });
    boot.adoptedStyleSheets = [sheet!];
    paintLayer(layer, SHAPES);
    // Identity, not deep equality: comparing two CSSStyleSheet objects structurally differs by browser.
    expect(boot.adoptedStyleSheets).toHaveLength(1);
    expect(boot.adoptedStyleSheets[0]).toBe(sheet);
  });

  it("clearLayer removes bars but keeps the root", () => {
    const { layer } = mount("");
    const root = paintLayer(layer, SHAPES);
    clearLayer(layer);
    expect(barCount(layer)).toBe(0);
    expect(layer.shadowRoot).toBe(root);
  });
});

describe("ensureLayer", () => {
  it("positions the layer over its container before anything is painted", () => {
    const { layer, stage } = mount(`<p style="margin:0">${LOREM}</p>`);
    ensureLayer(layer);
    expect(barCount(layer)).toBe(0);
    const a = layer.getBoundingClientRect();
    const b = stage.getBoundingClientRect();
    expect([a.left, a.top, a.width, a.height]).toEqual([b.left, b.top, b.width, b.height]);
  });
});

describe("theme", () => {
  it("bars take inherited theme variables through the shadow boundary", () => {
    const { layer, stage } = mount("");
    applyTheme(stage, { base: "rgb(1, 2, 3)", radius: "9px" });
    paintLayer(layer, SHAPES);
    expect(rgb(bars(layer)[0]!)).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(bars(layer)[0]!).borderTopLeftRadius).toBe("9px");
  });

  it("is light by default and dark only when asked", () => {
    const { layer, stage } = mount("");
    paintLayer(layer, SHAPES);
    expect(rgb(bars(layer)[0]!)).toBe("rgb(228, 229, 233)");
    // The page's own color-scheme does not change it.
    stage.style.colorScheme = "dark";
    expect(rgb(bars(layer)[0]!)).toBe("rgb(228, 229, 233)");
    paintLayer(layer, SHAPES, { mode: "dark" });
    expect(rgb(bars(layer)[0]!)).toBe("rgb(43, 45, 51)");
    paintLayer(layer, SHAPES, { mode: "light" });
    expect(rgb(bars(layer)[0]!)).toBe("rgb(228, 229, 233)");
  });

  it("auto mode follows the operating system preference", () => {
    const { layer } = mount("");
    paintLayer(layer, SHAPES, { mode: "auto" });
    const osDark = matchMedia("(prefers-color-scheme: dark)").matches;
    expect(rgb(bars(layer)[0]!)).toBe(osDark ? "rgb(43, 45, 51)" : "rgb(228, 229, 233)");
    // A later paint without a mode leaves it alone.
    paintLayer(layer, SHAPES);
    expect(layer.getAttribute("data-sk-mode")).toBe("auto");
  });
});

describe("measure + paint", () => {
  it("every bar lies over the content it was measured from", () => {
    const { content, layer } = mount(
      `<div style="display:flex;gap:12px;padding:16px">
         <img src="${PIXEL}" width="48" height="48" style="border-radius:50%;flex:none">
         <div><h3 style="margin:0 0 4px">Ada Lovelace</h3><p style="margin:0">${LOREM}</p></div>
       </div>
       <button style="margin:0 16px">Follow</button>`,
      360,
    );
    content.style.visibility = "hidden";
    const shapes = skeletonize(content, layer);
    expect(barCount(layer)).toBe(shapes.length);
    expect(shapes.filter((s) => s.kind === "media")).toHaveLength(1);
    expect(shapes.filter((s) => s.kind === "control")).toHaveLength(1);

    const img = content.querySelector("img")!.getBoundingClientRect();
    const mediaBar = bars(layer)
      .find((b) => b.dataset["kind"] === "media")!
      .getBoundingClientRect();
    expect(Math.abs(mediaBar.left - img.left)).toBeLessThan(0.5);
    expect(Math.abs(mediaBar.top - img.top)).toBeLessThan(0.5);

    const box = content.getBoundingClientRect();
    for (const bar of bars(layer)) {
      const r = bar.getBoundingClientRect();
      expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
      expect(r.right).toBeLessThanOrEqual(box.right + 1);
      expect(r.top).toBeGreaterThanOrEqual(box.top - 1);
      expect(r.bottom).toBeLessThanOrEqual(box.bottom + 1);
    }
  });
});
