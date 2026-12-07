<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface LcdMeterBarProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /** Which measurement this bar shows. Layer a `rms` and a `peak` bar for a dual meter. Default `peak`. */
    measure?: "peak" | "rms";
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  /** The lit segments. A segment lights whole or not at all. */
  let {
    measure = "peak",
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterBarProps = $props();
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "absolute inset-0 bg-(--lcd-display-lit) [clip-path:inset(0_calc(100%_-_round(up,_var(--lcd-meter-bar-level)_*_100%,_var(--lcd-meter-period)))_0_0)]",
    measure === "rms"
      ? "[--lcd-meter-bar-level:var(--meter-rms)]"
      : "[--lcd-meter-bar-level:var(--meter-level)]",
    className
  )}
  data-measure={measure}
  data-slot="lcd-meter-bar"
  {...restProps}
>
  {@render children?.()}
</div>
