import { afterEach, describe, expect, it } from "vitest";
import { forgetShapes, recallShapes, rememberShapes } from "./memory";
import type { Shape } from "./shapes";

afterEach(() => localStorage.clear());

const SHAPES: Shape[] = [
  { kind: "text", x: 10.24, y: 20.26, width: 100.1, height: 12 },
  { kind: "media", x: 0, y: 40, width: 48, height: 48, radius: "50%" },
];

describe("memory", () => {
  it("round-trips shapes, rounded to half pixels", () => {
    rememberShapes("profile", { width: 320.2, height: 96, shapes: SHAPES });
    expect(recallShapes("profile")).toEqual({
      width: 320,
      height: 96,
      shapes: [
        { kind: "text", x: 10, y: 20.5, width: 100, height: 12 },
        { kind: "media", x: 0, y: 40, width: 48, height: 48, radius: "50%" },
      ],
    });
  });

  it("stores layout only", () => {
    rememberShapes("profile", { width: 320, height: 96, shapes: SHAPES });
    expect(localStorage.getItem("ngx-skullet:profile")).toBe(
      '{"v":1,"w":320,"h":96,"s":[[0,10,20.5,100,12],[1,0,40,48,48,"50%"]]}',
    );
  });

  it("returns null for a missing, corrupt or other-version entry", () => {
    expect(recallShapes("nope")).toBeNull();
    localStorage.setItem("ngx-skullet:bad", "{not json");
    expect(recallShapes("bad")).toBeNull();
    localStorage.setItem("ngx-skullet:old", '{"v":0,"w":1,"h":1,"s":[]}');
    expect(recallShapes("old")).toBeNull();
    localStorage.setItem("ngx-skullet:odd", '{"v":1,"w":1,"h":1,"s":[[9,0,0,1,1]]}');
    expect(recallShapes("odd")).toBeNull();
    localStorage.setItem("ngx-skullet:nan", '{"v":1,"w":1,"h":1,"s":[[0,"x",0,1,1]]}');
    expect(recallShapes("nan")).toBeNull();
  });

  it("forgets one key or every key, and nothing that is not its own", () => {
    localStorage.setItem("someone-else", "keep");
    rememberShapes("a", { width: 1, height: 1, shapes: [] });
    rememberShapes("b", { width: 1, height: 1, shapes: [] });
    forgetShapes("a");
    expect(recallShapes("a")).toBeNull();
    expect(recallShapes("b")).not.toBeNull();
    forgetShapes();
    expect(recallShapes("b")).toBeNull();
    expect(localStorage.getItem("someone-else")).toBe("keep");
  });
});
