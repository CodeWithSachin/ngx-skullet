import { cleanup, LOREM, mount } from "../test/fixture";
import { boot } from "./boot";
import { ATTR } from "./constants";
import { barCount } from "./layer";
import { rememberShapes } from "./memory";
import { Reveal } from "./reveal";

const ghost = (content: HTMLElement) => {
  content.setAttribute(ATTR.ghost, "");
  content.style.visibility = "hidden";
};

describe("boot", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("paints server-rendered ghosts and skips everything else", () => {
    const a = mount(`<p>${LOREM}</p>`);
    const b = mount(`<p>Already real content</p>`);
    ghost(a.content);

    expect(boot()).toBe(1);
    expect(barCount(a.layer)).toBeGreaterThan(1);
    expect(b.layer.shadowRoot).toBeNull();
  });

  it("applies mode, animation and theme", () => {
    const { stage, content, layer } = mount(`<p>One line</p>`);
    ghost(content);
    boot({ mode: "dark", animation: "pulse", theme: { base: "rgb(1, 2, 3)" } });

    expect(layer.getAttribute(ATTR.mode)).toBe("dark");
    expect(layer.getAttribute(ATTR.animation)).toBe("pulse");
    const bar = layer.shadowRoot!.querySelector(".b")!;
    expect(getComputedStyle(bar).backgroundColor).toBe("rgb(1, 2, 3)");
    expect(stage.style.getPropertyValue("--sk-base")).toBe("rgb(1, 2, 3)");
  });

  it("paints the remembered shape and reserves its height", () => {
    const { stage, content, layer } = mount(`<p>Short</p>`, 300);
    ghost(content);
    stage.setAttribute(ATTR.key, "card");
    rememberShapes("card", {
      width: 300,
      height: 400,
      shapes: [
        { kind: "block", x: 0, y: 0, width: 300, height: 200 },
        { kind: "text", x: 0, y: 220, width: 200, height: 12 },
        { kind: "text", x: 0, y: 250, width: 180, height: 12 },
      ],
    });

    boot();
    expect(barCount(layer)).toBe(3);
    expect(stage.getBoundingClientRect().height).toBe(400);
  });

  it("ignores a remembered shape from another width", () => {
    const { stage, content, layer } = mount(`<p>Short</p>`, 300);
    ghost(content);
    stage.setAttribute(ATTR.key, "card");
    rememberShapes("card", {
      width: 500,
      height: 400,
      shapes: [{ kind: "block", x: 0, y: 0, width: 500, height: 400 }],
    });

    boot();
    expect(barCount(layer)).toBe(1);
    expect(stage.style.minHeight).toBe("");
  });

  it("hands over to the engine without repainting or leaking min-height", async () => {
    const { stage, content, layer } = mount(`<p>${LOREM}</p>`, 300);
    ghost(content);
    stage.setAttribute(ATTR.key, "handover");
    rememberShapes("handover", {
      width: 300,
      height: 400,
      shapes: [{ kind: "block", x: 0, y: 0, width: 300, height: 400 }],
    });
    boot();
    const root = layer.shadowRoot!;
    const bar = root.querySelector(".b")!;

    const reveal = new Reveal(stage, {
      key: "handover",
      reveal: { order: "together", duration: 0 },
    });
    reveal.load();
    expect(layer.shadowRoot).toBe(root);
    expect(root.querySelector(".b")).toBe(bar);
    expect(root.adoptedStyleSheets.length).toBe(1);
    expect(layer.hasAttribute(ATTR.booted)).toBe(false);

    await reveal.show();
    expect(stage.style.minHeight).toBe("");
    expect(content.style.visibility).toBe("");
    reveal.destroy();
    expect(stage.style.minHeight).toBe("");
  });

  it("keeps going when one skeleton throws", () => {
    const a = mount(`<p>First</p>`);
    const b = mount(`<p>Second</p>`);
    ghost(a.content);
    ghost(b.content);
    a.layer.attachShadow = () => {
      throw new Error("nope");
    };
    expect(boot()).toBe(1);
    expect(barCount(b.layer)).toBe(1);
  });
});
