import { afterEach, describe, expect, it } from "vitest";
import { cleanup, lineCount, LOREM, mount, PIXEL } from "../test/fixture";
import { measure } from "./measure";

afterEach(cleanup);

/** Sub-pixel layout differs per engine; geometry is asserted within one pixel. */
const PX = 1;
const near = (actual: number, expected: number) =>
  expect(Math.abs(actual - expected), `${actual} vs ${expected}`).toBeLessThanOrEqual(PX);

describe("measure: text", () => {
  it("returns one bar for a single line", () => {
    const { content } = mount(`<p style="margin:0">Hello world</p>`);
    const shapes = measure(content);
    expect(shapes).toHaveLength(1);
    expect(shapes[0]!.kind).toBe("text");
    expect(shapes[0]!.radius).toBeUndefined();
  });

  it("returns one bar per rendered line of a wrapped paragraph", () => {
    const { content } = mount(`<p style="margin:0">${LOREM}</p>`, 240);
    const p = content.querySelector("p")!;
    const lines = lineCount(p);
    expect(lines).toBeGreaterThan(3);
    const shapes = measure(content);
    expect(shapes).toHaveLength(lines);
    // Lines step down by exactly one line-height (24px) and stay inside the paragraph.
    shapes.forEach((shape, i) => {
      if (i > 0) near(shape.y - shapes[i - 1]!.y, 24);
      expect(shape.x).toBeGreaterThanOrEqual(-PX);
      expect(shape.x + shape.width).toBeLessThanOrEqual(240 + PX);
    });
  });

  it("re-measures to more lines when the container narrows", () => {
    const { stage, content } = mount(`<p style="margin:0">${LOREM}</p>`, 400);
    const wide = measure(content).length;
    stage.style.width = "160px";
    const narrow = measure(content).length;
    expect(narrow).toBeGreaterThan(wide);
    expect(narrow).toBe(lineCount(content.querySelector("p")!));
  });

  it("trims a bar to cap-height and baseline by default", () => {
    const { content } = mount(`<p style="margin:0;font-size:40px;line-height:60px">Hxg</p>`);
    const [bar] = measure(content);
    const [full] = measure(content, { text: { top: "ascender", bottom: "descender" } });
    // Arial cap-height is 0.716em: 28.6px at 40px.
    near(bar!.height, 40 * 0.716);
    expect(full!.height).toBeGreaterThan(bar!.height + 8);
    expect(bar!.y).toBeGreaterThan(full!.y);
    expect(bar!.y + bar!.height).toBeLessThan(full!.y + full!.height);
    // The bar sits inside the 60px line box.
    expect(bar!.y).toBeGreaterThan(0);
    expect(bar!.y + bar!.height).toBeLessThan(60);
  });

  it("x-height bars are shorter than cap-height bars", () => {
    const { content } = mount(`<p style="margin:0;font-size:40px">Hxg</p>`);
    const [cap] = measure(content);
    const [x] = measure(content, { text: { top: "x-height" } });
    expect(x!.height).toBeLessThan(cap!.height - 3);
    near(x!.y + x!.height, cap!.y + cap!.height);
  });

  it("joins inline fragments on one line into a single bar", () => {
    const { content } = mount(
      `<p style="margin:0">Hello <b>bold</b> and <em>soft</em> <a href="#">link</a></p>`,
    );
    expect(measure(content)).toHaveLength(1);
  });

  it("does not join words separated by a real gap", () => {
    const { content } = mount(
      `<p style="margin:0"><span>Left</span><span style="margin-left:24px">Right</span></p>`,
    );
    expect(measure(content)).toHaveLength(2);
  });

  it("does not widen a bar with trailing or leading whitespace", () => {
    const tight = mount(`<p style="margin:0"><span>Word</span></p>`).content;
    const loose = mount(
      `<p style="margin:0;white-space:pre"><span>Word</span><i> </i></p>`,
    ).content;
    near(measure(loose)[0]!.width, measure(tight)[0]!.width);
  });

  it("keeps separate blocks as separate bars", () => {
    const { content } = mount(`<h3 style="margin:0">Title</h3><p style="margin:0">Body</p>`);
    const shapes = measure(content);
    expect(shapes).toHaveLength(2);
    expect(shapes[1]!.y).toBeGreaterThan(shapes[0]!.y + shapes[0]!.height);
  });

  it("keeps flex siblings on one row as separate bars", () => {
    const { content } = mount(
      `<div style="display:flex;justify-content:space-between"><span>Left</span><span>Right</span></div>`,
    );
    const shapes = measure(content);
    expect(shapes).toHaveLength(2);
    near(shapes[1]!.x + shapes[1]!.width, 320);
  });

  it("right-aligns bars in right-to-left text", () => {
    const { content } = mount(`<p dir="rtl" style="margin:0">שלום עולם</p>`);
    const [bar] = measure(content);
    near(bar!.x + bar!.width, 320);
    expect(bar!.x).toBeGreaterThan(100);
  });

  it("measures content hidden with visibility:hidden", () => {
    const { content } = mount(`<p style="margin:0">Hidden but laid out</p>`);
    content.style.visibility = "hidden";
    expect(measure(content)).toHaveLength(1);
  });
});

