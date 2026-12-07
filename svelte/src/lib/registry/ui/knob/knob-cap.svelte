<svelte:options namespace="svg" />

<script lang="ts" module>
  import type { SVGAttributes } from "svelte/elements";

  import type { WithoutChildren } from "$lib/utils.js";

  import type { KnobCapVariant } from "./context.js";

  export interface KnobCapProps extends WithoutChildren<
    SVGAttributes<SVGGElement>
  > {
    ref?: SVGGElement | null;
    /**
     * `default` sits inside a KnobScale and marks the value with a dot. `mini`
     * fills the inside of a KnobTrack and marks it with an engraved line, for
     * small knobs. Default `default`.
     */
    variant?: KnobCapVariant;
  }
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { cn } from "$lib/utils.js";

  import {
    CAP,
    CAP_DOT,
    CAP_LINE,
    CENTER,
    knobCapVariants,
    pointAt,
    useDial,
  } from "./context.js";

  const uid = $props.id();

  /**
   * A brushed aluminium cap in a dark bezel, with a marker that turns with the
   * value. The metal is `--knob-cap-metal` shaded by `--knob-cap-shade`.
   */
  let {
    variant = "default",
    ref = $bindable(null),
    class: className,
    ...restProps
  }: KnobCapProps = $props();

  const dial = useDial("KnobCap");
  /** An id that is safe inside `url(#…)`. */
  const id = `knob${uid.replaceAll(/[^\w-]/gu, "")}`;
  const cap = $derived(CAP[variant]);

  // Reported before paint, so a dial sizes its drag area from the first frame.
  $effect(() => {
    const radius = cap.bezel;
    untrack(() => dial.onCapRadiusChange?.(radius));
    return () => {
      untrack(() => dial.onCapRadiusChange?.(null));
    };
  });

  // The value marker: a dot on the default cap, an engraved line on the mini one.
  const dot = $derived(pointAt(dial.angle, CAP_DOT.distance));
  const lineInner = $derived(pointAt(dial.angle, CAP_LINE.inner));
  const lineOuter = $derived(pointAt(dial.angle, CAP_LINE.outer));
</script>

<g
  bind:this={ref}
  class={cn(knobCapVariants({ variant }), className)}
  data-slot="knob-cap"
  data-variant={variant}
  {...restProps}
>
  <defs>
    <filter height="100%" id="{id}-grain" width="100%" x="0" y="0">
      <feTurbulence
        baseFrequency={0.9}
        numOctaves={3}
        seed={7}
        type="fractalNoise"
      />
      <feColorMatrix type="saturate" values="0" />
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
    <radialGradient id="{id}-halo">
      <stop
        class="[stop-color:var(--knob-cap-shade)]"
        offset={cap.haloFrom}
        stop-opacity={0.55}
      />
      <stop
        class="[stop-color:var(--knob-cap-shade)]"
        offset="1"
        stop-opacity={0}
      />
    </radialGradient>
    <!-- Light from above: the bezel brightens at the top, the rim at the bottom. -->
    <linearGradient id="{id}-bezel" x1="0" x2="0" y1="0" y2="1">
      <stop
        class="[stop-color:var(--knob-cap-metal)]"
        offset="0"
        stop-opacity={0.16}
      />
      <stop
        class="[stop-color:var(--knob-cap-metal)]"
        offset="1"
        stop-opacity={0}
      />
    </linearGradient>
    <linearGradient id="{id}-rim" x1="0" x2="0" y1="0" y2="1">
      <stop
        class="[stop-color:var(--knob-cap-shade)]"
        offset="0"
        stop-opacity={0.62}
      />
      <stop
        class="[stop-color:var(--knob-cap-shade)]"
        offset="1"
        stop-opacity={0.08}
      />
    </linearGradient>
  </defs>
  <circle cx={CENTER} cy={CENTER} fill="url(#{id}-halo)" r={cap.halo} />
  <circle
    class="fill-(--knob-cap-shade)/85 stroke-(--knob-cap-metal)/15"
    cx={CENTER}
    cy={CENTER}
    r={cap.bezel}
    stroke-width={0.4}
  />
  <circle cx={CENTER} cy={CENTER} fill="url(#{id}-bezel)" r={cap.bezel} />
  <circle class="fill-(--knob-cap-metal)" cx={CENTER} cy={CENTER} r={cap.rim} />
  <circle cx={CENTER} cy={CENTER} fill="url(#{id}-rim)" r={cap.rim} />
  <!-- SVG has no conic gradient, so the face is HTML with a CSS one. -->
  <foreignObject
    height={cap.face * 2}
    width={cap.face * 2}
    x={CENTER - cap.face}
    y={CENTER - cap.face}
  >
    <div
      class="size-full rounded-full bg-(--knob-cap-metal) bg-[repeating-radial-gradient(circle,var(--knob-cap-brush)_0_var(--knob-cap-pitch),transparent_var(--knob-cap-pitch)_calc(var(--knob-cap-pitch)*2)),conic-gradient(from_15deg,var(--knob-cap-sheen),transparent_9%,var(--knob-cap-sheen)_21%,transparent_32%,var(--knob-cap-sheen-deep)_46%,transparent_58%,var(--knob-cap-sheen)_70%,transparent_83%,var(--knob-cap-sheen))] [--knob-cap-brush:color-mix(in_oklab,var(--knob-cap-shade)_7%,transparent)] [--knob-cap-sheen-deep:color-mix(in_oklab,var(--knob-cap-shade)_50%,transparent)] [--knob-cap-sheen:color-mix(in_oklab,var(--knob-cap-shade)_34%,transparent)]"
      data-slot="knob-cap-face"
    ></div>
  </foreignObject>
  <circle
    cx={CENTER}
    cy={CENTER}
    data-slot="knob-cap-grain"
    filter="url(#{id}-grain)"
    opacity={0.25}
    pointer-events="none"
    r={cap.face}
    transform="rotate({dial.angle} {CENTER} {CENTER})"
  />
  {#if variant === "default"}
    <circle
      class="fill-(--knob-cap-shade)/85 stroke-(--knob-cap-shade)/45"
      cx={dot.x}
      cy={dot.y}
      data-slot="knob-cap-dot"
      r={CAP_DOT.radius}
      stroke-width={0.35}
    />
  {:else}
    <!-- Light from above catches the groove's lower wall. -->
    <line
      class="stroke-(--knob-cap-metal)/70"
      stroke-linecap="round"
      stroke-width={CAP_LINE.width}
      x1={lineInner.x}
      x2={lineOuter.x}
      y1={lineInner.y + CAP_LINE.lip}
      y2={lineOuter.y + CAP_LINE.lip}
    />
    <line
      class="stroke-(--knob-cap-shade)/80"
      data-slot="knob-cap-pointer"
      stroke-linecap="round"
      stroke-width={CAP_LINE.width}
      x1={lineInner.x}
      x2={lineOuter.x}
      y1={lineInner.y}
      y2={lineOuter.y}
    />
  {/if}
</g>
