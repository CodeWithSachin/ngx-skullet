import { afterEach, describe, expect, it } from "vitest";
import { cleanup, mount, sleep } from "../test/fixture";
import { paintLayer } from "./layer";
import type { Shape } from "./shapes";

afterEach(cleanup);

const SHAPES: Shape[] = [
  { kind: "text", x: 10, y: 20, width: 100, height: 12 },
  { kind: "text", x: 10, y: 44, width: 180, height: 12 },
];
const animations = (host: Element) => host.shadowRoot!.getAnimations();
const names = (host: Element) => animations(host).map((a) => (a as CSSAnimation).animationName);

describe("shimmer", () => {
  it("animates every bar by default", () => {
    const { layer } = mount("");
    paintLayer(layer, SHAPES);
    expect(names(layer)).toEqual(["sk-shimmer", "sk-shimmer"]);
  });

  it("keeps skeletons painted at different times in step", async () => {
    const a = mount("").layer;
    paintLayer(a, SHAPES);
    await sleep(180);
    const b = mount("").layer;
    paintLayer(b, SHAPES);
    const times = [...animations(a), ...animations(b)].map((x) => Number(x.currentTime));
    expect(times).toHaveLength(4);
    expect(Math.max(...times) - Math.min(...times)).toBeLessThan(1);
    expect(animations(b)[0]!.startTime).toBe(0);
  });

  it("sweeps one band across the layer: each bar is offset by its own x", () => {
    const { layer } = mount("");
    paintLayer(layer, [SHAPES[0]!, { ...SHAPES[1]!, x: 90 }]);
    const [first, second] = [...layer.shadowRoot!.querySelectorAll<HTMLElement>(".b")];
    expect(first!.style.getPropertyValue("--x")).toBe("10px");
    expect(second!.style.getPropertyValue("--x")).toBe("90px");
    for (const animation of animations(layer)) animation.pause();
    const pos = (el: HTMLElement) => parseFloat(getComputedStyle(el).backgroundPositionX);
    // Same moment in time, 80px apart in the layer: the gradient origin differs by exactly 80px.
    expect(pos(first!) - pos(second!)).toBeCloseTo(80, 0);
  });

  it("supports pulse and none", () => {
    const { layer } = mount("");
    paintLayer(layer, SHAPES, { animation: "pulse" });
    expect(names(layer)).toEqual(["sk-pulse", "sk-pulse"]);
    paintLayer(layer, SHAPES, { animation: "none" });
    expect(animations(layer)).toHaveLength(0);
    paintLayer(layer, SHAPES, { animation: "shimmer" });
    expect(names(layer)).toEqual(["sk-shimmer", "sk-shimmer"]);
  });
});
