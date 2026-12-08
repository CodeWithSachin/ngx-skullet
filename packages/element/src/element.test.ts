import { forgetShapes } from "@ngx-skullet/core";
import { defineSkulletReveal, SkulletRevealElement } from "./index";

defineSkulletReveal();

const LOREM =
  "Skeletons should take exactly the space of the content they stand in for, so nothing moves.";
const bars = (el: Element) =>
  el.querySelector("[data-sk-layer]")?.shadowRoot?.querySelectorAll(".b").length ?? 0;
const frames = (n = 2) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve());
    step();
  });
const revealed = (el: Element) =>
  new Promise<void>((resolve) => el.addEventListener("revealed", () => resolve(), { once: true }));

function mount(html: string): SkulletRevealElement {
  const stage = document.createElement("div");
  stage.style.cssText = "width:320px;font:16px/1.5 Arial,Helvetica,sans-serif";
  stage.innerHTML = html;
  document.body.append(stage);
  return stage.querySelector("skullet-reveal")!;
}

describe("<skullet-reveal>", () => {
  afterEach(() => {
    document.body.replaceChildren();
    forgetShapes();
  });

  it("upgrades, hides its content and paints a skeleton while loading", () => {
    const el = mount(
      `<skullet-reveal loading label="Loading card"><h3>Title</h3><p>${LOREM}</p></skullet-reveal>`,
    );
    expect(el).toBeInstanceOf(SkulletRevealElement);
    expect(bars(el)).toBeGreaterThan(2);
    expect(getComputedStyle(el.querySelector("p")!).visibility).toBe("hidden");
    expect(el.getAttribute("aria-busy")).toBe("true");
    expect(el.getAttribute("aria-label")).toBe("Loading card");
    expect(el.inert).toBe(true);
  });

  it("does nothing until asked", () => {
    const el = mount(`<skullet-reveal><p>Ready</p></skullet-reveal>`);
    expect(el.querySelector("[data-sk-layer]")).toBeNull();
    expect(getComputedStyle(el.querySelector("p")!).visibility).toBe("visible");
  });

  it("reveals when loading is removed, fires revealed once, and cleans up", async () => {
    const el = mount(`<skullet-reveal loading reveal="together"><p>${LOREM}</p></skullet-reveal>`);
    let count = 0;
    el.addEventListener("revealed", () => count++);
    const done = revealed(el);
    el.querySelector("p")!.textContent = "Real content";
    el.removeAttribute("loading");
    await done;
    await frames();

    expect(count).toBe(1);
    expect(bars(el)).toBe(0);
    expect(getComputedStyle(el.querySelector("p")!).visibility).toBe("visible");
    expect(el.hasAttribute("aria-busy")).toBe(false);
    expect(el.hasAttribute("aria-label")).toBe(false);
    expect(el.inert).toBe(false);
  });

  it("is driven by the loading property too, and can load again", async () => {
    const el = mount(`<skullet-reveal><p>${LOREM}</p></skullet-reveal>`);
    el.loading = true;
    expect(el.hasAttribute("loading")).toBe(true);
    expect(bars(el)).toBeGreaterThan(1);

    const first = revealed(el);
    el.loading = false;
    await first;
    expect(bars(el)).toBe(0);

    el.loading = true;
    expect(bars(el)).toBeGreaterThan(1);
  });

  it("repaints when content arrives after the element was upgraded", async () => {
    const el = mount(`<skullet-reveal loading></skullet-reveal>`);
    expect(bars(el)).toBe(0);
    el.insertAdjacentHTML("afterbegin", `<p>${LOREM}</p>`);
    await frames(4);
    expect(bars(el)).toBeGreaterThan(1);
  });

  it("applies mode and animation, and remembers its shape under key", async () => {
    const el = mount(
      `<skullet-reveal loading key="el-card" mode="dark" animation="pulse" reveal="together"><p>${LOREM}</p></skullet-reveal>`,
    );
    const layer = el.querySelector("[data-sk-layer]")!;
    expect(layer.getAttribute("data-sk-mode")).toBe("dark");
    expect(layer.getAttribute("data-sk-anim")).toBe("pulse");
    const done = revealed(el);
    el.loading = false;
    await done;
    expect(localStorage.getItem("ngx-skullet:el-card")).not.toBeNull();
  });

  it("puts everything back when removed from the page", () => {
    const el = mount(`<skullet-reveal loading><p>${LOREM}</p></skullet-reveal>`);
    const p = el.querySelector("p")!;
    const parent = el.parentElement!;
    el.remove();
    expect(el.querySelector("[data-sk-layer]")).toBeNull();
    expect(el.hasAttribute("aria-busy")).toBe(false);
    parent.append(el);
    expect(bars(el)).toBeGreaterThan(1);
    expect(getComputedStyle(p).visibility).toBe("hidden");
  });
});
