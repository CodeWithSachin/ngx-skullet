import { ATTR, IMAGE_TIMEOUT_MS } from "./constants";
import { crossfade, type Crossfade } from "./fade";
import { prefersReducedMotion } from "./frame";
import { hideContent, showContent, watchGhost } from "./ghost";
import { imagesReady } from "./images";
import { clearLayer, ensureLayer, paintLayer, type LayerOptions } from "./layer";
import { measure, type MeasureOptions } from "./measure";
import { recallShapes, rememberShapes } from "./memory";
import { resolveReveal, type RevealOption } from "./reveals";
import type { Shape } from "./shapes";

export interface RevealOptions extends LayerOptions {
  /** Element that is measured and revealed. Default: the `[data-sk-content]` child, else the container. */
  content?: HTMLElement;
  /** Empty element the skeleton is painted into. Default: the `[data-sk-layer]` child, else one is created. */
  layer?: HTMLElement;
  /** Remember the real shape across visits under this key. */
  key?: string;
  /** Set false to keep a `key` for identity but store nothing. */
  remember?: boolean;
  /** Accessible name announced while loading, e.g. "Loading profile". */
  label?: string;
  /**
   * Set false when a framework binds `aria-busy` and `aria-label` on the
   * container itself; the engine then leaves both alone.
   */
  manageAria?: boolean;
  text?: MeasureOptions["text"];
  /** How content replaces the skeleton. Default "smart". */
  reveal?: RevealOption;
  /** Longest `show()` waits for images to decode, ms. */
  imageTimeout?: number;
  /** Called once each time content has fully replaced a skeleton. */
  onReveal?: () => void;
}

export type RevealState = "idle" | "loading" | "revealing" | "shown";

/**
 * The lifecycle adapters drive: `load()` shows a skeleton measured from the
 * content currently in the container (sample data, or the remembered shape);
 * `show()` crossfades to whatever content is there now.
 *
 * Constructing a Reveal touches nothing. Every method is a no-op without a DOM.
 */
export class Reveal {
  private current: RevealState = "idle";
  /** Bumped by every load/destroy so a stale `show()` can tell it was superseded. */
  private run = 0;
  private content: HTMLElement | null = null;
  private layer: HTMLElement | null = null;
  private ownsLayer = false;
  private stopWatching: (() => void) | null = null;
  private fade: Crossfade | null = null;
  private restore: (() => void)[] = [];

  constructor(
    private readonly container: HTMLElement,
    private readonly options: RevealOptions = {},
  ) {}

  get state(): RevealState {
    return this.current;
  }

  /** Hide the content and paint its skeleton. Call again to restart from any state. */
  load(): void {
    if (typeof document === "undefined") return;
    this.run++;
    this.fade?.cancel();
    this.fade = null;
    this.attach();
    const content = this.content!;
    const layer = this.layer!;

    ensureLayer(layer, this.options);
    hideContent(content, content !== this.container);
    this.setBusy(true);
    this.current = "loading";
    this.paint();

    this.stopWatching?.();
    this.stopWatching = watchGhost(content, () => {
      if (this.current === "loading") this.paint();
    });
  }

  /** Re-measure and repaint now. Only meaningful while loading. */
  update(): void {
    if (this.current === "loading") this.paint();
  }

  /**
   * Crossfade from the skeleton to the content. Resolves when the content is
   * fully shown, or at once if this call was superseded by `load()` or `destroy()`.
   */
  async show(): Promise<void> {
    if (this.current !== "loading" || !this.content || !this.layer) return;
    const run = this.run;
    const content = this.content;
    const layer = this.layer;
    this.current = "revealing";

    await imagesReady(content, this.options.imageTimeout ?? IMAGE_TIMEOUT_MS);
    if (run !== this.run) return;

    this.stopWatching?.();
    this.stopWatching = null;
    this.container.style.minHeight = this.minHeightBefore;

    // Re-measure from the real content, so the bars sit exactly under what fades in.
    const sources: Element[] = [];
    const shapes = this.measureContent(sources);
    paintLayer(layer, shapes, this.options);
    if (this.options.key && this.options.remember !== false) {
      const box = layer.getBoundingClientRect();
      rememberShapes(this.options.key, { width: box.width, height: box.height, shapes });
    }
    showContent(content);

    const view = content.ownerDocument.defaultView;
    if (!prefersReducedMotion(view) && typeof content.animate === "function") {
      this.fade = crossfade(
        content,
        layer,
        shapes,
        sources,
        resolveReveal(this.options.reveal, shapes.length),
      );
      await this.fade.finished;
      if (run !== this.run) return;
      this.fade = null;
    }

    clearLayer(layer);
    this.setBusy(false);
    this.current = "shown";
    this.options.onReveal?.();
  }

