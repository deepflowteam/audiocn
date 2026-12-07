<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdMeterHoldProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  /** One lit segment at the held peak, hidden at silence. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterHoldProps = $props();
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "absolute inset-y-0 left-[calc(round(up,_var(--meter-hold)_*_100%,_var(--lcd-meter-period))_-_var(--lcd-meter-period))] w-(--lcd-meter-segment) bg-(--lcd-display-lit) opacity-[calc(var(--meter-hold)_*_1000)]",
    className
  )}
  data-slot="lcd-meter-hold"
  {...restProps}
>
  {@render children?.()}
</div>
