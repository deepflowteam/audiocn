<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export type VolumeControlValueProps = WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLSpanElement>>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { PERCENT, useVolumeControl } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: VolumeControlValueProps = $props();

  const control = useVolumeControl("VolumeControlValue");
</script>

<span
  bind:this={ref}
  class={cn(
    "w-9 shrink-0 text-end font-mono text-xs text-muted-foreground tabular-nums",
    className
  )}
  data-slot="volume-control-value"
  {...restProps}
>
  {control.muted ? "0%" : `${Math.round(control.position * PERCENT)}%`}
</span>
