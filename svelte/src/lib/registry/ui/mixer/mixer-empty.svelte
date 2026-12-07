<script lang="ts">
  import type { HTMLAttributes } from "svelte/elements";

  import { cn } from "$lib/utils.js";
  import type { WithElementRef } from "$lib/utils.js";

  import { useMixerPart } from "./context.js";

  /** Shown when `MixerChannels` renders nothing. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

  useMixerPart("MixerEmpty");
</script>

<div
  bind:this={ref}
  class={cn(
    "hidden min-h-24 items-center justify-center rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground [grid-area:channels] group-has-[[data-slot=mixer-channels]:empty]/mixer:flex",
    className
  )}
  data-slot="mixer-empty"
  {...restProps}
>
  {@render children?.()}
</div>
