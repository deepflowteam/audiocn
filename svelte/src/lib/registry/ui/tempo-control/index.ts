import Input from "./tempo-control-input.svelte";
import Tap from "./tempo-control-tap.svelte";
import Root from "./tempo-control.svelte";

export { tempoControlVariants } from "./context.js";
export type { TempoControlProps } from "./tempo-control.svelte";
export type { TempoControlInputProps } from "./tempo-control-input.svelte";
export type { TempoControlTapProps } from "./tempo-control-tap.svelte";

export {
  Input,
  Input as TempoControlInput,
  Root,
  Root as TempoControl,
  Tap,
  Tap as TempoControlTap,
};
