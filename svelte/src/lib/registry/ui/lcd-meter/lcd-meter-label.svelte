<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdMeterLabelProps = WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  /** Dim text naming a channel, in a column a whole number of dots wide. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterLabelProps = $props();
</script>

<span
  bind:this={ref}
  class={cn(
    "col-start-1 min-w-[round(up,_1.5em,_var(--lcd-display-pitch))] text-(--lcd-display-ink-dim)",
    className
  )}
  data-slot="lcd-meter-label"
  {...restProps}
>
  {@render children?.()}
</span>
