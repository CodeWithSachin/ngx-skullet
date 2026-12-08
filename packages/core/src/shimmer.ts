/**
 * One shared clock. Every bar animation is re-based to the start of the
 * document timeline, so skeletons painted at different moments, in different
 * layers, shimmer in step. No timers and no per-frame script: the browser
 * runs the CSS animation, this only aligns its phase.
 */
export function syncShimmer(root: ShadowRoot): void {
  if (typeof root.getAnimations !== "function") return;
  for (const animation of root.getAnimations()) {
    if (animation.startTime !== 0) {
      try {
        animation.startTime = 0;
      } catch {
        /* an animation that cannot be re-based keeps its own phase */
      }
    }
  }
}
