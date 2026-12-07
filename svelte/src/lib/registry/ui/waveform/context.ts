import { createContext } from "svelte";

import { formatTime } from "$lib/registry/lib/audio/time.js";

import type { Box } from "./painter.js";

export type WaveformVariant = "bars" | "line" | "mirror";

export interface WaveformContextValue {
  readonly peaks: ArrayLike<number> | null;
  readonly duration: number;
  readonly variant: WaveformVariant;
  readonly barWidth: number;
  readonly barGap: number;
  readonly barRadius: number;
  readonly loading: boolean;
  /** Current progress, 0..1, read by the canvas and cursor on every frame. */
  readonly progress: Box<number>;
  /** The hovered time, or null. Reactive. */
  readonly hover: number | null;
  /** Whether pointer seeking (and so the hover line) is on. */
  readonly interactive: boolean;
  timeToPosition: (time: number) => number;
}

const [getWaveform, setWaveform] = createContext<WaveformContextValue>();

export { setWaveform };

export const useWaveform = (part: string): WaveformContextValue => {
  try {
    return getWaveform();
  } catch {
    throw new Error(`${part} must be used inside Waveform.`);
  }
};

export const seekTarget = (
  key: string,
  current: number,
  amount: number,
  duration: number
): number | null => {
  const targets: Record<string, number> = {
    ArrowDown: current - amount,
    ArrowLeft: current - amount,
    ArrowRight: current + amount,
    ArrowUp: current + amount,
    End: duration,
    Home: 0,
  };
  return targets[key] ?? null;
};

export const defaultHoverFormat = (value: number): string => formatTime(value);

export const isInteractive = (
  interactive: boolean,
  disabled: boolean,
  loading: boolean,
  duration: number
): boolean => interactive && !disabled && !loading && duration > 0;
