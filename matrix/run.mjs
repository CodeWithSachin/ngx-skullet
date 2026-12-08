// Version matrix: builds a small app for each supported framework version from
// the packed tarballs (never from workspace source) and smoke-tests it in a
// real browser.
//
//   pnpm build && node matrix/run.mjs            every target
//   node matrix/run.mjs ng19 angularjs           only these
//   node matrix/run.mjs ng-next                  prereleases of the next major
//
// Apps are generated into matrix/.work/<target> and installed without a
// lockfile, so each run tests the newest patch release of every major.
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const tarballs = join(here, "tarballs");
const work = join(here, ".work");

const TARGETS = {
  // Angular adapter. 19 and 20 run with zone.js, 21 and 22 zoneless.
  // The floor of the peer range, pinned. The adapter is built with a newer
  // Angular (the oldest one still getting security fixes), so this app is what
  // proves the published build still compiles and runs on 19.0 itself.
  "ng19.0": { kind: "angular", angular: "~19.0.0", typescript: "~5.6.0", zone: true },
  ng19: { kind: "angular", angular: "^19.0.0", typescript: "~5.8.0", zone: true },
  ng20: { kind: "angular", angular: "^20.0.0", typescript: "~5.9.0", zone: true },
  ng21: { kind: "angular", angular: "^21.0.0", typescript: "~5.9.0", zone: false },
  ng22: { kind: "angular", angular: "^22.0.0", typescript: "~6.0.0", zone: false },
  // The next major's prereleases. Not part of the default run: it is allowed to break.
  "ng-next": { kind: "angular", angular: "next", typescript: "~6.0.0", zone: false, optIn: true },
  // Web component, for versions the adapter does not support.
  "ng16-element": { kind: "angular-element", angular: "^16.2.0", typescript: "~5.1.0" },
  angularjs: { kind: "angularjs" },
};

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });

function write(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(
      path,
      typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
    );
  }
}

// ---------------------------------------------------------------- tarballs

function pack() {
  mkdirSync(tarballs, { recursive: true });
  const sources = {
    core: join(root, "packages/core"),
    angular: join(root, "packages/angular/dist"),
    element: join(root, "packages/element"),
  };
  for (const [name, dir] of Object.entries(sources)) {
    const built = name === "angular" ? dir : join(dir, "dist");
    if (!existsSync(built)) throw new Error(`${name} is not built: run "pnpm build" first`);
    // A fixed file name, so nothing here changes when the packages are versioned.
    run("pnpm", ["pack", "--out", join(tarballs, `ngx-skullet-${name}.tgz`)], dir);
  }
}

const tarball = (name) => `file:${join(tarballs, `ngx-skullet-${name}.tgz`)}`;

/** Each app is its own pnpm workspace root, so nothing resolves from the repository. */
const workspaceFile = `packages:
  - '.'

allowBuilds:
  '@parcel/watcher': false
  esbuild: false
  lmdb: false
  msgpackr-extract: false
  nice-napi: false
  core-js: false

# Until the packages are published, their dependency on the engine must also
# resolve to the local tarball.
overrides:
  '@ngx-skullet/core': '${tarball("core")}'
`;

// ---------------------------------------------------------------- app sources

const USER = `{ name: 'Ada Lovelace', bio: 'Wrote the first published algorithm intended for a machine.' }`;
const SAMPLE = `{ name: 'Sample Person', bio: 'Sample text about as long as a real biography, so the skeleton has the right lines.' }`;

