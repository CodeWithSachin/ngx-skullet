import { Reveal, type RevealMode, type RevealOptions } from "@ngx-skullet/core";

const MODES: readonly RevealMode[] = ["smart", "together", "sequence", "sweep"];
const COLOR_MODES = ["light", "dark", "auto"] as const;
const ANIMATIONS = ["shimmer", "pulse", "none"] as const;

const oneOf = <T extends string>(allowed: readonly T[], value: string | null): T | undefined =>
  allowed.includes(value as T) ? (value as T) : undefined;

// Importing this module on a server must not throw; the class is only ever
// instantiated by a browser.
const Base: typeof HTMLElement =
  typeof HTMLElement === "undefined" ? (class {} as unknown as typeof HTMLElement) : HTMLElement;

/**
 * `<skullet-reveal>`: put real markup inside it. While the `loading` attribute
 * is present the markup is hidden and a skeleton measured from it is shown;
 * when `loading` is removed the content fades in over the skeleton.
 *
 * Attributes: `loading`, `key`, `label`, `reveal` (smart | together | sequence
 * | sweep), `mode` (light | dark | auto), `animation` (shimmer | pulse | none),
 * `no-remember`. Fires `revealed` each time content has replaced a skeleton.
 *
 * The element appends one empty `[data-sk-layer]` child to itself and never
 * touches the rest of its content, so a framework can keep rendering into it.
 */
export class SkulletRevealElement extends Base {
  static readonly observedAttributes = ["loading"];

  private reveal: Reveal | null = null;

  /** Reflects the `loading` attribute. */
  get loading(): boolean {
    return this.hasAttribute("loading");
  }
  set loading(value: boolean) {
    this.toggleAttribute("loading", Boolean(value));
  }

  connectedCallback(): void {
    if (this.loading) this.load();
  }

  disconnectedCallback(): void {
    this.reveal?.destroy();
    this.reveal = null;
  }

  attributeChangedCallback(name: string, before: string | null, now: string | null): void {
    if (name !== "loading" || !this.isConnected || (before === null) === (now === null)) return;
    if (now !== null) this.load();
    else void this.show();
  }

  /** Show the skeleton now, reading the other attributes afresh. Setting `loading` calls this. */
  load(): void {
    this.reveal?.destroy();
    this.reveal = new Reveal(this, this.options());
    this.reveal.load();
  }

  /** Fade to the content now. Removing `loading` calls this. */
  show(): Promise<void> {
    return this.reveal?.show() ?? Promise.resolve();
  }

  /** Re-measure after changing the hidden content. Size changes are picked up without it. */
  update(): void {
    this.reveal?.update();
  }

  private options(): RevealOptions {
    const options: RevealOptions = {
      remember: !this.hasAttribute("no-remember"),
      onReveal: () => this.dispatchEvent(new CustomEvent("revealed")),
    };
    const key = this.getAttribute("key");
    const label = this.getAttribute("label");
    const reveal = oneOf(MODES, this.getAttribute("reveal"));
    const mode = oneOf(COLOR_MODES, this.getAttribute("mode"));
    const animation = oneOf(ANIMATIONS, this.getAttribute("animation"));
    if (key) options.key = key;
    if (label) options.label = label;
    if (reveal) options.reveal = reveal;
    if (mode) options.mode = mode;
    if (animation) options.animation = animation;
    return options;
  }
}

/** Register the element. Safe to call twice, and on a server (where it does nothing). */
export function defineSkulletReveal(tag = "skullet-reveal"): void {
  if (typeof customElements === "undefined" || customElements.get(tag)) return;
  customElements.define(tag, SkulletRevealElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "skullet-reveal": SkulletRevealElement;
  }
}
