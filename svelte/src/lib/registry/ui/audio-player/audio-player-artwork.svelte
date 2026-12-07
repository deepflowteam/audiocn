<script lang="ts" module>
  import type { HTMLImgAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type AudioPlayerArtworkProps = WithElementRef<
    HTMLImgAttributes,
    HTMLImageElement
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    alt = "",
    ...restProps
  }: AudioPlayerArtworkProps = $props();
</script>

<img
  bind:this={ref}
  {alt}
  class={cn("size-12 shrink-0 rounded-lg bg-muted object-cover", className)}
  data-slot="audio-player-artwork"
  {...restProps}
/>
