# ngx-skullet

Skeleton loaders for Angular that are measured from your real markup, so they take exactly the space of the content they stand in for and nothing moves when the data arrives.

**[Documentation and live demos](https://codewithsachin.github.io/ngx-skullet/)**

> Pre-release. Nothing is published to npm yet.

```html
<sk-skeleton [data]="user()" [sample]="sampleUser" key="profile" label="Loading profile">
  <ng-template [skContent]="user()" let-user>
    <h2>{{ user.name }}</h2>
    <p>{{ user.bio }}</p>
  </ng-template>
</sk-skeleton>
```

While `user()` is empty, the template is rendered with `sampleUser`, hidden, and measured; the skeleton is painted over it. When data arrives the same view is updated in place and fades in.

## Packages

| Package                                    | What it is                                                                              |
| ------------------------------------------ | --------------------------------------------------------------------------------------- |
| [`@ngx-skullet/angular`](packages/angular) | Components and directives for Angular 19 to 23, plus `@ngx-skullet/angular/ssr`         |
| [`@ngx-skullet/element`](packages/element) | `<skullet-reveal>` custom element, for Angular 16 and older, AngularJS, or no framework |
| [`@ngx-skullet/core`](packages/core)       | The framework-free engine the other two are built on                                    |

## Development

Requires Node 22.22 or newer (see `.nvmrc`) and pnpm 11.

```bash
pnpm install
pnpm build        # all packages
pnpm test         # browser tests (Chromium, Firefox, WebKit)
pnpm matrix       # build and smoke-test apps on Angular 19–22, 16 and AngularJS
pnpm lint && pnpm format:check && pnpm typecheck
```

The docs site lives in `site/` and uses the built packages: `pnpm build`, then `pnpm --dir site install` and `pnpm --dir site start`.

`SK_BROWSERS=chromium,webkit pnpm test` limits the browsers used. See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow.

## Credits

The idea and behaviour follow [Skullet](https://github.com/lochie/skullet) by Lochie Axon (MIT). The engine here is an independent implementation; see [NOTICE](NOTICE).

## License

[MIT](LICENSE)
