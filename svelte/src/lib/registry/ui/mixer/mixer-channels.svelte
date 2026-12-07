<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface MixerChannelsProps extends WithElementRef<
    HTMLAttributes<HTMLDivElement>
  > {
    /** Scroll along the strip axis when strips overflow. Default true. */
    scrollable?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { focusNeighbour, useMixerPart } from "./context.js";

  let {
    scrollable = true,
    ref = $bindable(null),
    class: className,
    children,
    onkeydowncapture,
    ...restProps
  }: MixerChannelsProps = $props();

  const mixer = useMixerPart("MixerChannels");

  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }
  ) => {
    onkeydowncapture?.(event);
    if (event.defaultPrevented || !(event.ctrlKey || event.metaKey)) {
      return;
    }
    const horizontal = mixer.orientation === "horizontal";
    const previous = horizontal ? "ArrowUp" : "ArrowLeft";
    const next = horizontal ? "ArrowDown" : "ArrowRight";
    let direction = 0;
    if (event.key === previous) {
      direction = -1;
    } else if (event.key === next) {
      direction = 1;
    }
    if (direction !== 0 && focusNeighbour(event, direction)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
</script>

<div
  bind:this={ref}
  class={cn(
    "flex min-h-0 min-w-0 gap-(--mixer-gap) [grid-area:channels]",
    mixer.orientation === "horizontal" ? "flex-col" : "flex-row",
    scrollable &&
      (mixer.orientation === "horizontal"
        ? "overflow-y-auto"
        : "overflow-x-auto"),
    "empty:hidden",
    className
  )}
  data-slot="mixer-channels"
  onkeydowncapture={handleKeyDown}
  {...restProps}
>
  {@render children?.()}
</div>
