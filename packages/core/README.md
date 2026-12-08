# @ngx-skullet/core

The framework-free engine behind [`@ngx-skullet/angular`](https://www.npmjs.com/package/@ngx-skullet/angular) and [`@ngx-skullet/element`](https://www.npmjs.com/package/@ngx-skullet/element). It measures rendered content, paints matching skeleton bars into a shadow root, and crossfades to the real content.

Most projects should use one of those two packages. Use this one to write an adapter for another framework.

**[Documentation](https://codewithsachin.github.io/ngx-skullet/)**

```ts
import { Reveal } from "@ngx-skullet/core";

const reveal = new Reveal(container, { key: "profile", label: "Loading profile" });
reveal.load(); // hide the container's content and paint its skeleton
// …put the real content in place, then:
await reveal.show(); // crossfade to it
reveal.destroy(); // put the DOM back as it was found
```

| Entry                      | Contents                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `@ngx-skullet/core`        | `Reveal`, `measure`, `paintLayer`, `skeletonize`, `applyTheme`, `forgetShapes` and their types              |
| `@ngx-skullet/core/inline` | `bootScript()`: a script, as a string, that paints server-rendered skeletons before any framework code runs |
| `@ngx-skullet/core/debug`  | `debugSkeletons()`: overlay the measured bars on the content                                                |

Every function is a no-op without a DOM, so the package is safe to import on a server.

MIT. Inspired by [Skullet](https://github.com/lochie/skullet) by Lochie Axon.
