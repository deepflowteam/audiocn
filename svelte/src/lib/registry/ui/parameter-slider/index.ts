import Control from "./parameter-slider-control.svelte";
import Description from "./parameter-slider-description.svelte";
import Header from "./parameter-slider-header.svelte";
import Input from "./parameter-slider-input.svelte";
import Label from "./parameter-slider-label.svelte";
import Marks from "./parameter-slider-marks.svelte";
import Reset from "./parameter-slider-reset.svelte";
import Value from "./parameter-slider-value.svelte";
import Root from "./parameter-slider.svelte";

export type {
  ParameterChangeDetails,
  ParameterChangeReason,
  ParameterMark,
} from "./context.js";
export type { ParameterSliderProps } from "./parameter-slider.svelte";
export type { ParameterSliderControlProps } from "./parameter-slider-control.svelte";
export type { ParameterSliderInputProps } from "./parameter-slider-input.svelte";
export type { ParameterSliderResetProps } from "./parameter-slider-reset.svelte";

export {
  Control,
  Control as ParameterSliderControl,
  Description,
  Description as ParameterSliderDescription,
  Header,
  Header as ParameterSliderHeader,
  Input,
  Input as ParameterSliderInput,
  Label,
  Label as ParameterSliderLabel,
  Marks,
  Marks as ParameterSliderMarks,
  Reset,
  Reset as ParameterSliderReset,
  Root,
  Root as ParameterSlider,
  Value,
  Value as ParameterSliderValue,
};
