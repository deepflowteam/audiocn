import type { FrameSource } from "$lib/registry/lib/audio/types.js";

export interface UseFrameSourceOptions {
  /** Pause the subscription without unmounting. Default true. */
  enabled?: () => boolean;
}

/**
 * Subscribes `onFrame` to the frame source `source()` returns. Resubscribes
 * when the source changes; `onFrame` is read on every frame, so it can close
 * over props without resubscribing.
 */
export const useFrameSource = <T>(
  source: () => FrameSource<T> | null | undefined,
  onFrame: (frame: T) => void,
  { enabled = () => true }: UseFrameSourceOptions = {}
): void => {
  $effect(() => {
    const current = source();
    if (!(current && enabled())) {
      return;
    }
    return current.subscribe((frame) => {
      onFrame(frame);
    });
  });
};
