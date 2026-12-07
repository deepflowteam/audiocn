import { createContext } from "svelte";

import { clamp } from "$lib/registry/lib/audio/decibels.js";
import type { Taper } from "$lib/registry/lib/audio/types.js";

export const POSITION_STEP = 0.0005;
const PRECISION = 1e6;

export type ParameterChangeReason = "drag" | "keyboard" | "input" | "reset";

export interface ParameterChangeDetails {
  reason: ParameterChangeReason;
  event?: Event;
}

export interface ParameterMark {
  value: number;
  label?: string;
}

export interface ParameterSliderContextValue {
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly largeStep: number;
  readonly unit: string | undefined;
  readonly decimals: number;
  readonly resetValue: number;
  readonly position: number;
  readonly originPosition: number;
  readonly taper: Taper;
  readonly disabled: boolean;
  readonly marks: ParameterMark[] | undefined;
  readonly labelId: string;
  readonly descriptionId: string;
  format: (value: number) => string;
  change: (value: number, details: ParameterChangeDetails) => void;
  commit: (value: number) => void;
  commitLatest: () => void;
  handleKeyDown: (event: KeyboardEvent) => void;
}

const [getParameterSlider, setParameterSlider] =
  createContext<ParameterSliderContextValue>();

export { setParameterSlider };

export const useParameterSlider = (
  part: string
): ParameterSliderContextValue => {
  try {
    return getParameterSlider();
  } catch {
    throw new Error(`${part} must be used inside ParameterSlider.`);
  }
};

export const decimalsOf = (step: number) => {
  const text = String(step);
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
};

export const roundValue = (value: number) =>
  Math.round(value * PRECISION) / PRECISION;

/** The nearest step inside the range. */
export const quantizeValue = (
  value: number,
  min: number,
  max: number,
  step: number
) => roundValue(clamp(min + Math.round((value - min) / step) * step, min, max));

/** Points along the range sampled to find the widest value text. */
const WIDTH_SAMPLES = 24;

/** Characters in the widest value along the range, so the value keeps one width. */
export const widestValue = (
  format: (value: number) => string,
  taper: Taper,
  snap: (value: number) => number
) => {
  let widest = 0;
  for (let index = 0; index <= WIDTH_SAMPLES; index += 1) {
    const sample = snap(taper.toValue(index / WIDTH_SAMPLES));
    widest = Math.max(widest, format(sample).length);
  }
  return widest;
};
