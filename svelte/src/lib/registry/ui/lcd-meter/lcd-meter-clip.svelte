<script lang="ts" module>
  import type { LevelMeterClipProps } from "$lib/registry/ui/level-meter/index.js";

  export type LcdMeterClipProps = LevelMeterClipProps;
</script>

<script lang="ts">
  import { LevelMeterClip } from "$lib/registry/ui/level-meter/index.js";
  import { cn } from "$lib/utils.js";

  /** A CLIP flag: an unlit ghost that inverts while the clip hold is on. */
  let {
    ref = $bindable(null),
    class: className,
    children: label,
    ...restProps
  }: LcdMeterClipProps = $props();
</script>

<LevelMeterClip
  bind:ref
  class={cn(
    "col-start-3 h-auto self-end justify-self-end rounded-sm px-1 py-0.5 text-[0.75em] font-normal text-(--lcd-meter-unlit) uppercase transition-none hover:bg-transparent focus-visible:ring-1 focus-visible:ring-(--lcd-display-lit) data-clipping:bg-(--lcd-display-lit) data-clipping:text-(--lcd-display-glass)",
    className
  )}
  data-slot="lcd-meter-clip"
  {...restProps}
>
  {#if label}{@render label()}{:else}Clip{/if}
</LevelMeterClip>
