import {
  type ComponentRef,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  TemplateRef,
  ViewContainerRef,
} from "@angular/core";
import type { RevealOption } from "@ngx-skullet/core";
import { SkeletonComponent } from "./skeleton.component";
import type { SkContentContext } from "./slots";

/**
 * The short, fully typed form for one element:
 *
 * `<app-card *skSkeleton="user(); sample: SAMPLE; key: 'profile'; let user" [user]="user" />`
 *
 * It renders a `<sk-skeleton>` around the element and forwards its inputs.
 */
@Directive({ selector: "[skSkeleton]" })
export class SkeletonDirective<T> {
  readonly skSkeleton = input.required<T | null | undefined>();
  /**
   * NoInfer matters: Angular's template checker passes `any` for every input
   * that is not bound, and an `any` candidate would turn T, and with it the
   * `let` variable, into `any`. T must be inferred from the data alone.
   */
  readonly skSkeletonSample = input<NoInfer<T> | undefined>(undefined);
  readonly skSkeletonLoading = input<boolean | undefined>(undefined);
  readonly skSkeletonKey = input<string | undefined>(undefined);
  readonly skSkeletonLabel = input<string | undefined>(undefined);
  readonly skSkeletonRevealMode = input<RevealOption | undefined>(undefined);

  private readonly ref: ComponentRef<SkeletonComponent<T>>;

  constructor() {
    const template = inject<TemplateRef<SkContentContext<NonNullable<T>>>>(TemplateRef);
    this.ref = inject(ViewContainerRef).createComponent(SkeletonComponent<T>);
    this.ref.instance.templateOverride.set(template);
    effect(() => {
      this.ref.setInput("data", this.skSkeleton());
      this.ref.setInput("sample", this.skSkeletonSample());
      this.ref.setInput("loading", this.skSkeletonLoading());
      this.ref.setInput("key", this.skSkeletonKey());
      this.ref.setInput("label", this.skSkeletonLabel());
      this.ref.setInput("revealMode", this.skSkeletonRevealMode());
    });
    inject(DestroyRef).onDestroy(() => this.ref.destroy());
  }

  static ngTemplateContextGuard<T>(
    _dir: SkeletonDirective<T>,
    _ctx: unknown,
  ): _ctx is SkContentContext<NonNullable<T>> {
    return true;
  }
}
