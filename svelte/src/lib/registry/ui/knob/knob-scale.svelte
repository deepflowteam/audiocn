<svelte:options namespace="svg" />

<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  import type { WithoutChildren } from "$lib/utils.js";

  export interface KnobScaleProps extends WithoutChildren<
    Omit<SVGAttributes<SVGGElement>, "format">
  > {
    ref?: SVGGElement | null;
    /** Divisions across the arc; draws `ticks + 1` marks. Default 50. */
    ticks?: number;
    /** Every nth tick is long. Default 5. */
    majorEvery?: number;
    /** Every nth tick is numbered; 0 hides the numbers. Default 10. */
    labelEvery?: number;
    /** Text for each number. Default: the knob's `format`. */
    format?: (value: number) => string;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import {
    angleFor,
    pointAt,
    roundValue,
    SCALE,
    TICK_EPSILON,
    useKnob,
    useKnobDial,
  } from "./context.js";

  /** Tick marks and numbers around the dial, lit from `origin` to the value. */
  let {
    ticks = 50,
    majorEvery = 5,
    labelEvery = 10,
    format: formatProp,
    ref = $bindable(null),
    class: className,
    ...restProps
  }: KnobScaleProps = $props();

  const knob = useKnob("KnobScale");
  const dial = useKnobDial();
  const formatLabel = $derived(formatProp ?? knob.format);
  const litFrom = $derived(
    Math.min(knob.originPosition, knob.position) - TICK_EPSILON
  );
  const litTo = $derived(
    Math.max(knob.originPosition, knob.position) + TICK_EPSILON
  );
  const count = $derived(Math.max(1, Math.round(ticks)));
  // One step for the long ticks drawn and the detents they click on.
  const majorStep = $derived(Math.max(1, Math.round(majorEvery)));

  $effect(() => {
    const majors: number[] = [];
    for (let index = 0; index <= count; index += majorStep) {
      majors.push(index / count);
    }
    untrack(() => dial.setDetents(majors));
    return () => {
      untrack(() => dial.setDetents(null));
    };
  });

  const marks = $derived(
    Array.from({ length: count + 1 }, (_, index) => {
      const tickPosition = index / count;
      const angle = angleFor(tickPosition, knob.arc);
      const major = index % majorStep === 0;
      return {
        inner: pointAt(angle, major ? SCALE.majorInner : SCALE.minorInner),
        major,
        outer: pointAt(angle, major ? SCALE.majorOuter : SCALE.minorOuter),
        tickPosition,
      };
    })
  );

  const labels = $derived(
    labelEvery > 0
      ? Array.from(
          { length: Math.floor(count / labelEvery) + 1 },
          (_, index) => {
            const tickPosition = (index * labelEvery) / count;
            const angle = angleFor(tickPosition, knob.arc);
            return { angle, tickPosition, ...pointAt(angle, SCALE.label) };
          }
        )
      : []
  );
</script>

<g bind:this={ref} class={className} data-slot="knob-scale" {...restProps}>
  {#each marks as mark, index (index)}
    <line
      class="stroke-muted-foreground/45 data-active:stroke-foreground data-major:stroke-muted-foreground data-major:data-active:stroke-foreground"
      data-active={mark.tickPosition >= litFrom && mark.tickPosition <= litTo
        ? ""
        : undefined}
      data-major={mark.major ? "" : undefined}
      data-slot="knob-tick"
      stroke-width={mark.major ? 1.1 : 0.55}
      x1={mark.inner.x}
      x2={mark.outer.x}
      y1={mark.inner.y}
      y2={mark.outer.y}
    />
  {/each}
  {#each labels as label (label.tickPosition)}
    <text
      class="fill-muted-foreground"
      data-slot="knob-scale-label"
      dominant-baseline="central"
      font-size={SCALE.labelSize}
      text-anchor="middle"
      transform="rotate({label.angle} {label.x} {label.y})"
      x={label.x}
      y={label.y}
    >
      {formatLabel(roundValue(dial.taper.toValue(label.tickPosition)))}
    </text>
  {/each}
</g>
