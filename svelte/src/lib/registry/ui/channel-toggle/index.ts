import Root from "./channel-toggle.svelte";
import type { ChannelToggleProps } from "./channel-toggle.svelte";
import MonitorToggle from "./monitor-toggle.svelte";
import MuteToggle from "./mute-toggle.svelte";
import SoloToggle from "./solo-toggle.svelte";

export { channelToggleVariants } from "./variants.js";
export type { ChannelToggleVariants } from "./variants.js";
export type { ChannelToggleProps };
export type ChannelTogglePresetProps = Omit<ChannelToggleProps, "tone">;

export { MonitorToggle, MuteToggle, Root, Root as ChannelToggle, SoloToggle };
