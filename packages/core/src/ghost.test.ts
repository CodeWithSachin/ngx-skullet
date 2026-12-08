import { afterEach, describe, expect, it } from "vitest";
import { cleanup, frames, LOREM, mount } from "../test/fixture";
import { hideContent, isGhost, showContent, watchGhost } from "./ghost";

afterEach(cleanup);

describe("ghost", () => {
  it("hides content from sight, input and assistive technology, keeping its size", () => {
    const { content } = mount(`<p style="margin:0">${LOREM}</p><button>Go</button>`);
    const height = content.getBoundingClientRect().height;
    hideContent(content);
    expect(getComputedStyle(content).visibility).toBe("hidden");
    expect(content.inert).toBe(true);
    expect(content.getAttribute("aria-hidden")).toBe("true");
    expect(content.getBoundingClientRect().height).toBe(height);
    expect(isGhost(content)).toBe(true);
    content.querySelector("button")!.focus();
    expect(document.activeElement).not.toBe(content.querySelector("button"));
  });

  it("restores exactly what was there before, even after hiding twice", () => {
    const { content } = mount("<p>x</p>");
    content.style.visibility = "inherit";
    content.setAttribute("aria-hidden", "false");
    hideContent(content);
    hideContent(content);
    showContent(content);
    expect(content.style.visibility).toBe("inherit");
    expect(content.getAttribute("aria-hidden")).toBe("false");
    expect(content.inert).toBe(false);
    expect(isGhost(content)).toBe(false);

    const plain = mount("<p>x</p>").content;
    hideContent(plain);
    showContent(plain);
    expect(plain.hasAttribute("aria-hidden")).toBe(false);
    expect(plain.getAttribute("style") ?? "").not.toContain("visibility");
  });

  it("fully reveals a ghost the server rendered already hidden", () => {
    const { content } = mount("<p>x</p>");
    content.setAttribute("data-sk-ghost", "");
    content.setAttribute("style", "visibility:hidden");
    content.setAttribute("inert", "");
    content.setAttribute("aria-hidden", "true");
    hideContent(content);
    showContent(content);
    expect(getComputedStyle(content).visibility).toBe("visible");
    expect(content.inert).toBe(false);
    expect(content.hasAttribute("aria-hidden")).toBe(false);
    expect(content.hasAttribute("data-sk-ghost")).toBe(false);
  });

  it("reports a resize once per frame, and not the initial observation", async () => {
    const { content, stage } = mount(`<p style="margin:0">${LOREM}</p>`);
    let calls = 0;
    const stop = watchGhost(content, () => calls++);
    await frames(3);
    expect(calls).toBe(0);
    stage.style.width = "200px";
    stage.style.width = "180px";
    await frames(3);
    expect(calls).toBe(1);
    stop();
    stage.style.width = "260px";
    await frames(3);
    expect(calls).toBe(1);
  });
});
