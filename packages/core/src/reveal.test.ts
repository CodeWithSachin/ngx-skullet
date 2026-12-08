import { afterEach, describe, expect, it } from "vitest";
import { cleanup, frames, LOREM, mount, PIXEL, sleep } from "../test/fixture";
import { barCount } from "./layer";
import { recallShapes } from "./memory";
import { Reveal } from "./reveal";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const CARD = `<div style="display:flex;gap:12px">
  <img src="${PIXEL}" width="48" height="48" style="flex:none;border-radius:50%">
  <div><h3 style="margin:0">Sample Person</h3><p style="margin:0">${LOREM}</p></div>
</div>`;
const FAST = { order: "sequence", duration: 30, stagger: 10 } as const;

describe("Reveal", () => {
  it("does nothing until load() is called", () => {
    const { stage, layer } = mount(CARD);
    const before = stage.outerHTML;
    const reveal = new Reveal(stage);
    expect(reveal.state).toBe("idle");
    expect(stage.outerHTML).toBe(before);
    expect(layer.shadowRoot).toBeNull();
  });

  it("load() hides the content, paints its skeleton and marks the container busy", () => {
    const { stage, content, layer } = mount(CARD);
    const height = stage.getBoundingClientRect().height;
    const reveal = new Reveal(stage, { label: "Loading profile" });
    reveal.load();
    expect(reveal.state).toBe("loading");
    expect(getComputedStyle(content).visibility).toBe("hidden");
    expect(content.inert).toBe(true);
    expect(barCount(layer)).toBeGreaterThan(3);
    expect(stage.getAttribute("aria-busy")).toBe("true");
    expect(stage.getAttribute("aria-label")).toBe("Loading profile");
    expect(stage.getBoundingClientRect().height).toBe(height);
  });

  it("show() crossfades to the content and leaves no trace", async () => {
    const { stage, content, layer } = mount(CARD);
    let revealed = 0;
    const reveal = new Reveal(stage, {
      reveal: FAST,
      label: "Loading",
      onReveal: () => revealed++,
    });
    reveal.load();
    expect(stage.getAttribute("aria-label")).toBe("Loading");
    const done = reveal.show();
    expect(reveal.state).toBe("revealing");
    await done;
    expect(reveal.state).toBe("shown");
    expect(revealed).toBe(1);
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(content.inert).toBe(false);
    expect(content.hasAttribute("aria-hidden")).toBe(false);
    expect(barCount(layer)).toBe(0);
    expect(stage.hasAttribute("aria-busy")).toBe(false);
    expect(stage.hasAttribute("aria-label")).toBe(false);
    expect(content.getAnimations({ subtree: true })).toHaveLength(0);
    expect(content.querySelector("h3")!.getAttribute("style")).toBe("margin:0");
    // A second show() is a no-op.
    await reveal.show();
    expect(revealed).toBe(1);
  });

  it("content is really fading while revealing: invisible pieces wait their turn", async () => {
    const { stage, content } = mount(CARD);
    const reveal = new Reveal(stage, {
      reveal: { order: "sequence", duration: 400, stagger: 200 },
    });
    reveal.load();
    const done = reveal.show();
    await frames(2);
    const p = content.querySelector("p")!;
    expect(p.getAnimations()).toHaveLength(1);
    expect(parseFloat(getComputedStyle(p).opacity)).toBeLessThan(0.2);
    reveal.destroy();
    await done;
    expect(p.getAnimations()).toHaveLength(0);
  });

  it("repaints while loading when the content reflows", async () => {
    const { stage, layer } = mount(`<p style="margin:0">${LOREM}</p>`, 400);
    const reveal = new Reveal(stage);
    reveal.load();
    const wide = barCount(layer);
    stage.style.width = "170px";
    await frames(4);
    expect(barCount(layer)).toBeGreaterThan(wide);
  });

  it("bars move to the real content before the fade, so nothing jumps under it", async () => {
    const { stage, content, layer } = mount(`<p style="margin:0">Short sample</p>`);
    const reveal = new Reveal(stage, { reveal: { order: "together", duration: 300 } });
    reveal.load();
    expect(barCount(layer)).toBe(1);
    content.querySelector("p")!.textContent = LOREM;
    const done = reveal.show();
    await frames(2);
    expect(barCount(layer)).toBeGreaterThan(2);
    reveal.destroy();
    await done;
  });

  it("load() during a reveal supersedes it", async () => {
    const { stage, layer } = mount(CARD);
    let revealed = 0;
    const reveal = new Reveal(stage, {
      reveal: { order: "together", duration: 200 },
      onReveal: () => revealed++,
    });
    reveal.load();
    const first = reveal.show();
    await frames(2);
    reveal.load();
    await first;
    expect(revealed).toBe(0);
    expect(reveal.state).toBe("loading");
    expect(barCount(layer)).toBeGreaterThan(0);
    await sleep(260);
    expect(revealed).toBe(0);
  });

  it("remembers the real shape under a key and paints it before any content exists", async () => {
    const first = mount(CARD);
    const a = new Reveal(first.stage, { key: "profile", reveal: FAST });
    a.load();
    const bars = barCount(first.layer);
    const height = first.stage.getBoundingClientRect().height;
    await a.show();
    expect(recallShapes("profile")!.shapes).toHaveLength(bars);

    // Next visit: no sample, no data, nothing to measure.
    const next = mount("");
    expect(next.stage.getBoundingClientRect().height).toBe(0);
    const b = new Reveal(next.stage, { key: "profile" });
    b.load();
    expect(barCount(next.layer)).toBe(bars);
    expect(next.stage.getBoundingClientRect().height).toBeCloseTo(height, 0);
  });

  it("ignores a remembered shape measured at another width, and honours remember: false", async () => {
    const first = mount(CARD, 320);
    const a = new Reveal(first.stage, { key: "k", reveal: FAST });
    a.load();
    await a.show();
    const narrow = mount("", 200);
    new Reveal(narrow.stage, { key: "k" }).load();
    expect(barCount(narrow.layer)).toBe(0);

    const second = mount(CARD);
    const c = new Reveal(second.stage, { key: "off", remember: false, reveal: FAST });
    c.load();
    await c.show();
    expect(recallShapes("off")).toBeNull();
  });

  it("works on a plain container with no content or layer markup", async () => {
    document.body.innerHTML = `<section id="plain" style="width:300px;font:16px/1.5 Arial"><p style="margin:0">${LOREM}</p></section>`;
    const section = document.getElementById("plain")!;
    const reveal = new Reveal(section, { reveal: FAST });
    reveal.load();
    const layer = section.querySelector("[data-sk-layer]")!;
    expect(barCount(layer)).toBeGreaterThan(1);
    expect(section.style.position).toBe("relative");
    // The container is the ghost, yet its skeleton stays visible.
    expect(getComputedStyle(section).visibility).toBe("hidden");
    const bar = layer.shadowRoot!.querySelector(".b")!;
    expect(getComputedStyle(bar).visibility).toBe("visible");
    await reveal.show();
    reveal.destroy();
    expect(section.querySelector("[data-sk-layer]")).toBeNull();
    expect(section.style.position).toBe("");
    expect(section.hasAttribute("aria-busy")).toBe(false);
  });

  it("never replaces an aria-label the author wrote", async () => {
    const { stage } = mount(CARD);
    stage.setAttribute("aria-label", "Profile");
    const reveal = new Reveal(stage, { reveal: FAST, label: "Loading" });
    reveal.load();
    expect(stage.getAttribute("aria-label")).toBe("Profile");
    await reveal.show();
    expect(stage.getAttribute("aria-label")).toBe("Profile");
  });

  it("destroy() while loading restores the content", () => {
    const { stage, content, layer } = mount(CARD);
    const reveal = new Reveal(stage, { label: "Loading" });
    reveal.load();
    reveal.destroy();
    expect(reveal.state).toBe("idle");
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(barCount(layer)).toBe(0);
    expect(stage.hasAttribute("aria-busy")).toBe(false);
    expect(stage.hasAttribute("aria-label")).toBe(false);
  });
});
