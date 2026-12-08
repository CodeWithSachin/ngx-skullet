import { cleanup, frames, LOREM, mount } from "../test/fixture";
import { debugSkeletons } from "./debug";
import { Reveal } from "./reveal";

describe("debugSkeletons", () => {
  afterEach(cleanup);

  it("shows the ghost under outlined bars, for existing and later skeletons, and undoes it all", async () => {
    const first = mount(`<p>${LOREM}</p>`);
    const a = new Reveal(first.stage);
    a.load();
    const sheetsBefore = first.layer.shadowRoot!.adoptedStyleSheets.length;
    expect(getComputedStyle(first.content).visibility).toBe("hidden");

    const debug = debugSkeletons();
    expect(getComputedStyle(first.content).visibility).toBe("visible");
    const bar = first.layer.shadowRoot!.querySelector(".b")!;
    expect(getComputedStyle(bar).outlineStyle).toBe("solid");

    // A skeleton created after debugging started, whose container is its own content.
    const stage = document.createElement("section");
    stage.innerHTML = `<p>${LOREM}</p>`;
    document.body.append(stage);
    const b = new Reveal(stage);
    b.load();
    await frames(3);
    expect(getComputedStyle(stage).visibility).toBe("visible");
    const laterBar = stage.querySelector("[data-sk-layer]")!.shadowRoot!.querySelector(".b")!;
    expect(getComputedStyle(laterBar).outlineStyle).toBe("solid");

    debug.stop();
    expect(getComputedStyle(first.content).visibility).toBe("hidden");
    expect(getComputedStyle(stage).visibility).toBe("hidden");
    expect(getComputedStyle(bar).outlineStyle).toBe("none");
    expect(first.layer.shadowRoot!.adoptedStyleSheets).toHaveLength(sheetsBefore);
    expect(document.adoptedStyleSheets).toHaveLength(0);
    a.destroy();
    b.destroy();
  });
});
