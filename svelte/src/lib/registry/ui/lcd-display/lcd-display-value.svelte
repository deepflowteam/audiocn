<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface LcdDisplayValueProps extends WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  > {
    /** Announce changes to screen readers (`aria-live="polite"`). Default false. */
    live?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { FLICKER, watchChangeFlicker } from "./context.js";

  /** Bright, glowing text that flickers when it changes. */
  let {
    live = false,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplayValueProps = $props();

  $effect(() => {
    if (ref) {
      return watchChangeFlicker(ref);
    }
  });
</script>

<span
  bind:this={ref}
  aria-live={live ? "polite" : undefined}
  class={cn("text-(--lcd-display-lit) tabular-nums", FLICKER, className)}
  data-slot="lcd-display-value"
  {...restProps}
>
  {@render children?.()}
</span>
