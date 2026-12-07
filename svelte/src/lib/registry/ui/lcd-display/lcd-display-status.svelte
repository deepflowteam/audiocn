<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface LcdDisplayStatusProps extends WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  > {
    /** `idle` blinks slowly, `busy` quickly, `off` shows nothing lit. Default `idle`. */
    state?: "idle" | "busy" | "off";
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  /** The blinking pixel in the bottom-right corner of the screen. */
  let {
    state = "idle",
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplayStatusProps = $props();
</script>

<span
  bind:this={ref}
  aria-hidden="true"
  class={cn(
    "absolute right-2 bottom-2 size-1.5 animate-pulse bg-(--lcd-display-lit) data-[state=busy]:[animation-duration:0.6s] data-[state=off]:animate-none data-[state=off]:bg-(--lcd-display-ink-unlit) motion-reduce:animate-none",
    className
  )}
  data-slot="lcd-display-status"
  data-state={state}
  {...restProps}
>
  {@render children?.()}
</span>