function angularApp(target) {
  const zoneless =
    "provideZonelessChangeDetection"; /* stable since Angular 20; 19 only has the experimental name */
  return {
    "pnpm-workspace.yaml": workspaceFile,
    "package.json": {
      name: "matrix-app",
      private: true,
      dependencies: {
        "@angular/common": target.angular,
        "@angular/compiler": target.angular,
        "@angular/core": target.angular,
        "@angular/platform-browser": target.angular,
        "@ngx-skullet/angular": tarball("angular"),
        "@ngx-skullet/core": tarball("core"),
        rxjs: "~7.8.0",
        tslib: "^2.3.0",
        ...(target.zone && { "zone.js": "~0.15.0" }),
      },
      devDependencies: {
        "@angular/build": target.angular,
        "@angular/cli": target.angular,
        "@angular/compiler-cli": target.angular,
        typescript: target.typescript,
      },
    },
    "angular.json": {
      version: 1,
      cli: { analytics: false },
      projects: {
        app: {
          projectType: "application",
          root: "",
          sourceRoot: "src",
          architect: {
            build: {
              builder: "@angular/build:application",
              options: {
                browser: "src/main.ts",
                index: "src/index.html",
                tsConfig: "tsconfig.json",
                outputPath: "dist/app",
                polyfills: target.zone ? ["zone.js"] : [],
              },
            },
          },
        },
      },
    },
    "tsconfig.json": {
      compilerOptions: {
        strict: true,
        skipLibCheck: true,
        isolatedModules: true,
        experimentalDecorators: true,
        importHelpers: true,
        target: "ES2022",
        module: "ES2022",
        moduleResolution: "bundler",
        lib: ["ES2022", "dom"],
        types: [],
      },
      // Strict templates make the build itself a check of the published typings.
      angularCompilerOptions: { strictTemplates: true, strictInjectionParameters: true },
      files: ["src/main.ts"],
    },
    "src/index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>matrix</title>
    <base href="/" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>
`,
    "src/main.ts": `import { ${target.zone ? "provideZoneChangeDetection" : zoneless} } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideSkullet } from '@ngx-skullet/angular';
import { App } from './app';

bootstrapApplication(App, {
  providers: [${target.zone ? "provideZoneChangeDetection({ eventCoalescing: true })" : `${zoneless}()`}, provideSkullet({ reveal: 'together' })],
}).catch((err) => console.error(err));
`,
    "src/app.ts": `import { Component, signal } from '@angular/core';
import { RevealDirective, SkContent, SkeletonComponent, SkeletonDirective } from '@ngx-skullet/angular';

interface User {
  name: string;
  bio: string;
}

@Component({
  selector: 'app-root',
  imports: [SkeletonComponent, SkContent, SkeletonDirective, RevealDirective],
  template: \`
    <main style="font: 16px/1.5 Arial, sans-serif; width: 420px">
      <button id="load" type="button" (click)="load()">Load</button>

      <sk-skeleton [data]="user()" [sample]="sample" key="matrix" label="Loading profile" (revealed)="done()">
        <ng-template [skContent]="user()" let-u>
          <article>
            <h2 id="name">{{ u.name }}</h2>
            <p>{{ u.bio }}</p>
          </article>
        </ng-template>
      </sk-skeleton>

      <p *skSkeleton="user(); sample: sample; let u">{{ u.name.toUpperCase() }} wrote it.</p>

      <section [skReveal]="user() === null" skRevealLabel="Loading notes" (revealed)="done()">
        <p>Markup that was already on the page, skeletonized in place.</p>
      </section>

      <output id="reveals">{{ reveals() }}</output>
    </main>
  \`,
})
export class App {
  readonly user = signal<User | null>(null);
  readonly reveals = signal(0);
  readonly sample: User = ${SAMPLE};

  load(): void {
    // Asynchronous on purpose: in the zone-based apps this is what exercises zone.js.
    setTimeout(() => this.user.set(${USER}), 50);
  }

  done(): void {
    this.reveals.update((n) => n + 1);
  }
}
`,
  };
}

function angularElementApp(target) {
  return {
    "pnpm-workspace.yaml": workspaceFile,
    "package.json": {
      name: "matrix-app",
      private: true,
      dependencies: {
        "@angular/common": target.angular,
        "@angular/compiler": target.angular,
        "@angular/core": target.angular,
        "@angular/platform-browser": target.angular,
        "@angular/platform-browser-dynamic": target.angular,
        "@ngx-skullet/element": tarball("element"),
        rxjs: "~7.8.0",
        tslib: "^2.3.0",
        "zone.js": "~0.13.0",
      },
      devDependencies: {
        "@angular-devkit/build-angular": target.angular,
        "@angular/cli": target.angular,
        "@angular/compiler-cli": target.angular,
        typescript: target.typescript,
      },
    },
    "angular.json": {
      version: 1,
      cli: { analytics: false },
      projects: {
        app: {
          projectType: "application",
          root: "",
          sourceRoot: "src",
          architect: {
            build: {
              builder: "@angular-devkit/build-angular:browser",
              options: {
                main: "src/main.ts",
                index: "src/index.html",
                tsConfig: "tsconfig.json",
                outputPath: "dist/app/browser",
                polyfills: ["zone.js"],
              },
            },
          },
        },
      },
    },
    "tsconfig.json": {
      compilerOptions: {
        strict: true,
        skipLibCheck: true,
        experimentalDecorators: true,
        importHelpers: true,
        target: "ES2022",
        module: "ES2022",
        moduleResolution: "node",
        useDefineForClassFields: false,
        lib: ["ES2022", "dom"],
        types: [],
      },
      angularCompilerOptions: { strictTemplates: true },
      files: ["src/main.ts"],
    },
    "src/index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>matrix</title>
    <base href="/" />
  </head>
  <body>
    <app-root></app-root>
  </body>
</html>
`,
    // An NgModule app, as most Angular 16 code bases still are.
    "src/main.ts": `import '@ngx-skullet/element/register';
import { Component, CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

@Component({
  selector: 'app-root',
  template: \`
    <main style="font: 16px/1.5 Arial, sans-serif; width: 420px">
      <button id="load" type="button" (click)="load()">Load</button>
      <skullet-reveal [attr.loading]="user === sample ? '' : null" label="Loading profile" reveal="together" (revealed)="reveals = reveals + 1">
        <article>
          <h2 id="name">{{ user.name }}</h2>
          <p>{{ user.bio }}</p>
        </article>
      </skullet-reveal>
      <output id="reveals">{{ reveals }}</output>
    </main>
  \`,
})
export class AppComponent {
  readonly sample = ${SAMPLE};
  user = this.sample;
  reveals = 0;

  load(): void {
    setTimeout(() => (this.user = ${USER}), 50);
  }
}

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  bootstrap: [AppComponent],
})
export class AppModule {}

platformBrowserDynamic()
  .bootstrapModule(AppModule)
  .catch((err) => console.error(err));
`,
  };
}

function angularJsApp() {
  return {
    "pnpm-workspace.yaml": workspaceFile,
    "package.json": {
      name: "matrix-app",
      private: true,
      dependencies: { angular: "1.8.3", "@ngx-skullet/element": tarball("element") },
    },
    // No build step: two classic scripts, as an AngularJS page would load them.
    "index.html": `<!doctype html>
<html lang="en" ng-app="matrix">
  <head>
    <meta charset="utf-8" />
    <title>matrix</title>
  </head>
  <body ng-controller="Main as vm">
    <main style="font: 16px/1.5 Arial, sans-serif; width: 420px">
      <button id="load" type="button" ng-click="vm.load()">Load</button>
      <skullet-reveal ng-attr-loading="{{ vm.loading ? '' : undefined }}" label="Loading profile" reveal="together">
        <article>
          <h2 id="name">{{ vm.user.name }}</h2>
          <p>{{ vm.user.bio }}</p>
        </article>
      </skullet-reveal>
      <output id="reveals">{{ vm.reveals }}</output>
    </main>
    <script src="node_modules/angular/angular.min.js"></script>
    <script src="node_modules/@ngx-skullet/element/dist/skullet-reveal.js"></script>
    <script>
      angular.module('matrix', []).controller('Main', function ($timeout, $element, $scope) {
        var vm = this;
        vm.user = ${SAMPLE};
        vm.loading = true;
        vm.reveals = 0;
        vm.load = function () {
          $timeout(function () {
            vm.user = ${USER};
            vm.loading = false;
          }, 50);
        };
        $element[0].querySelector('skullet-reveal').addEventListener('revealed', function () {
          $scope.$apply(function () {
            vm.reveals++;
          });
        });
      });
    </script>
  </body>
</html>
`,
  };
}

// ---------------------------------------------------------------- serve + smoke

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
};

function serve(dir) {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let file = join(dir, path);
    if (!file.startsWith(dir) || !existsSync(file) || statSync(file).isDirectory()) {
      file = join(dir, "index.html");
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

/** What the page looks like to a user, read from the DOM. Runs in the browser. */
function snapshot() {
  const layers = [...document.querySelectorAll("[data-sk-layer]")];
  const name = document.querySelector("#name");
  return {
    busy: document.querySelectorAll('[aria-busy="true"]').length,
    painted: layers.filter((l) => l.shadowRoot?.querySelector(".b")).length,
    name: name?.textContent?.trim(),
    nameVisible: name ? getComputedStyle(name).visibility === "visible" : false,
    reveals: document.querySelector("#reveals")?.textContent?.trim(),
  };
}

async function smoke(browser, url, skeletons, events) {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const problems = [];
  const expect = (label, actual, wanted) => {
    if (actual !== wanted) problems.push(`${label}: expected ${wanted}, got ${actual}`);
  };
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelector('[aria-busy="true"]'), null, {
      timeout: 5000,
    });
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    );

    const before = await page.evaluate(snapshot);
    expect("loading: skeletons marked busy", before.busy, skeletons);
    expect("loading: skeletons painted", before.painted, skeletons);
    expect("loading: sample content hidden", before.nameVisible, false);

    await page.click("#load");
    await page
      .waitForFunction(
        ([n, total]) =>
          document.querySelector("#reveals")?.textContent?.trim() === String(n) &&
          [...document.querySelectorAll("[data-sk-layer]")].length === total &&
          !document.querySelector('[aria-busy="true"]'),
        [events, skeletons],
        { timeout: 5000 },
      )
      .catch(() => {});
    // Let the last fade finish and its bars be cleared.
    await page.waitForTimeout(600);

    const after = await page.evaluate(snapshot);
    expect("revealed: events", after.reveals, String(events));
    expect("revealed: still busy", after.busy, 0);
    expect("revealed: bars left", after.painted, 0);
    expect("revealed: real name", after.name, "Ada Lovelace");
    expect("revealed: content visible", after.nameVisible, true);
    for (const error of errors) problems.push(`console: ${error}`);
  } catch (error) {
    problems.push(String(error));
  } finally {
    await page.close();
  }
  return problems;
}

// ---------------------------------------------------------------- main

const wanted = process.argv.slice(2);
const unknown = wanted.filter((name) => !TARGETS[name]);
if (unknown.length) {
  console.error(`unknown target: ${unknown.join(", ")}. Known: ${Object.keys(TARGETS).join(", ")}`);
  process.exit(2);
}
const names = wanted.length ? wanted : Object.keys(TARGETS).filter((name) => !TARGETS[name].optIn);

pack();
const browser = await chromium.launch();
const results = [];

for (const name of names) {
  const target = TARGETS[name];
  const dir = join(work, name);
  const started = Date.now();
  let problems = [];
  let version = "";
  try {
    rmSync(join(dir, "src"), { recursive: true, force: true });
    rmSync(join(dir, "dist"), { recursive: true, force: true });
    // A stale lockfile would pin last run's tarball hashes and framework patch versions.
    rmSync(join(dir, "pnpm-lock.yaml"), { force: true });
    const files =
      target.kind === "angular"
        ? angularApp(target)
        : target.kind === "angular-element"
          ? angularElementApp(target)
          : angularJsApp();
    write(dir, files);
    run("pnpm", ["install", "--no-frozen-lockfile"], dir);

    let site = dir;
    if (target.kind === "angularjs") {
      version = JSON.parse(
        run("node", ["-p", "JSON.stringify(require('angular/package.json').version)"], dir),
      );
    } else {
      version = JSON.parse(
        run("node", ["-p", "JSON.stringify(require('@angular/core/package.json').version)"], dir),
      );
      run("pnpm", ["exec", "ng", "build"], dir);
      site = join(dir, "dist/app/browser");
    }
    const server = await serve(site);
    try {
      // The Angular app shows three skeletons; its structural one has no (revealed) output.
      const [skeletons, events] = target.kind === "angular" ? [3, 2] : [1, 1];
      problems = await smoke(
        browser,
        `http://127.0.0.1:${server.address().port}/`,
        skeletons,
        events,
      );
    } finally {
      server.close();
    }
  } catch (error) {
    const output = `${error.stdout ?? ""}${error.stderr ?? ""}`.trim();
    problems = [output ? output.split("\n").slice(-25).join("\n") : String(error)];
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(0);
  results.push({ name, version, problems });
  console.log(
    `${problems.length ? "FAIL" : "ok  "}  ${name.padEnd(13)} ${version.padEnd(9)} ${seconds}s`,
  );
  for (const problem of problems) console.log(`      ${problem.replaceAll("\n", "\n      ")}`);
}

await browser.close();
process.exit(results.some((r) => r.problems.length) ? 1 : 0);
