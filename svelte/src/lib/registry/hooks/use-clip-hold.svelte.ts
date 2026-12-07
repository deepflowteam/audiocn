import { untrack } from "svelte";

import {
  CLIP_HOLD_MS,
  CLIP_THRESHOLD_DB,
} from "$lib/registry/lib/audio/zones.js";

export interface UseClipHoldOptions {
  /** Levels at or above this count as a clip. Default −1 dBFS. */
  thresholdDb?: number;
  /** How long the clip state holds. `Infinity` latches until `reset()`. Default 1500 ms. */
  holdMs?: number;
  onClippingChange?: (clipping: boolean) => void;
}

export interface ClipHold {
  readonly clipping: boolean;
  /** Number of separate clips since mount or the last reset. */
  readonly count: number;
  /** Feed every level reading here. */
  report: (db: number) => void;
  reset: () => void;
}

/**
 * Clip detection with a hold time, a clip count and a reset. Pass the options
 * as a getter so they stay live: `useClipHold(() => ({ holdMs }))`.
 */
export const useClipHold = (
  options: () => UseClipHoldOptions = () => ({})
): ClipHold => {
  let clipping = $state(false);
  let count = $state(0);
  let clippingNow = false;
  let above = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const thresholdDb = () => options().thresholdDb ?? CLIP_THRESHOLD_DB;
  const holdMs = () => options().holdMs ?? CLIP_HOLD_MS;

  const update = (next: boolean) => {
    if (clippingNow === next) {
      return;
    }
    clippingNow = next;
    clipping = next;
    options().onClippingChange?.(next);
  };

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const scheduleRelease = (hold: number) => {
    clearTimer();
    if (Number.isFinite(hold)) {
      timer = setTimeout(() => {
        timer = null;
        update(false);
      }, hold);
    }
  };

  // A new hold time restarts a pending release with it; unmounting cancels it.
  $effect(() => {
    const hold = holdMs();
    untrack(() => {
      if (clippingNow && timer === null) {
        scheduleRelease(hold);
      }
    });
    return clearTimer;
  });

  return {
    get clipping() {
      return clipping;
    },
    get count() {
      return count;
    },
    report: (db) => {
      const isAbove = db >= thresholdDb();
      const wasAbove = above;
      above = isAbove;
      if (!isAbove) {
        return;
      }
      if (!wasAbove) {
        count += 1;
      }
      update(true);
      scheduleRelease(holdMs());
    },
    reset: () => {
      clearTimer();
      above = false;
      count = 0;
      update(false);
    },
  };
};
