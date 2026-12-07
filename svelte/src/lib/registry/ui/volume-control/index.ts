import Mute from "./volume-control-mute.svelte";
import Slider from "./volume-control-slider.svelte";
import Value from "./volume-control-value.svelte";
import Root from "./volume-control.svelte";

export type { VolumeLevel } from "./context.js";
export type { VolumeControlProps } from "./volume-control.svelte";
export type { VolumeControlMuteProps } from "./volume-control-mute.svelte";
export type { VolumeControlSliderProps } from "./volume-control-slider.svelte";
export type { VolumeControlValueProps } from "./volume-control-value.svelte";

export {
  Mute,
  Mute as VolumeControlMute,
  Root,
  Root as VolumeControl,
  Slider,
  Slider as VolumeControlSlider,
  Value,
  Value as VolumeControlValue,
};
