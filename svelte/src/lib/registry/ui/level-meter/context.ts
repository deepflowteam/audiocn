import { createContext } from "svelte";
import { tv } from "tailwind-variants";
import type { VariantProps } from "tailwind-variants";

import type {
  FrameSource,
  MeterFrame,
  MeterZone,
  Orientation,
  Taper,
} from "$lib/registry/lib/audio/types.js";

export type LevelMeterVariant = "solid" | "segmented" | "gradient";

/** What `bind:this` on a LevelMeter exposes; React's `actionsRef`. */
export interface LevelMeterActions {
  /** Paint a frame directly, for callers that own their own frame loop. */
  paint: (frame: MeterFrame) => void;
  /** Drop the level and the peak hold to silence. */
  reset: () => void;
}

export interface LevelMeterContextValue {
  readonly orientation: Orientation;
  readonly variant: LevelMeterVariant;
  readonly minDb: number;
  readonly maxDb: number;
  readonly taper: Taper;
  readonly zones: MeterZone[];
  /** Tracks the meter shows: declared, seen in the frames, or `channelCount`. */
  readonly channelCount: number;
  readonly frames: FrameSource<MeterFrame>;
  /** The declarative levels, when the meter has values instead of a source. */
  readonly declared: MeterFrame | null;
  registerChannel: (index: number, element: HTMLElement | null) => void;
}

const [getLevelMeter, setLevelMeter] = createContext<LevelMeterContextValue>();

export { setLevelMeter };

/** The surrounding meter's range, scale and frames, for parts built on it. */
export const useLevelMeter = (part: string): LevelMeterContextValue => {
  try {
    return getLevelMeter();
  } catch {
    throw new Error(`${part} must be used inside LevelMeter.`);
  }
};

export const levelMeterVariants = tv({
  // Animated bars and peak markers must not become the page's scroll anchor.
  base: "group/level-meter flex gap-2 [--meter-gap:0.25rem] [overflow-anchor:none] data-dimmed:opacity-50",
  defaultVariants: {
    orientation: "horizontal",
    size: "default",
  },
  variants: {
    orientation: {
      horizontal:
        "w-full flex-row items-center [--meter-scale-size:1rem] has-[[data-slot=db-scale]]:pb-[calc(var(--meter-scale-size)+var(--meter-gap))]",
      vertical: "min-h-32 flex-col items-center",
    },
    size: {
      default: "[--meter-thickness:0.5rem]",
      lg: "[--meter-thickness:0.75rem]",
      sm: "[--meter-thickness:0.25rem]",
    },
  },
});

export type LevelMeterSize = NonNullable<
  VariantProps<typeof levelMeterVariants>["size"]
>;