  /** Stop everything and put the DOM back as it was found. */
  destroy(): void {
    this.run++;
    this.fade?.cancel();
    this.fade = null;
    this.stopWatching?.();
    this.stopWatching = null;
    if (this.content) showContent(this.content);
    if (this.layer) {
      if (this.ownsLayer) this.layer.remove();
      else clearLayer(this.layer);
    }
    this.setBusy(false);
    for (const undo of this.restore.splice(0)) undo();
    this.content = this.layer = null;
    this.ownsLayer = false;
    this.current = "idle";
  }

  private minHeightBefore = "";
  private labelled = false;

  /** Find or create the content and layer elements, once. */
  private attach(): void {
    if (this.content && this.layer) return;
    const { container, options } = this;
    this.content =
      options.content ??
      container.querySelector<HTMLElement>(`:scope > [${ATTR.content}]`) ??
      container;
    let layer = options.layer ?? container.querySelector<HTMLElement>(`:scope > [${ATTR.layer}]`);
    if (!layer) {
      layer = container.ownerDocument.createElement("div");
      layer.setAttribute(ATTR.layer, "");
      container.append(layer);
      this.ownsLayer = true;
    }
    this.layer = layer;

    const view = container.ownerDocument.defaultView;
    if (view?.getComputedStyle(container).position === "static") {
      const before = container.style.position;
      container.style.position = "relative";
      this.restore.push(() => (container.style.position = before));
    }
    // A min-height reserved by the boot script is the engine's own, not the author's.
    const booted = layer.hasAttribute(ATTR.booted);
    layer.removeAttribute(ATTR.booted);
    this.minHeightBefore = booted ? "" : container.style.minHeight;
    this.restore.push(() => (container.style.minHeight = this.minHeightBefore));
  }

  /** `aria-busy` and the loading label exist only while loading, unless the host owns ARIA. */
  private setBusy(on: boolean): void {
    if (this.options.manageAria === false) return;
    if (on) this.container.setAttribute("aria-busy", "true");
    else this.container.removeAttribute("aria-busy");
    this.setLabel(on);
  }

  /** The label never replaces one the author wrote. */
  private setLabel(on: boolean): void {
    const { container, options } = this;
    if (on && options.label && !container.hasAttribute("aria-label")) {
      container.setAttribute("aria-label", options.label);
      this.labelled = true;
    } else if (!on && this.labelled) {
      container.removeAttribute("aria-label");
      this.labelled = false;
    }
  }

  private measureContent(sources?: Element[]): Shape[] {
    const options: MeasureOptions = { origin: this.layer! };
    if (this.options.text) options.text = this.options.text;
    if (sources) options.sources = sources;
    return measure(this.content!, options);
  }

  /** Paint the remembered shape when it fits the current width, else measure the ghost. */
  private paint(): void {
    const layer = this.layer!;
    const remembered = this.options.key ? recallShapes(this.options.key) : null;
    this.container.style.minHeight = this.minHeightBefore;
    if (remembered && Math.abs(remembered.width - layer.getBoundingClientRect().width) <= 1) {
      // Reserve the real height, so the page below does not move when data arrives.
      this.container.style.minHeight = `${remembered.height}px`;
      paintLayer(layer, remembered.shapes, this.options);
      return;
    }
    paintLayer(layer, this.measureContent(), this.options);
  }
}
