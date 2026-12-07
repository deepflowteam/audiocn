import { createBarLevels } from "$lib/registry/lib/audio/bar-levels.js";
import type { BarLevelsOptions } from "$lib/registry/lib/audio/bar-levels.js";
import { createPainterClock } from "$lib/registry/lib/audio/frame-loop.js";

const REDUCED_MOTION_INTERVAL_MS = 250;

/** A mutable holder, the counterpart of a React ref object. */
export interface Box<T> {
  current: T;
}

interface BarPainterOptions extends BarLevelsOptions {
  bars: (HTMLSpanElement | null)[];
  input: Box<ArrayLike<number> | null>;
  root: Box<HTMLElement | null>;
  visible: Box<boolean>;
}

/**
 * Paints bars outside Svelte's updates, with release smoothing and idle
 * animations. Returns true while it needs another frame: static bars that
 * have settled, or bars off screen, cost no frames until new levels wake them.
 */
export const createBarPainter = (options: BarPainterOptions) => {
  const { bars, reducedMotion } = options;
  const barLevels = createBarLevels(options);
  const shown = new Float32Array(options.barCount).fill(-1);
  const clock = createPainterClock();
  let lastPaintMs = Number.NEGATIVE_INFINITY;
  let activeShown: boolean | null = null;

  return (frameMs: number): boolean => {
    // Hidden: sleep. Coming back into view wakes the painter.
    if (!options.visible.current) {
      return false;
    }
    const nowMs = clock(frameMs);
    if (reducedMotion && nowMs - lastPaintMs < REDUCED_MOTION_INTERVAL_MS) {
      return true;
    }
    lastPaintMs = nowMs;
    const active = barLevels.step(nowMs, options.input.current);
    if (active !== activeShown) {
      activeShown = active;
      options.root.current?.toggleAttribute("data-active", active);
    }

    for (const [index, value] of barLevels.levels.entries()) {
      if (Math.abs(value - (shown[index] ?? -1)) > 0.002) {
        shown[index] = value;
        bars[index]?.style.setProperty("--bar-level", value.toFixed(4));
      }
    }
    return !barLevels.settled;
  };
};
