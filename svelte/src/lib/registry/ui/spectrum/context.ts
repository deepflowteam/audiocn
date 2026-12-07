import { createContext } from "svelte";

import type { Taper, VisualFrame } from "$lib/registry/lib/audio/types.js";

/** A mutable holder, the counterpart of a React ref object. */
export interface Box<T> {
  current: T;
}

export type SpectrumVariant = "bars" | "line" | "area";

export interface SpectrumContextValue {
  readonly minDb: number;
  readonly maxDb: number;
  readonly minHz: number;
  readonly maxHz: number;
  readonly frequencyTaper: Taper;
  readonly variant: SpectrumVariant;
  readonly peakHold: boolean;
  readonly grid: boolean;
  readonly frameRef: Box<VisualFrame | null>;
  /** Bumped on every frame, so each canvas knows whether it has painted it. */
  readonly versionRef: Box<number>;
}

const [getSpectrum, setSpectrum] = createContext<SpectrumContextValue>();

export { setSpectrum };

export const useSpectrum = (part: string): SpectrumContextValue => {
  try {
    return getSpectrum();
  } catch {
    throw new Error(`${part} must be used inside Spectrum.`);
  }
};

export const formatHz = (hz: number) =>
  hz >= 1000 ? `${hz / 1000}k` : String(hz);

export const formatLevel = (db: number) => String(Math.round(db));
