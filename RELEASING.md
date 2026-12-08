# Releasing

Versioning and publishing are automated with [Changesets](https://github.com/changesets/changesets) and the [Release workflow](.github/workflows/release.yml).

## How a release happens

1. **Each pull request describes its own bump.** Run `pnpm changeset`, pick the packages and the bump, and commit the file it writes to `.changeset/`.

   | Bump    | When                                                    |
   | ------- | ------------------------------------------------------- |
   | `patch` | Bug fix, no API change                                  |
   | `minor` | New feature, existing code keeps working                |
   | `major` | Something existing code relies on changes or is removed |

   Changes that do not affect a published package (docs, CI, the site, tests) need no changeset.

2. **A "Version Packages" pull request appears.** After a push to `main` with pending changesets, the workflow opens or updates it. It contains the new version numbers, the updated `CHANGELOG.md` files, and removes the changeset files. Review it like any other pull request.

3. **Merging it publishes.** The workflow then builds, publishes every package whose version is not on npm yet (with provenance), tags the commit and creates GitHub releases.

`@ngx-skullet/angular` and `@ngx-skullet/element` depend on `@ngx-skullet/core`, so a core release also bumps them.

## One-time setup

The Release job is skipped until all of this is done.

1. **npm scope.** Create the organisation `ngx-skullet` on npmjs.com (free for public packages). The `@ngx-skullet/*` names cannot be published without it.
2. **npm token.** On npmjs.com create a granular access token with read and write access to the `@ngx-skullet` scope, and allow it to bypass two-factor authentication for publishing if your account requires 2FA. Save it as the repository secret `NPM_TOKEN`.
3. **Turn releases on.** Set the repository variable `RELEASE_ENABLED` to `true`.
4. **Optional, recommended: `RELEASE_TOKEN`.** GitHub does not start workflows for pull requests opened with the default Actions token, so the required checks never run on "Version Packages" and the branch rules block the merge. Either:
   - add a fine-grained personal access token for this repository (Contents: read and write, Pull requests: read and write) as the secret `RELEASE_TOKEN`, or
   - close and reopen each "Version Packages" pull request by hand, which starts its checks.

```bash
gh secret set NPM_TOKEN
gh secret set RELEASE_TOKEN
gh variable set RELEASE_ENABLED --body true
```

`gh secret set` prompts for the value, so it never appears in your shell history.

## Prereleases

To publish release candidates under the `next` tag:

```bash
pnpm changeset pre enter next   # commit the .changeset/pre.json it creates
# …merge changes as usual; versions become 1.1.0-next.0, 1.1.0-next.1, …
pnpm changeset pre exit         # commit; the next Version Packages is the stable release
```

## If a publish fails

Nothing needs undoing: the versions are already committed. Fix the cause (usually the token), then run the Release workflow again from the Actions tab ("Run workflow"). It publishes only what is still missing from npm.

## Checking locally what would be published

```bash
pnpm build
pnpm --filter "./packages/*" exec pnpm pack --dry-run
```
