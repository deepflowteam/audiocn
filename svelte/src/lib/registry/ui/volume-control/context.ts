import { createContext } from "svelte";

import type { Orientation } from "$lib/registry/lib/audio/types.js";

export const PERCENT = 100;
const LOW_LEVEL = 0.34;
const MEDIUM_LEVEL = 0.67;
const PERCEPTUAL_EXPONENT = 2;

export type VolumeLevel = "muted" | "low" | "medium" | "high";

/** Maps a volume (0..1 gain) to a slider position and back. */
export const curves = {
  linear: {
    toPosition: (volume: number) => volume,
    toVolume: (position: number) => position,
  },
  perceptual: {
    toPosition: (volume: number) => volume ** (1 / PERCEPTUAL_EXPONENT),
    toVolume: (position: number) => position ** PERCEPTUAL_EXPONENT,
  },
} as const;

export interface VolumeControlContextValue {
  readonly volume: number;
  readonly muted: boolean;
  readonly level: VolumeLevel;
  readonly position: number;
  readonly step: number;
  readonly orientation: Orientation;
  readonly disabled: boolean;
  setPosition: (position: number) => void;
  commit: () => void;
  toggleMuted: () => void;
}

const [getVolumeControl, setVolumeControl] =
  createContext<VolumeControlContextValue>();

export { setVolumeControl };

export const useVolumeControl = (part: string): VolumeControlContextValue => {
  try {
    return getVolumeControl();
  } catch {
    throw new Error(`${part} must be used inside VolumeControl.`);
  }
};

export const levelFor = (volume: number, muted: boolean): VolumeLevel => {
  if (muted || volume <= 0) {
    return "muted";
  }
  if (volume < LOW_LEVEL) {
    return "low";
  }
  if (volume < MEDIUM_LEVEL) {
    return "medium";
  }
  return "high";
};
