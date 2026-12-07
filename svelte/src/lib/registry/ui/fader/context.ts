import { createContext } from "svelte";
import { tv } from "tailwind-variants";

import type { AudioSize } from "$lib/registry/hooks/use-audio-config.svelte.js";
import { formatDb, SILENCE_DB } from "$lib/registry/lib/audio/decibels.js";
import type { Orientation, Taper } from "$lib/registry/lib/audio/types.js";

import type { SliderPressReading } from "./slider-press.js";

export const DEFAULT_MIN_DB = -60;
export const DEFAULT_MAX_DB = 6;
export const POSITION_STEP = 0.0005;
export const DETENT_SNAP = 0.012;
const PRECISION = 1e6;
export const DEFAULT_DETENTS = [0];
const DB_SUFFIX = /db/iu;
const INFINITY_TEXT = /^-?(?:inf|infinity|∞)$/iu;

export type FaderChangeReason =
  "drag" | "track-press" | "keyboard" | "wheel" | "reset" | "input";

export interface FaderChangeDetails {
  reason: FaderChangeReason;
  event?: Event;
}

export interface FaderContextValue {
  readonly ariaLabel: string | undefined;
  readonly ariaLabelledBy: string | undefined;
  readonly value: number;
  readonly position: number;
  readonly originPosition: number;
  readonly min: number;
  readonly max: number;
  readonly resetValue: number;
  readonly orientation: Orientation;
  readonly variant: "default" | "console";
  readonly size: AudioSize;
  readonly disabled: boolean;
  readonly taper: Taper;
  readonly format: (db: number) => string;
  change: (db: number, details: FaderChangeDetails) => void;
  commit: (db: number) => void;
  handleKeyDown: (event: KeyboardEvent) => void;
  /** The id of the FaderLabel inside, which names the fader and its thumb. */
  readonly labelId: string | undefined;
  setLabelId: (id: string | undefined) => void;
  /** A press on the track or a drag of the thumb is in progress. */
  readonly dragging: boolean;
  setDragging: (dragging: boolean) => void;
  /** Follows a press on the track or a drag of the thumb. */
  move: (reading: SliderPressReading) => void;
}

const [getFader, setFader] = createContext<FaderContextValue>();

export { setFader };

export const useFader = (part: string): FaderContextValue => {
  try {
    return getFader();
  } catch {
    throw new Error(`${part} must be used inside Fader.`);
  }
};

export const defaultFormat = (db: number) =>
  db === SILENCE_DB ? "Silent" : formatDb(db);

export const roundValue = (value: number) =>
  Math.round(value * PRECISION) / PRECISION;

export const parseDb = (text: string): number | null => {
  const normalized = text.replaceAll("−", "-").replace(DB_SUFFIX, "").trim();
  if (INFINITY_TEXT.test(normalized)) {
    return SILENCE_DB;
  }
  if (normalized === "") {
    return null;
  }
  const parsed = Number(normalized);
  return Number.isNaN(parsed) ? null : parsed;
};

/** Levels whose text is as wide as any a fader shows: two digits either side of 0. */
const WIDTH_SAMPLES_DB = [-88.8, -8.8, 8.8, 88.8];

/** Characters in the widest value this fader can show. */
export const widestValue = (
  format: (db: number) => string,
  min: number,
  max: number
) =>
  Math.max(
    ...[
      SILENCE_DB,
      min,
      min + 0.1,
      max,
      max - 0.1,
      ...WIDTH_SAMPLES_DB.filter((db) => db > min && db < max),
    ].map((db) => format(db).length)
  );

export const incrementFor = (
  event: { altKey: boolean; shiftKey: boolean },
  step: number,
  fineStep: number,
  largeStep: number
) => {
  if (event.altKey) {
    return fineStep;
  }
  return event.shiftKey ? largeStep : step;
};

export const thumbVariants = tv({
  base: "block shrink-0 bg-background shadow-sm ring-1 ring-foreground/15 outline-hidden transition-[box-shadow] hover:ring-4 hover:ring-ring/30 focus-visible:ring-4 focus-visible:ring-ring/40 data-disabled:pointer-events-none data-dragging:ring-4 data-dragging:ring-ring/30",
  compoundVariants: [
    {
      class:
        "h-[calc(var(--fader-thumb-size)*1.6)] w-[calc(var(--fader-thumb-size)*0.7)] bg-[linear-gradient(to_right,transparent_calc(50%-0.5px),var(--foreground)_calc(50%-0.5px),var(--foreground)_calc(50%+0.5px),transparent_calc(50%+0.5px))]",
      orientation: "horizontal",
      variant: "console",
    },
    {
      class:
        "h-[calc(var(--fader-thumb-size)*0.7)] w-[calc(var(--fader-thumb-size)*1.8)] bg-[linear-gradient(to_bottom,transparent_calc(50%-0.5px),var(--foreground)_calc(50%-0.5px),var(--foreground)_calc(50%+0.5px),transparent_calc(50%+0.5px))]",
      orientation: "vertical",
      variant: "console",
    },
  ],
  defaultVariants: {
    orientation: "horizontal",
    variant: "default",
  },
  variants: {
    orientation: {
      horizontal: "",
      vertical: "",
    },
    variant: {
      console: "rounded-sm border border-border",
      default: "size-(--fader-thumb-size) rounded-full",
    },
  },
});

export const faderVariants = tv({
  base: "group/fader relative flex touch-none gap-2 select-none data-disabled:opacity-50",
  defaultVariants: {
    orientation: "horizontal",
    size: "default",
  },
  variants: {
    orientation: {
      horizontal: "w-full flex-col",
      vertical: "h-full min-h-32 flex-row justify-center",
    },
    size: {
      default: "[--fader-thumb-size:1rem] [--fader-track-size:0.25rem]",
      lg: "[--fader-thumb-size:1.25rem] [--fader-track-size:0.375rem]",
      sm: "[--fader-thumb-size:0.75rem] [--fader-track-size:0.1875rem]",
    },
  },
});
