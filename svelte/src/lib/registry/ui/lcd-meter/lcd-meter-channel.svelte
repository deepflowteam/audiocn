<script lang="ts" module>
  import type { LevelMeterChannelProps } from "$lib/registry/ui/level-meter/index.js";

  export type LcdMeterChannelProps = LevelMeterChannelProps;
</script>

<script lang="ts">
  import { LevelMeterChannel } from "$lib/registry/ui/level-meter/index.js";
  import { cn } from "$lib/utils.js";

  import { setLcdMeterChannel } from "./context.js";

  /** One row of the meter: a label, a track and a readout for one channel. */
  let {
    index = 0,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdMeterChannelProps = $props();

  setLcdMeterChannel({
    get index() {
      return index;
    },
  });
</script>

<LevelMeterChannel
  bind:ref
  class={cn("col-span-full grid grid-cols-subgrid items-center", className)}
  data-slot="lcd-meter-channel"
  {index}
  {...restProps}
>
  {@render children?.()}
</LevelMeterChannel>
