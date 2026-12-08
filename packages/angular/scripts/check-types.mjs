// Proves template typing against the BUILT package with Angular's strict
// template checker: the good fixture must compile, each bad one must not.
import { spawnSync } from "node:child_process";

const cases = [
  ["good", true],
  ["bad-component", false],
  ["bad-directive", false],
  ["bad-sample", false],
  ["bad-component-sample", false],
];

let failed = false;
for (const [name, shouldCompile] of cases) {
  const run = spawnSync("ngc", ["-p", `test/typed/tsconfig.${name}.json`], { encoding: "utf8" });
  const compiled = run.status === 0;
  const ok = compiled === shouldCompile;
  const firstError = (run.stdout + run.stderr).split("\n").find((l) => l.includes("error")) ?? "";
  console.log(
    `${ok ? "ok  " : "FAIL"} ${name}: ${compiled ? "compiled" : "rejected"} ${firstError}`,
  );
  if (!ok) {
    failed = true;
    console.log(run.stdout + run.stderr);
  }
}
process.exit(failed ? 1 : 0);
