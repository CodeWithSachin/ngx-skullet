import { NgTemplateOutlet } from "@angular/common";
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  CSP_NONCE,
  DestroyRef,
  effect,
  type ElementRef,
  ElementRef as ElementRefToken,
  inject,
  Injector,
  input,
  NgZone,
  output,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
} from "@angular/core";
import { applyTheme, Reveal, type RevealOption, showContent } from "@ngx-skullet/core";
import { SKULLET_CONFIG } from "./config";
import { readResource, type ResourceLike } from "./resource";
import { SkContent, type SkContentContext, SkEmpty, SkError, SkLoading } from "./slots";

type Pane = "loading" | "custom-loading" | "content" | "empty" | "error";

/**
 * Shows a skeleton measured from the real content, then crossfades to it.
 *
 * While there is no data, the content template is rendered with `[sample]`,
 * hidden, and measured; the skeleton takes exactly that space. When data
 * arrives the same view is updated in place and revealed, so nothing moves.
 *
 * Components inside the content template are created with sample data first:
 * keep them presentational.
 */
@Component({
  selector: "sk-skeleton",
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[attr.aria-busy]": 'isLoading() ? "true" : null',
    "[attr.aria-label]": "isLoading() ? label() ?? null : null",
    "[attr.data-sk-state]": "pane()",
    // Lets the boot script find the remembered shape before Angular starts.
    "[attr.data-sk-key]": "key() ?? null",
  },
  styles: `
    :host {
      display: block;
      position: relative;
    }
    /*
      Hides server-rendered ghost content. A stylesheet rule, not an inline
      style attribute, so it also holds under a Content Security Policy
      without 'unsafe-inline'.
    */
    [data-sk-ghost] {
      visibility: hidden;
    }
  `,
  template: `
    @switch (pane()) {
      @case ("error") {
        <ng-container
          *ngTemplateOutlet="errorTpl()?.template ?? null; context: { $implicit: errorValue() }"
        />
      }
      @case ("empty") {
        <ng-container *ngTemplateOutlet="emptyTpl()?.template ?? null" />
      }
      @case ("custom-loading") {
        <ng-container *ngTemplateOutlet="loadingTpl()?.template ?? null" />
      }
      @default {
        <!--
          Hidden-state bindings use a value fixed when this element is created,
          so Angular writes them once (server and first render) and never again;
          from then on the engine owns them.
        -->
        <div
          #content
          data-sk-content
          [attr.data-sk-ghost]="bornGhost"
          [attr.inert]="bornGhost"
          [attr.aria-hidden]="bornGhost === '' ? 'true' : null"
        >
          @if (context(); as ctx) {
            <ng-container *ngTemplateOutlet="template() ?? null; context: ctx" />
          }
        </div>
        <div #layer data-sk-layer></div>
      }
    }
  `,
})
export class SkeletonComponent<T = unknown> {
  /** The real data. Null or undefined means "still loading" unless `[loading]` says otherwise. */
  readonly data = input<T | null | undefined>(undefined);
  /** Stand-in data the content is rendered with while loading, to measure the skeleton from. */
  readonly sample = input<NoInfer<T> | undefined>(undefined);
  /** Force the loading state on or off. Default: loading while there is no data. */
  readonly loading = input<boolean | undefined>(undefined);
  /** Remember the real shape across visits under this key. */
  readonly key = input<string | undefined>(undefined);
  /** Set false to keep `key` but store nothing. */
  readonly remember = input(true);
  /** Accessible name while loading, e.g. "Loading profile". */
  readonly label = input<string | undefined>(undefined);
  /** Show the empty template. Default: when data is an empty array. */
  readonly empty = input<boolean | undefined>(undefined);
  /** Show the error template when set. */
  readonly error = input<unknown>(undefined);
  /** How content replaces the skeleton, overriding the configured default. */
  readonly revealMode = input<RevealOption | undefined>(undefined);
  /** A `resource()` or `httpResource()`; supplies data, loading and error together. */
  // T is inferred from [data] only (see SkeletonDirective), so [sample] is checked against it.
  readonly resource = input<ResourceLike<NoInfer<T>> | undefined>(undefined);

  /** Emitted each time content has fully replaced a skeleton. */
  readonly revealed = output<void>();

  /** Set by `*skSkeleton`, which supplies the content template directly. */
  readonly templateOverride = signal<TemplateRef<SkContentContext<NonNullable<T>>> | null>(null);

  protected readonly contentTpl = contentChild(SkContent);
  protected readonly loadingTpl = contentChild(SkLoading);
  protected readonly emptyTpl = contentChild(SkEmpty);
  protected readonly errorTpl = contentChild(SkError);

