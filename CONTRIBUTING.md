# Contributing

## Setup

```bash
pnpm install
pnpm --filter @ngx-skullet/core exec playwright install chromium firefox webkit
pnpm build
```

## Workflow

1. Branch from `main`. `main` is protected: changes land through pull requests, and CI must pass.
2. Make the change with tests. Geometry is only meaningful in a real layout engine, so tests run in browsers; there is no jsdom.
3. Run `pnpm lint`, `pnpm format:check`, `pnpm typecheck` and `pnpm test`.
4. If the change affects a published package, run `pnpm changeset` and commit the file it creates. Pick `patch` for fixes, `minor` for features, `major` for breaking changes.
5. Open a pull request. Pull requests are squash-merged, so the PR title becomes the commit message: write it as an imperative sentence ("Add …", "Fix …").

## Layout

- `packages/core`: DOM-only engine. No framework imports.
- `packages/angular`: Angular adapter. It is built with the oldest Angular major that still receives security fixes (currently 21), in partial compilation mode, and must use only APIs that exist in Angular 19.0. The `ng19.0` matrix app is what proves the built package still compiles and runs on the floor of the peer range. Its tests run against the built package.
- `packages/element`: `<skullet-reveal>` custom element.
- `matrix/`: apps that install the packed tarballs. They are deliberately outside the pnpm workspace.

## Releasing

Merging to `main` makes the release workflow open or update a "Version Packages" pull request. Merging that pull request publishes to npm. Releases stay off until a maintainer sets the repository variable `RELEASE_ENABLED` to `true` and adds an `NPM_TOKEN` secret.

## Branch protection

The rules for `main` are kept in `.github/rulesets/protect-main.json`: pull requests only, the `check` and `versions` jobs must pass, linear history, no force pushes or deletion. GitHub only allows rulesets on public repositories or paid plans; apply them with:

```bash
gh api -X POST repos/CodeWithSachin/ngx-skullet/rulesets --input .github/rulesets/protect-main.json
```
