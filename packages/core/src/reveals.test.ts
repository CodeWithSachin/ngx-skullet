import { describe, expect, it } from "vitest";
import { planDelays, resolveReveal } from "./reveals";
import type { Shape } from "./shapes";

const bar = (y: number): Shape => ({ kind: "text", x: 0, y, width: 10, height: 10 });

describe("resolveReveal", () => {
  it("smart picks by how much there is to reveal", () => {
    expect(resolveReveal(undefined, 1).order).toBe("together");
    expect(resolveReveal("smart", 5).order).toBe("sequence");
    expect(resolveReveal("smart", 30).order).toBe("sweep");
  });

  it("keeps named modes and fills in a custom spec", () => {
    expect(resolveReveal("sweep", 2).order).toBe("sweep");
    expect(resolveReveal({ order: "sequence", duration: 90 }, 3)).toEqual({
      order: "sequence",
      duration: 90,
      stagger: 45,
      easing: "ease-out",
    });
  });
});

describe("planDelays", () => {
  const shapes = [bar(0), bar(20), bar(40), bar(100)];
  const [a, b, c] = [
    document.createElement("p"),
    document.createElement("p"),
    document.createElement("p"),
  ];

  it("together starts everything at once", () => {
    expect(planDelays(shapes, [a, a, b, c], resolveReveal("together", 4))).toEqual([0, 0, 0, 0]);
  });

  it("sequence steps per source element, so the lines of one paragraph start together", () => {
    expect(planDelays(shapes, [a, a, b, c], resolveReveal("sequence", 4))).toEqual([0, 0, 45, 90]);
  });

  it("sequence never spreads past the cap, however many steps there are", () => {
    const many = Array.from({ length: 50 }, (_, i) => bar(i * 20));
    const delays = planDelays(many, [], resolveReveal("sequence", 50));
    expect(Math.max(...delays)).toBe(420);
    expect(delays[1]).toBeLessThan(45);
  });

  it("sweep orders by vertical position, not document order", () => {
    const delays = planDelays([bar(100), bar(0), bar(50)], [], resolveReveal("sweep", 3));
    expect(delays).toEqual([420, 0, 210]);
  });
});
