<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type ParameterSliderValueProps = WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { quantizeValue, useParameterSlider, widestValue } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    style,
    ...restProps
  }: ParameterSliderValueProps = $props();

  const slider = useParameterSlider("ParameterSliderValue");
  const valueWidth = $derived(
    widestValue(slider.format, slider.taper, (next) =>
      quantizeValue(next, slider.min, slider.max, slider.step)
    )
  );
</script>

<span
  bind:this={ref}
  class={cn(
    "inline-block min-w-(--parameter-value-width) text-end font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums",
    className
  )}
  data-slot="parameter-slider-value"
  style="--parameter-value-width: {valueWidth}ch; {style ?? ''}"
  {...restProps}
>
  {slider.format(slider.value)}
</span>
