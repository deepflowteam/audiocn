<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdMeterTrackProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>
  >;
</script>

<script lang="ts">
  import { useLcdDisplay } from "$lib/registry/ui/lcd-display/index.js";
  import { cn } from "$lib/utils.js";

  import { DOT_MASK, ON_GRID, PERIOD, SEGMENT_MASK } from "./context.js";

  /** The unlit segments, which the bar and the held peak light. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterTrackProps = $props();

  const display = useLcdDisplay();
  const matrix = $derived(display?.matrix ?? true);
</script>

<div
  bind:this={ref}
  class={cn(
    "relative col-start-2 h-(--lcd-meter-thickness)",
    PERIOD,
    ON_GRID,
    !matrix && DOT_MASK,
    className
  )}
  data-slot="lcd-meter-track"
  {...restProps}
>
  <div
    class={cn("absolute inset-0 bg-(--lcd-meter-unlit)", SEGMENT_MASK)}
    data-slot="lcd-meter-segments"
  >
    {@render children?.()}
  </div>
</div>
