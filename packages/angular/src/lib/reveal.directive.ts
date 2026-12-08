import {
  afterNextRender,
  booleanAttribute,
  CSP_NONCE,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  NgZone,
  output,
} from "@angular/core";
import { Reveal, type RevealOption } from "@ngx-skullet/core";
import { SKULLET_CONFIG } from "./config";

/**
 * Skeleton for markup you already have, without a template:
 * `<section [skReveal]="loading()">…</section>`. The element's own content is
 * measured while loading and revealed when loading turns false.
 *
 * Export it (`#r="skReveal"`) to call `load()` and `show()` yourself.
 */
@Directive({ selector: "[skReveal]", exportAs: "skReveal" })
export class RevealDirective {
  /** True shows the skeleton; false reveals the content. */
  readonly skReveal = input(false, { transform: booleanAttribute });
  readonly key = input<string | undefined>(undefined, { alias: "skRevealKey" });
  readonly label = input<string | undefined>(undefined, { alias: "skRevealLabel" });
  readonly revealMode = input<RevealOption | undefined>(undefined, { alias: "skRevealMode" });

  /** Emitted each time content has fully replaced a skeleton. */
  readonly revealed = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly config = inject(SKULLET_CONFIG);
  private readonly nonce = this.config.nonce ?? inject(CSP_NONCE, { optional: true }) ?? undefined;
  private reveal: Reveal | null = null;

  constructor() {
    const injector = inject(Injector);
    effect(() => {
      const loading = this.skReveal();
      afterNextRender({ write: () => void (loading ? this.load() : this.show()) }, { injector });
    });
    inject(DestroyRef).onDestroy(() => this.reveal?.destroy());
  }

  /** Hide the element's content and show its skeleton. */
  load(): void {
    this.zone.runOutsideAngular(() => this.instance().load());
  }

  /** Crossfade to the content. Resolves when it is fully shown. */
  show(): Promise<void> {
    return this.zone.runOutsideAngular(() => this.reveal?.show() ?? Promise.resolve());
  }

  private instance(): Reveal {
    if (this.reveal) return this.reveal;
    const { config, nonce } = this;
    const key = this.key();
    const label = this.label();
    const revealOption = this.revealMode() ?? config.reveal;
    return (this.reveal = new Reveal(this.host, {
      onReveal: () => this.zone.run(() => this.revealed.emit()),
      ...(key !== undefined && { key }),
      ...(label !== undefined && { label }),
      ...(revealOption !== undefined && { reveal: revealOption }),
      ...(config.mode !== undefined && { mode: config.mode }),
      ...(config.animation !== undefined && { animation: config.animation }),
      ...(config.text !== undefined && { text: config.text }),
      ...(config.imageTimeout !== undefined && { imageTimeout: config.imageTimeout }),
      ...(nonce !== undefined && { nonce }),
    }));
  }
}
