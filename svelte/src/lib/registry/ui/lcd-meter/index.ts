import type { LevelMeterActions } from "$lib/registry/ui/level-meter/index.js";

import Bar from "./lcd-meter-bar.svelte";
import Channel from "./lcd-meter-channel.svelte";
import Clip from "./lcd-meter-clip.svelte";
import Hold from "./lcd-meter-hold.svelte";
import Label from "./lcd-meter-label.svelte";
import Scale from "./lcd-meter-scale.svelte";
import Track from "./lcd-meter-track.svelte";
import Value from "./lcd-meter-value.svelte";
import Root from "./lcd-meter.svelte";

export { lcdMeterVariants } from "./context.js";
export type { LcdMeterProps } from "./lcd-meter.svelte";
export type { LcdMeterBarProps } from "./lcd-meter-bar.svelte";
export type { LcdMeterChannelProps } from "./lcd-meter-channel.svelte";
export type { LcdMeterClipProps } from "./lcd-meter-clip.svelte";
export type { LcdMeterScaleProps } from "./lcd-meter-scale.svelte";
export type { LcdMeterValueProps } from "./lcd-meter-value.svelte";

/** What `bind:this` on an LcdMeter exposes: the level meter's actions. */
export type LcdMeterActions = LevelMeterActions;

export {
  Bar,
  Bar as LcdMeterBar,
  Channel,
  Channel as LcdMeterChannel,
  Clip,
  Clip as LcdMeterClip,
  Hold,
  Hold as LcdMeterHold,
  Label,
  Label as LcdMeterLabel,
  Root,
  Root as LcdMeter,
  Scale,
  Scale as LcdMeterScale,
  Track,
  Track as LcdMeterTrack,
  Value,
  Value as LcdMeterValue,
};
