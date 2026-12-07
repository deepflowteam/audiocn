<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type FaderRangeProps = WithElementRef<HTMLAttributes<HTMLDivElement>>;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useFader } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    style,
    children,
    ...restProps
  }: FaderRangeProps = $props();

  const fader = useFader("FaderRange");
  const start = $derived(Math.min(fader.originPosition, fader.position) * 100);
  const end = $derived(Math.max(fader.originPosition, fader.position) * 100);
</script>

<div
  bind:this={ref}
  class={cn(
    "absolute rounded-full bg-primary",
    fader.orientation === "horizontal"
      ? "inset-y-0 left-(--fader-range-start) w-(--fader-range-size)"
      : "inset-x-0 bottom-(--fader-range-start) h-(--fader-range-size)",
    className
  )}
  data-slot="fader-range"
  style="--fader-range-size: {end -
    start}%; --fader-range-start: {start}%; {style ?? ''}"
  {...restProps}
>
  {@render children?.()}
</div>
