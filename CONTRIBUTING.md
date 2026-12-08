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
- `packages/angular`: Angular adapter, built with the oldest supported Angular major (the latest 19.x patch) so one build serves every supported major. The `ng19.0` matrix app proves it still runs on 19.0 itself. Its tests run against the built package.
- `packages/element`: `<skullet-reveal>` custom element.
- `matrix/`: apps that install the packed tarballs. They are deliberately outside the pnpm workspace.

## Releasing

Merging to `main` makes the release workflow open or update a "Version Packages" pull request. Merging that pull request publishes to npm. Releases stay off until a maintainer sets the repository variable `RELEASE_ENABLED` to `true` and adds an `NPM_TOKEN` secret.

## Branch protection

The rules for `main` are kept in `.github/rulesets/protect-main.json`: pull requests only, the `check` and `versions` jobs must pass, linear history, no force pushes or deletion. GitHub only allows rulesets on public repositories or paid plans; apply them with:

```bash
gh api -X POST repos/CodeWithSachin/ngx-skullet/rulesets --input .github/rulesets/protect-main.json
```
