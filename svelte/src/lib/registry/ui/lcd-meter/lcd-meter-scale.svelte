<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface LcdMeterScaleProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLDivElement>>
  > {
    /** Tick values. Default: 48, 24, 12, 6, 3 and 0 below, inside the range. */
    ticks?: number[];
    /** Text for each tick. Default: the magnitude, with a plus above 0. */
    format?: (db: number) => string;
    /** Print a bracket over the clip zone. Default true. */
    bracket?: boolean;
  }
</script>

<script lang="ts">
  import { DbScale } from "$lib/registry/ui/db-scale/index.js";
  import { useLevelMeter } from "$lib/registry/ui/level-meter/index.js";
  import { cn } from "$lib/utils.js";

  import { DEFAULT_TICKS, ON_GRID, PERIOD, printMagnitude } from "./context.js";

  /** Dim numbers under the tracks, and a bracket over the clip zone. */
  let {
    ticks,
    format = printMagnitude,
    bracket = true,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LcdMeterScaleProps = $props();

  const meter = useLevelMeter("LcdMeterScale");

  const clipFromDb = $derived.by(() => {
    let from = Number.POSITIVE_INFINITY;
    for (const zone of meter.zones) {
      if (zone.zone === "clip") {
        from = Math.min(from, zone.fromDb);
      }
    }
    return from;
  });
  const showBracket = $derived(bracket && clipFromDb < meter.maxDb);
</script>

<div
  bind:this={ref}
  class={cn(
    "col-start-2 flex flex-col gap-(--lcd-display-pitch)",
    PERIOD,
    ON_GRID,
    className
  )}
  data-slot="lcd-meter-scale"
  {...restProps}
>
  {#if showBracket}
    <div
      aria-hidden="true"
      class="relative h-[calc(var(--lcd-display-pitch)*2)]"
      data-slot="lcd-meter-bracket"
      style="--lcd-meter-bracket-start: {meter.taper
        .toPosition(clipFromDb)
        .toFixed(4)}"
    >
      <!-- Starts where the first segment of the zone does. -->
      <div
        class="absolute inset-y-0 right-0 left-[round(down,_var(--lcd-meter-bracket-start)_*_100%,_var(--lcd-meter-period))] border-x-(length:--lcd-display-pitch) border-t-(length:--lcd-display-pitch) border-(--lcd-display-ink-dim)"
      ></div>
    </div>
  {/if}
  <DbScale
    class="h-[round(up,_1em,_var(--lcd-display-pitch))] text-[0.75em] text-(--lcd-display-ink-dim) [&_[data-slot=db-scale-mark]]:hidden"
    {format}
    maxDb={meter.maxDb}
    minDb={meter.minDb}
    orientation="horizontal"
    taper={meter.taper}
    ticks={ticks ??
      DEFAULT_TICKS.filter(
        (tick) => tick >= meter.minDb && tick <= meter.maxDb
      )}
  />
</div>
