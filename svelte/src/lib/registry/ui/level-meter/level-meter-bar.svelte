<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface LevelMeterBarProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** Which measurement this bar shows. Layer a `rms` and a `peak` bar for a dual meter. Default `peak`. */
    measure?: "peak" | "rms";
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useLevelMeter } from "./context.js";

  let {
    measure = "peak",
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LevelMeterBarProps = $props();

  const meter = useLevelMeter("LevelMeterBar");
  const horizontal = $derived(meter.orientation === "horizontal");
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "absolute inset-0 overflow-hidden",
    measure === "rms"
      ? "[--meter-bar-level:var(--meter-rms)]"
      : "[--meter-bar-level:var(--meter-level)]",
    horizontal
      ? "translate-x-[calc((var(--meter-bar-level)_-_1)_*_100%)]"
      : "translate-y-[calc((1_-_var(--meter-bar-level))_*_100%)]",
    className
  )}
  data-measure={measure}
  data-slot="level-meter-bar"
  {...restProps}
>
  <div
    class={cn(
      "absolute inset-0 bg-(image:--meter-fill) mask-(--meter-mask)",
      horizontal
        ? "translate-x-[calc((1_-_var(--meter-bar-level))_*_100%)]"
        : "translate-y-[calc((var(--meter-bar-level)_-_1)_*_100%)]"
    )}
    data-slot="level-meter-fill"
  ></div>
</div>
