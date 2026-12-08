# @ngx-skullet/angular

Skeleton loaders for Angular that are measured from your real markup, so they take exactly the space of the content they stand in for and nothing moves when the data arrives.

Angular 19 and later, zoneless or with zone.js. Works with server rendering and hydration.

**[Documentation and live demos](https://codewithsachin.github.io/ngx-skullet/)**

```bash
pnpm add @ngx-skullet/angular
```

## Use

```ts
import { Component, signal } from "@angular/core";
import { SkContent, SkeletonComponent } from "@ngx-skullet/angular";

@Component({
  selector: "app-profile",
  imports: [SkeletonComponent, SkContent],
  template: `
    <sk-skeleton [data]="user()" [sample]="sample" label="Loading profile">
      <ng-template [skContent]="user()" let-user>
        <h2>{{ user.name }}</h2>
        <p>{{ user.bio }}</p>
      </ng-template>
    </sk-skeleton>
  `,
})
export class Profile {
  readonly user = signal<User | null>(null);
  readonly sample: User = { name: "Sample Person", bio: "About two lines of text…" };
}
```

While `user()` is empty the template is rendered with `sample`, hidden, and measured; the skeleton is painted over it. When data arrives the same view is updated in place and fades in.

## What is in the box

| Export                                | Use                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------- |
| `SkeletonComponent` (`<sk-skeleton>`) | Content, custom loading, empty and error templates; `(revealed)` output |
| `SkeletonDirective` (`*skSkeleton`)   | The same for a single element, in one line                              |
| `RevealDirective` (`[skReveal]`)      | Skeletonize markup that is already on the page                          |
| `SkeletonBoxComponent` (`<sk-box>`)   | A plain block of a given size                                           |
| `provideSkullet()`                    | Colour mode, animation, reveal mode, theme, CSP nonce                   |
| `forgetShapes()`                      | Clear remembered shapes, for example on sign-out                        |
| `@ngx-skullet/angular/ssr`            | `provideSkulletSsr()`: paints skeletons before hydration                |
| `@ngx-skullet/angular/debug`          | `debugSkeletons()`: overlay the measured bars on the content            |

## Server rendering

```ts
import { provideSkulletSsr } from "@ngx-skullet/angular/ssr";

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes)), provideSkulletSsr()],
};
```

No `ngSkipHydration` is needed, and it works under a Content Security Policy without `'unsafe-inline'` when Angular's `ngCspNonce` is set.

## Good to know

- Components inside a skeleton are created with the sample first, so their `ngOnInit` and effects run with sample data. Keep them presentational.
- If the real content is a different size from the sample, the page below moves once when it arrives. A `key` avoids that from the second visit on.
- For Angular 18 and older, use [`@ngx-skullet/element`](https://www.npmjs.com/package/@ngx-skullet/element).

MIT. Inspired by [Skullet](https://github.com/lochie/skullet) by Lochie Axon.
