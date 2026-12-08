# @ngx-skullet/element

`<skullet-reveal>`: skeleton loaders measured from your real markup, as a custom element. For Angular 18 and older, AngularJS, any other framework, or none.

On Angular 19 or later, use [`@ngx-skullet/angular`](https://www.npmjs.com/package/@ngx-skullet/angular) instead.

**[Documentation](https://codewithsachin.github.io/ngx-skullet/#element)**

## Use

With a bundler:

```ts
import "@ngx-skullet/element/register";
```

Or as one script, engine included:

```html
<script src="https://unpkg.com/@ngx-skullet/element"></script>
```

Then put real markup inside the element. While `loading` is present the markup is hidden and a skeleton measured from it is shown; remove `loading` and the content fades in.

```html
<skullet-reveal loading label="Loading profile">
  <h2>Sample Person</h2>
  <p>About two lines of text…</p>
</skullet-reveal>
```

| Attribute     | Purpose                                                                           |
| ------------- | --------------------------------------------------------------------------------- |
| `loading`     | Present: show the skeleton. Removed: reveal the content. Also a boolean property. |
| `label`       | Accessible name while loading                                                     |
| `key`         | Remember the real shape across visits under this name                             |
| `no-remember` | Keep `key` but store nothing                                                      |
| `reveal`      | `smart` (default), `together`, `sequence` or `sweep`                              |
| `mode`        | `light` (default), `dark` or `auto`                                               |
| `animation`   | `shimmer` (default), `pulse` or `none`                                            |

It fires a `revealed` event each time content has replaced a skeleton, and has `load()`, `show()` and `update()` methods. Theme it with the `--sk-base`, `--sk-highlight`, `--sk-radius` and `--sk-speed` custom properties.

In Angular 16 to 18, add `CUSTOM_ELEMENTS_SCHEMA` and bind `[attr.loading]="loading ? '' : null"`. In AngularJS, use `ng-attr-loading="{{ vm.loading ? '' : undefined }}"`.

MIT. Inspired by [Skullet](https://github.com/lochie/skullet) by Lochie Axon.
