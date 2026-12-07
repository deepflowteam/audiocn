import { createContext } from "svelte";
import { tv } from "tailwind-variants";

import { formatDb } from "$lib/registry/lib/audio/decibels.js";

/** The marks a recorder screen prints, kept to the meter's range. */
export const DEFAULT_TICKS = [6, 3, 0, -3, -6, -12, -24, -48];
/** Off the dot grid by less than this, in pixels, counts as on it. */
const GRID_EPSILON = 0.01;

/**
 * Segments in dots of the display's pitch, so every segment edge falls
 * between two dots. Each thickness centres the track on a line of text of
 * that size with a whole number of dots above and below it.
 */
export const lcdMeterVariants = tv({
  base: "[--lcd-meter-gap:var(--lcd-display-pitch)] [--lcd-meter-nudge-x:0px] [--lcd-meter-nudge-y:0px] [--lcd-meter-segment:calc(var(--lcd-display-pitch)*3)] [--lcd-meter-unlit:color-mix(in_oklab,var(--lcd-display-lit)_14%,transparent)]",
  defaultVariants: {
    size: "default",
  },
  variants: {
    size: {
      default: "[--lcd-meter-thickness:calc(var(--lcd-display-pitch)*7)]",
      lg: "[--lcd-meter-thickness:calc(var(--lcd-display-pitch)*10)]",
      sm: "[--lcd-meter-thickness:calc(var(--lcd-display-pitch)*5)]",
    },
  },
});

/** A segment and the gap after it. */
export const PERIOD =
  "[--lcd-meter-period:calc(var(--lcd-meter-segment)_+_var(--lcd-meter-gap))]";

/**
 * Starts on the dot grid, and cuts the column down to whole segments so the
 * last one is never cut.
 */
export const ON_GRID =
  "ml-(--lcd-meter-nudge-x) w-[calc(round(down,_100%_-_var(--lcd-meter-nudge-x)_+_var(--lcd-meter-gap),_var(--lcd-meter-period))_-_var(--lcd-meter-gap))]";

export const SEGMENT_MASK =
  "mask-[repeating-linear-gradient(to_right,#000_0_var(--lcd-meter-segment),transparent_var(--lcd-meter-segment)_var(--lcd-meter-period))]";

/** The display's dot grid, for a track on a screen whose own mask is off. */
export const DOT_MASK =
  "mask-[radial-gradient(circle,#000_58%,transparent_64%)] mask-size-[var(--lcd-display-pitch)_var(--lcd-display-pitch)]";

/** The channel a readout inside a row shows. */
const [getChannel, setLcdMeterChannel] = createContext<{
  readonly index: number;
}>();

export { setLcdMeterChannel };

/** The index of the surrounding channel row, or null outside one. */
export const useLcdMeterChannel = (): number | null => {
  try {
    return getChannel().index;
  } catch {
    return null;
  }
};

/** L and R for a pair, numbers for more, nothing for one. */
export const channelLabel = (index: number, count: number) => {
  if (count === 2) {
    return index === 0 ? "L" : "R";
  }
  return count > 2 ? String(index + 1) : null;
};

/** How far short of the next dot a distance ends, or 0 on a dot. */
const toNextDot = (distance: number, pitch: number) => {
  const past = ((distance % pitch) + pitch) % pitch;
  return past < GRID_EPSILON || pitch - past < GRID_EPSILON ? 0 : pitch - past;
};

/**
 * The screen's dot pitch in pixels, read from its dot mask, which the browser
 * reports in pixels. 0 with the mask off, when there is no grid to meet.
 */
const pitchOf = (content: HTMLElement) => {
  const [width = ""] = (getComputedStyle(content).maskSize || "").split(" ");
  return width.endsWith("px") ? Number(width.slice(0, -"px".length)) : 0;
};

/**
 * The screen's dot mask starts at its content box, so a segment edge falls
 * between dots only when the tracks start a whole number of dots from it.
 * Labels of any width, or rows above of any height, can leave them part of a
 * dot off; this measures the first track and moves the tracks onto the grid.
 * Returns its cleanup.
 */
export const watchDotGrid = (root: HTMLElement) => {
  const content = root.closest<HTMLElement>("[data-slot=lcd-display-content]");
  if (!content) {
    return;
  }
  const nudge = { x: 0, y: 0 };
  const align = () => {
    const track = root.querySelector<HTMLElement>(
      "[data-slot=lcd-meter-track]"
    );
    const pitch = pitchOf(content);
    let x = 0;
    let y = 0;
    if (track && pitch > 0) {
      const origin = content.getBoundingClientRect();
      const rect = track.getBoundingClientRect();
      x = toNextDot(rect.left - nudge.x - origin.left, pitch);
      y = toNextDot(rect.top - nudge.y - origin.top, pitch);
    }
    if (x !== nudge.x) {
      nudge.x = x;
      root.style.setProperty("--lcd-meter-nudge-x", `${x}px`);
    }
    if (y !== nudge.y) {
      nudge.y = y;
      root.style.setProperty("--lcd-meter-nudge-y", `${y}px`);
    }
  };
  const resize =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(align);
  const observe = () => {
    resize?.disconnect();
    resize?.observe(content);
    for (const label of root.querySelectorAll("[data-slot=lcd-meter-label]")) {
      resize?.observe(label);
    }
  };
  align();
  observe();
  // A new label or row changes the layout without a resize. React re-measures
  // on every render; here the rows themselves say when they change.
  const rows = new MutationObserver((records) => {
    // Readouts rewrite their text several times a second; only elements count.
    const changed = records.some((record) =>
      [...record.addedNodes, ...record.removedNodes].some(
        (node) => node.nodeType === Node.ELEMENT_NODE
      )
    );
    if (changed) {
      align();
      observe();
    }
  });
  rows.observe(root, { childList: true, subtree: true });
  return () => {
    rows.disconnect();
    resize?.disconnect();
  };
};

/** Magnitudes, as recorder screens print them; above 0 keeps its plus. */
export const printMagnitude = (db: number) =>
  formatDb(db, { decimals: 0, sign: db > 0 ? "auto" : "never", unit: false });
