<script lang="ts" module>
  import type { DbScaleProps } from "$lib/registry/ui/db-scale/index.js";

  export type LevelMeterScaleProps = Omit<
    DbScaleProps,
    "minDb" | "maxDb" | "taper" | "orientation"
  >;
</script>

<script lang="ts">
  import { DbScale } from "$lib/registry/ui/db-scale/index.js";
  import { cn } from "$lib/utils.js";

  import { useLevelMeter } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LevelMeterScaleProps = $props();

  const meter = useLevelMeter("LevelMeterScale");
</script>

<!-- Horizontal meters reserve space below the tracks for the scale. -->
<DbScale
  bind:ref
  class={cn(
    meter.orientation === "horizontal" &&
      "absolute top-[calc(100%+var(--meter-gap))] left-0 h-(--meter-scale-size)",
    className
  )}
  maxDb={meter.maxDb}
  minDb={meter.minDb}
  orientation={meter.orientation}
  taper={meter.taper}
  {...restProps}
/>
