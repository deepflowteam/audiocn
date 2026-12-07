import Label from "./fader-label.svelte";
import Range from "./fader-range.svelte";
import Reset from "./fader-reset.svelte";
import Scale from "./fader-scale.svelte";
import Thumb from "./fader-thumb.svelte";
import Track from "./fader-track.svelte";
import Value from "./fader-value.svelte";
import Root from "./fader.svelte";

export { faderVariants } from "./context.js";
export type { FaderChangeDetails, FaderChangeReason } from "./context.js";
export type { FaderProps } from "./fader.svelte";
export type { FaderLabelProps } from "./fader-label.svelte";
export type { FaderRangeProps } from "./fader-range.svelte";
export type { FaderResetProps } from "./fader-reset.svelte";
export type { FaderScaleProps } from "./fader-scale.svelte";
export type { FaderThumbProps } from "./fader-thumb.svelte";
export type { FaderTrackProps } from "./fader-track.svelte";
export type { FaderValueProps } from "./fader-value.svelte";

export {
  Label,
  Label as FaderLabel,
  Range,
  Range as FaderRange,
  Reset,
  Reset as FaderReset,
  Root,
  Root as Fader,
  Scale,
  Scale as FaderScale,
  Thumb,
  Thumb as FaderThumb,
  Track,
  Track as FaderTrack,
  Value,
  Value as FaderValue,
};
