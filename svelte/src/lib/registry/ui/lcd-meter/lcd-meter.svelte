<script lang="ts" module>
  import type { LevelMeterProps } from "$lib/registry/ui/level-meter/index.js";

  export type LcdMeterProps = Omit<
    LevelMeterProps,
    "orientation" | "segments" | "size" | "variant"
  >;
</script>

<script lang="ts">
  import type { MeterFrame } from "$lib/registry/lib/audio/types.js";
  import { useLcdDisplay } from "$lib/registry/ui/lcd-display/index.js";
  import { LevelMeter } from "$lib/registry/ui/level-meter/index.js";
  import { cn } from "$lib/utils.js";

  import { lcdMeterVariants, watchDotGrid } from "./context.js";
  import LcdMeterRows from "./lcd-meter-rows.svelte";

  /**
   * A level meter drawn on an `LcdDisplay`'s screen: block segments in the
   * display's ink, a held peak, readouts, a scale and a CLIP flag. Metering is
   * `LevelMeter`'s; the size and colours come from the display. The `audio`
   * taper gives the loud end of the range most of the track, like a recorder.
   */
  let {
    taper = "audio",
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterProps = $props();

  const found = useLcdDisplay();
  if (!found) {
    throw new Error("LcdMeter must be used inside LcdDisplay.");
  }
  const display = found;

  let meter = $state<LevelMeter>();

  $effect(() => {
    if (ref) {
      return watchDotGrid(ref);
    }
  });

  /** Paint a frame directly, for callers that own their own frame loop. */
  export const paint = (frame: MeterFrame) => {
    meter?.paint(frame);
  };

  /** Drop the level and the peak hold to silence. */
  export const reset = () => {
    meter?.reset();
  };
</script>

<LevelMeter
  bind:this={meter}
  bind:ref
  class={cn(
    lcdMeterVariants({ size: display.size }),
    "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-[calc(var(--lcd-display-pitch)*4)] gap-y-[calc(var(--lcd-display-pitch)*2)] pt-[calc(0.75rem_+_var(--lcd-meter-nudge-y))] pb-3 has-[[data-slot=db-scale]]:pb-3",
    className
  )}
  data-slot="lcd-meter"
  orientation="horizontal"
  size={display.size}
  {taper}
  {...restProps}
>
  {#if children}
    {@render children()}
  {:else}
    <LcdMeterRows />
  {/if}
</LevelMeter>