  private readonly contentEl = viewChild<ElementRef<HTMLElement>>("content");
  private readonly layerEl = viewChild<ElementRef<HTMLElement>>("layer");

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRefToken).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly injector = inject(Injector);
  private readonly config = inject(SKULLET_CONFIG);
  private readonly nonce = this.config.nonce ?? inject(CSP_NONCE, { optional: true }) ?? undefined;

  private readonly source = computed(() => {
    const resource = this.resource();
    return resource ? readResource(resource) : null;
  });

  private readonly value = computed<T | null | undefined>(
    () => this.data() ?? this.source()?.value,
  );

  protected readonly errorValue = computed(() => this.error() ?? this.source()?.error);

  protected readonly isLoading = computed(() => {
    if (this.errorValue() != null) return false;
    return this.loading() ?? this.source()?.loading ?? this.value() == null;
  });

  protected readonly template = computed(
    () => this.templateOverride() ?? this.contentTpl()?.template,
  );

  protected readonly pane = computed<Pane>(() => {
    if (this.errorValue() != null) return "error";
    if (this.isLoading()) return this.loadingTpl() ? "custom-loading" : "loading";
    const value = this.value();
    const isEmpty = this.empty() ?? (value == null || (Array.isArray(value) && value.length === 0));
    return isEmpty ? "empty" : "content";
  });

  /** What the content template renders with: real data when there is some, else the sample. */
  protected readonly context = computed<SkContentContext<NonNullable<T>> | null>(() => {
    const value = this.value() ?? (this.isLoading() ? this.sample() : undefined);
    return value == null ? null : { $implicit: value };
  });

  /** "" when this component first rendered in the loading state, else null. Never changes. */
  protected readonly bornGhost: "" | null = untracked(() => (this.isLoading() ? "" : null));

  private reveal: Reveal | null = null;
  private boundTo: HTMLElement | null = null;
  private boundWith = "";

  constructor() {
    // Whenever state the engine depends on changes, sync it after the DOM has
    // been updated. afterNextRender never runs on the server, so the engine
    // only ever touches a browser DOM.
    effect(() => {
      this.pane();
      this.context();
      this.contentEl();
      this.layerEl();
      this.key();
      this.remember();
      this.revealMode();
      afterNextRender({ write: () => this.sync() }, { injector: this.injector });
    });
    inject(DestroyRef).onDestroy(() => this.teardown());
  }

  private sync(): void {
    const content = this.contentEl()?.nativeElement;
    const layer = this.layerEl()?.nativeElement;
    if (!content || !layer) {
      this.teardown();
      return;
    }
    // Shimmer frames, observers and fades must never trigger change detection.
    this.zone.runOutsideAngular(() => {
      const reveal = this.bind(content, layer);
      const pane = this.pane();
      if (pane === "loading") {
        if (reveal.state === "loading") reveal.update();
        else reveal.load();
      } else if (reveal.state === "loading") {
        void reveal.show();
      } else if (reveal.state === "idle") {
        // Rendered straight into content: just drop any server-side ghost state.
        showContent(content);
      }
    });
  }

  /** One Reveal per content element and option set; recreated when either changes. */
  private bind(content: HTMLElement, layer: HTMLElement): Reveal {
    const key = this.key();
    const revealOption = this.revealMode() ?? this.config.reveal;
    const signature = JSON.stringify([key, this.remember(), revealOption]);
    if (this.reveal && this.boundTo === content && this.boundWith === signature) return this.reveal;
    this.teardown();

    const { config, nonce } = this;
    if (config.theme) applyTheme(this.host, config.theme);
    this.reveal = new Reveal(this.host, {
      content,
      layer,
      remember: this.remember(),
      // aria-busy and aria-label are host bindings, so they are right on the server too.
      manageAria: false,
      onReveal: () => this.zone.run(() => this.revealed.emit()),
      ...(key !== undefined && { key }),
      ...(revealOption !== undefined && { reveal: revealOption }),
      ...(config.mode !== undefined && { mode: config.mode }),
      ...(config.animation !== undefined && { animation: config.animation }),
      ...(config.text !== undefined && { text: config.text }),
      ...(config.imageTimeout !== undefined && { imageTimeout: config.imageTimeout }),
      ...(nonce !== undefined && { nonce }),
    });
    this.boundTo = content;
    this.boundWith = signature;
    return this.reveal;
  }

  private teardown(): void {
    this.reveal?.destroy();
    this.reveal = null;
    this.boundTo = null;
  }
}
