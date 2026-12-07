<svelte:options namespace="svg" />

<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  export type KnobRangeProps = SVGAttributes<SVGPathElement> & {
    ref?: SVGPathElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { angleFor, arcPath, useKnob } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: KnobRangeProps = $props();

  const knob = useKnob("KnobRange");
</script>

<path
  bind:this={ref}
  class={cn("stroke-primary", className)}
  d={arcPath(
    angleFor(knob.originPosition, knob.arc),
    angleFor(knob.position, knob.arc)
  )}
  data-slot="knob-range"
  fill="none"
  stroke-linecap="round"
  stroke-width={8}
  {...restProps}
/>
