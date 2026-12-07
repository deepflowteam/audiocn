import Root from "./db-scale.svelte";
import Tick from "./db-scale-tick.svelte";

export { thinDbScaleLabels } from "./context.js";
export type { DbScaleProps } from "./db-scale.svelte";
export type { DbScaleTickProps } from "./db-scale-tick.svelte";

export { Root, Root as DbScale, Tick, Tick as DbScaleTick };
