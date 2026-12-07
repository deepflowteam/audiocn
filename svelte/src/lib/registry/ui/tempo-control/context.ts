import { createContext } from "svelte";
import { tv } from "tailwind-variants";

import type { NumberField } from "./number-field.svelte.js";

export interface TempoControlContextValue {
  readonly disabled: boolean;
  readonly readOnly: boolean;
  /** The BPM field the input renders. */
  readonly field: NumberField;
  resetTaps: () => void;
  tap: (event?: Event) => void;
}

const [getTempoControl, setTempoControl] =
  createContext<TempoControlContextValue>();

export { setTempoControl };

export const useTempoControl = (): TempoControlContextValue => {
  try {
    return getTempoControl();
  } catch {
    throw new Error("useTempoControl must be used inside TempoControl.");
  }
};

export const tempoControlVariants = tv({
  base: "group/tempo-control inline-flex items-center gap-2 data-disabled:opacity-50",
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "[--tempo-height:--spacing(8)]",
      lg: "[--tempo-height:--spacing(9)]",
      sm: "[--tempo-height:--spacing(7)]",
    },
  },
});
