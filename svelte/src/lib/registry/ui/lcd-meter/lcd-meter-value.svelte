<script lang="ts" module>
  import type { LevelMeterValueProps } from "$lib/registry/ui/level-meter/index.js";

  export type LcdMeterValueProps = LevelMeterValueProps;
</script>

<script lang="ts">
  import { LevelMeterValue } from "$lib/registry/ui/level-meter/index.js";
  import { cn } from "$lib/utils.js";

  import { useLcdMeterChannel } from "./context.js";

  /**
   * The level in bright digits, without a unit. Inside a channel it shows that
   * channel, elsewhere the loudest one.
   */
  let {
    channel,
    unit = false,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LcdMeterValueProps = $props();

  const index = useLcdMeterChannel();
</script>

<!-- The readout sizes itself in ch; 1.2 adds the screen's 0.12em of tracking
     per character of a 0.6em mono digit, so it never changes width. -->
<LevelMeterValue
  bind:ref
  channel={channel ?? index ?? "max"}
  class={cn(
    "col-start-3 min-w-[calc(var(--db-readout-width)*1.2)] font-(family-name:--lcd-display-font) text-(--lcd-display-lit)",
    className
  )}
  data-slot="lcd-meter-value"
  {unit}
  {...restProps}
/>
