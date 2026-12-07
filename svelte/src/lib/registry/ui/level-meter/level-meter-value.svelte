<script lang="ts" module>
  import type { DbReadoutProps } from "$lib/registry/ui/db-readout/index.js";

  export type LevelMeterValueProps = Omit<DbReadoutProps, "source" | "value">;
</script>

<script lang="ts">
  import { DbReadout, readChannel } from "$lib/registry/ui/db-readout/index.js";

  import { useLevelMeter } from "./context.js";

  let {
    ref = $bindable(null),
    class: className = "text-muted-foreground text-xs",
    ...restProps
  }: LevelMeterValueProps = $props();

  const meter = useLevelMeter("LevelMeterValue");
  // Declarative levels only change on render, so show them as a value. A
  // stream keeps its live readout, which falls to −∞ when it stops.
  const value = $derived(
    meter.declared
      ? readChannel(
          meter.declared,
          restProps.measure ?? "peak",
          restProps.channel ?? "max"
        )
      : undefined
  );
</script>

<DbReadout
  bind:ref
  class={className}
  floorDb={meter.minDb}
  source={meter.declared ? null : meter.frames}
  {value}
  {...restProps}
/>
