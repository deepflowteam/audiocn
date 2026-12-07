/**
 * Tracks whether the element `target()` returns is on screen, in a plain box,
 * so a painter can skip frames nobody can see. Reading it never triggers an
 * update. `onChange` runs when the element comes into or leaves view, so a
 * painter that slept while hidden can wake up.
 */
export const useVisibility = (
  target: () => Element | null | undefined,
  onChange?: (visible: boolean) => void
): { current: boolean } => {
  const visible = { current: true };
  $effect(() => {
    const element = target();
    if (!element || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting !== visible.current) {
          visible.current = entry.isIntersecting;
          onChange?.(entry.isIntersecting);
        }
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  });
  return visible;
};
