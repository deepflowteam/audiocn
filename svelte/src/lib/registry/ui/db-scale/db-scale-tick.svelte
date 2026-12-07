<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface DbScaleTickProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    value: number;
    /** Major ticks are longer. Default true. */
    major?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { alignClass, markClass, useDbScale } from "./context.js";

  let {
    value,
    major = true,
    ref = $bindable(null),
    class: className,
    style,
    children,
    ...restProps
  }: DbScaleTickProps = $props();

  const scale = useDbScale();
  const position = $derived(scale.taper.toPosition(value));
  const horizontal = $derived(scale.orientation === "horizontal");
  const reversed = $derived(scale.side === "start");
</script>

<div
  bind:this={ref}
  class={cn(
    "absolute flex items-center gap-0.5",
    horizontal
      ? "top-0 left-(--tick-position) h-full flex-col"
      : "bottom-(--tick-position) left-0 w-full flex-row",
    reversed && (horizontal ? "flex-col-reverse" : "flex-row-reverse"),
    alignClass(scale.orientation, position),
    className
  )}
  data-major={major ? "" : undefined}
  data-slot="db-scale-tick"
  data-value={value}
  style="--tick-position: {position * 100}%; {style ?? ''}"
  {...restProps}
>
  <span
    class={cn("shrink-0 bg-border", markClass(horizontal, major))}
    data-slot="db-scale-mark"
  ></span>
  {#if scale.labels}
    <span
      class={cn(
        "data-hidden:invisible",
        // Right-aligned so the last digits of a vertical scale line up.
        !horizontal && "flex-1 text-end"
      )}
      data-slot="db-scale-label"
    >
      {#if children}{@render children()}{:else}{scale.format(value)}{/if}
    </span>
  {/if}
</div>
