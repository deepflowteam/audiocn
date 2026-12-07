<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  import type { TrackListSize, TrackListVariant } from "./context.js";

  export interface TrackListProps extends WithElementRef<
    HTMLAttributes<HTMLUListElement>,
    HTMLUListElement
  > {
    size?: TrackListSize;
    variant?: TrackListVariant;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { moveFocus, trackListVariants } from "./context.js";

  let {
    size = "default",
    variant = "default",
    ref = $bindable(null),
    class: className,
    children,
    onkeydown,
    ...restProps
  }: TrackListProps = $props();
</script>

<ul
  bind:this={ref}
  class={cn(trackListVariants({ size, variant }), className)}
  data-size={size}
  data-slot="track-list"
  onkeydown={(event) => {
    onkeydown?.(event);
    if (!event.defaultPrevented) {
      moveFocus(event);
    }
  }}
  {...restProps}
>
  {@render children?.()}
</ul>
