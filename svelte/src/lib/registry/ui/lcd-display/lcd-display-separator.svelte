<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdDisplaySeparatorProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  /** A dotted rule between rows. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplaySeparatorProps = $props();
</script>

<div
  bind:this={ref}
  class={cn(
    "h-(--lcd-display-pitch) shrink-0 bg-[radial-gradient(circle,var(--lcd-display-ink-dim)_45%,transparent_55%)] bg-size-[calc(var(--lcd-display-pitch)*2)_var(--lcd-display-pitch)]",
    className
  )}
  data-slot="lcd-display-separator"
  role="separator"
  {...restProps}
>
  {@render children?.()}
</div>