describe("measure: blocks", () => {
  it("draws an image as one block with its own radius", () => {
    const { content } = mount(
      `<div style="padding:10px 0 0 20px"><img src="${PIXEL}" width="48" height="48" style="display:block;border-radius:50%"></div>`,
    );
    const shapes = measure(content);
    expect(shapes).toEqual([{ kind: "media", x: 20, y: 10, width: 48, height: 48, radius: "50%" }]);
  });

  it("draws form controls as blocks and does not walk into them", () => {
    const { content } = mount(
      `<button style="display:block;width:120px;height:36px;border-radius:8px;border:0">Save changes</button>` +
        `<input value="typed" style="display:block;box-sizing:border-box;width:200px;height:32px;margin:0">` +
        `<input type="hidden" value="x">`,
    );
    const shapes = measure(content);
    expect(shapes.map((s) => s.kind)).toEqual(["control", "control"]);
    expect(shapes[0]).toMatchObject({ x: 0, y: 0, width: 120, height: 36, radius: "8px" });
    expect(shapes[1]).toMatchObject({ x: 0, y: 36, width: 200, height: 32 });
  });

  it("draws an empty box that paints itself, and skips one that does not", () => {
    const { content } = mount(
      `<div style="width:40px;height:40px;background:#ccc;border-radius:4px 8px 4px 8px"></div>` +
        `<div style="width:40px;height:40px"></div>`,
    );
    const shapes = measure(content);
    expect(shapes).toEqual([
      { kind: "block", x: 0, y: 0, width: 40, height: 40, radius: "4px 8px 4px 8px" },
    ]);
  });

  it("honours data-sk-block and data-sk-ignore", () => {
    const { content } = mount(
      `<div data-sk-block style="height:50px"><p>inner text is not walked</p></div>` +
        `<p data-sk-ignore style="margin:0">ignored</p>` +
        `<p style="display:none">not rendered</p>`,
    );
    const shapes = measure(content);
    expect(shapes).toHaveLength(1);
    expect(shapes[0]).toMatchObject({ kind: "block", width: 320, height: 50 });
  });
});

describe("measure: coordinates", () => {
  it("measures relative to the origin element", () => {
    const { content, stage } = mount(
      `<div style="padding:12px 0 0 30px"><img src="${PIXEL}" width="20" height="20" style="display:block"></div>`,
    );
    expect(measure(content)[0]).toMatchObject({ x: 30, y: 12 });
    // The stage sits at (37, 53) in the page.
    expect(measure(content, { origin: document.body })[0]).toMatchObject({ x: 67, y: 65 });
    expect(measure(content, { origin: stage })[0]).toMatchObject({ x: 30, y: 12 });
  });

  it("is unaffected by page scroll", () => {
    const { content } = mount(`<img src="${PIXEL}" width="20" height="20" style="display:block">`);
    document.body.insertAdjacentHTML("beforeend", `<div style="height:3000px"></div>`);
    const before = measure(content);
    window.scrollTo(0, 400);
    expect(measure(content)).toEqual(before);
    window.scrollTo(0, 0);
  });

  it("returns nothing for a detached element", () => {
    const el = document.createElement("p");
    el.textContent = "detached";
    expect(measure(el)).toEqual([]);
  });
});
