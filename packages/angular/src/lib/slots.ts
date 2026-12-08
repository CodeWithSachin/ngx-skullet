import { Directive, inject, input, TemplateRef } from "@angular/core";

/** Template context of the content slot: the data, never null or undefined. */
export interface SkContentContext<T> {
  $implicit: T;
}

/**
 * Marks the content template of `<sk-skeleton>`.
 *
 * A template cannot see its parent's `[data]` type, so pass the same value
 * here to type `let-` variables: `<ng-template [skContent]="user()" let-user>`.
 * The value is only used for typing; `<sk-skeleton [data]>` is what is rendered.
 */
@Directive({ selector: "ng-template[skContent]" })
export class SkContent<T = unknown> {
  readonly skContent = input<T | "">("");
  readonly template = inject<TemplateRef<SkContentContext<NonNullable<T>>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _dir: SkContent<T>,
    _ctx: unknown,
  ): _ctx is SkContentContext<Exclude<T, "" | null | undefined>> {
    return true;
  }
}

/** Replaces the measured skeleton with your own loading template. */
@Directive({ selector: "ng-template[skLoading]" })
export class SkLoading {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Shown when there is no data to show. */
@Directive({ selector: "ng-template[skEmpty]" })
export class SkEmpty {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Shown when `[error]` (or the resource) holds an error. `let-error` receives it. */
@Directive({ selector: "ng-template[skError]" })
export class SkError {
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);

  static ngTemplateContextGuard(_dir: SkError, _ctx: unknown): _ctx is { $implicit: unknown } {
    return true;
  }
}
