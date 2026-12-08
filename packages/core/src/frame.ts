/** Run `task` at most once in the next animation frame. Returns a function that cancels it. */
export function oncePerFrame(task: () => void): { request(): void; cancel(): void } {
  let handle = 0;
  return {
    request() {
      if (handle) return;
      handle = requestAnimationFrame(() => {
        handle = 0;
        task();
      });
    },
    cancel() {
      if (handle) cancelAnimationFrame(handle);
      handle = 0;
    },
  };
}

export function prefersReducedMotion(view: Window | null | undefined): boolean {
  return !!view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
