<svelte:options namespace="svg" />

<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  export type KnobPointerProps = SVGAttributes<SVGLineElement> & {
    ref?: SVGLineElement | null;
  };
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { CENTER, pointAt, RADIUS, useDial } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: KnobPointerProps = $props();

  const dial = useDial("KnobPointer");
  const inner = $derived(pointAt(dial.angle, RADIUS * 0.3));
  const outer = $derived(pointAt(dial.angle, RADIUS * 0.72));
</script>

<circle
  class="fill-muted stroke-border"
  cx={CENTER}
  cy={CENTER}
  r={RADIUS * 0.8}
  stroke-width={1}
/>
<line
  bind:this={ref}
  class={cn("stroke-foreground", className)}
  data-slot="knob-pointer"
  stroke-linecap="round"
  stroke-width={6}
  x1={inner.x}
  x2={outer.x}
  y1={inner.y}
  y2={outer.y}
  {...restProps}
/>
