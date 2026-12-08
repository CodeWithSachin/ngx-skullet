/** Attribute names the engine reads or writes. Kept in one place so adapters never spell them. */
export const ATTR = {
  /** The empty element the engine paints into (inside its shadow root). */
  layer: "data-sk-layer",
  /** The content pane that is measured. */
  content: "data-sk-content",
  /**
   * Marks content that the server already rendered as a ghost (with inline
   * `visibility:hidden`, `inert` and `aria-hidden`). The engine then knows that
   * hidden state is its own to remove, not the author's to restore.
   */
  ghost: "data-sk-ghost",
  /** On the container: the key its real shape is remembered under, so the boot script can find it. */
  key: "data-sk-key",
  /** On a layer the boot script painted from memory, reserving the container's min-height. */
  booted: "data-sk-booted",
  /** Skip this element and everything inside it. */
  ignore: "data-sk-ignore",
  /** Draw this element as one solid block instead of walking into it. */
  block: "data-sk-block",
  /** Animation of the bars on the layer host: "shimmer" | "pulse" | "none". Absent means shimmer. */
  animation: "data-sk-anim",
  /** Colour mode on the layer host: "light" | "dark" | "auto". Absent means light. */
  mode: "data-sk-mode",
} as const;

/** CSS custom properties that theme a skeleton. They inherit through the shadow boundary. */
export const VAR = {
  base: "--sk-base",
  highlight: "--sk-highlight",
  radius: "--sk-radius",
  speed: "--sk-speed",
} as const;

/** Class and part name of a painted bar. */
export const BAR_CLASS = "b";
export const BAR_PART = "bar";

/** Rects smaller than this on either side are noise, not content. */
export const MIN_SHAPE_SIZE = 1;

/** Two text fragments on one line are joined when the gap between them is at most this (px). */
export const LINE_JOIN_GAP = 1;

/** Default shimmer cycle (ms); overridden by the `--sk-speed` variable. */
export const SHIMMER_MS = 1600;

/** Crossfade length (ms) and the delay between steps of a staggered reveal. */
export const FADE_MS = 280;
export const STAGGER_MS = 45;
/** A staggered reveal never spreads its steps over more than this (ms). */
export const MAX_SPREAD_MS = 420;

/** `show()` waits at most this long (ms) for images to decode. */
export const IMAGE_TIMEOUT_MS = 2000;

/** Storage key prefix and format version of remembered shapes. */
export const MEMORY_PREFIX = "ngx-skullet:";
export const MEMORY_VERSION = 1;
