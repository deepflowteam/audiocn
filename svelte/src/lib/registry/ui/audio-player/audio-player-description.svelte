<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type AudioPlayerDescriptionProps = WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: AudioPlayerDescriptionProps = $props();
</script>

<span
  bind:this={ref}
  class={cn("truncate text-xs text-muted-foreground", className)}
  data-slot="audio-player-description"
  {...restProps}
>
  {@render children?.()}
</span>
