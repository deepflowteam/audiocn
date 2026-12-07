<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type KnobDialProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>,
    HTMLDivElement
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import {
    angleFor,
    CENTER,
    dragAngle,
    dragPosition,
    incrementFor,
    keyTarget,
    useKnob,
    useKnobDial,
    VIEWBOX,
  } from "./context.js";
  import type { DragState } from "./context.js";
  import DialProvider from "./dial-provider.svelte";

  type DialPointerEvent = PointerEvent & { currentTarget: HTMLDivElement };

  let {
    ref = $bindable(null),
    class: className,
    children,
    style,
    ...restProps
  }: KnobDialProps = $props();

  const knob = useKnob("KnobDial");
  const dial = useKnobDial();
  let drag: DragState | null = null;
  let dragging = $state(false);
  const dialAngle = $derived(angleFor(knob.position, knob.arc));

  // A non-passive listener blocks scrolling, so only attach one when the
  // wheel is allowed.
  $effect(() => {
    const element = ref;
    if (!(element && dial.allowWheel)) {
      return;
    }
    const listener = (event: WheelEvent) => {
      // Shift turns the wheel sideways on some systems.
      const delta = event.deltaY || event.deltaX;
      if (knob.disabled || document.activeElement !== element || delta === 0) {
        return;
      }
      event.preventDefault();
      const fine = event.shiftKey || event.altKey;
      const increment = fine ? dial.fineStep : dial.step;
      const direction = delta < 0 ? 1 : -1;
      const next = dial.quantize(
        dial.latest + direction * increment,
        increment
      );
      dial.change(next, { event, reason: "wheel" });
      dial.commit(next);
    };
    element.addEventListener("wheel", listener, { passive: false });
    return () => {
      element.removeEventListener("wheel", listener);
    };
  });

  const reset = () => {
    dial.change(dial.resetValue, { reason: "reset" });
    dial.commit(dial.resetValue);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (knob.disabled) {
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      knob.setEditing(true);
      return;
    }
    const increment = incrementFor(event, dial);
    const next = keyTarget(event.key, dial.latest, increment, dial);
    if (next === null) {
      return;
    }
    event.preventDefault();
    const quantized = dial.quantize(next, Math.min(increment, dial.step));
    dial.change(quantized, { event, reason: "keyboard" });
    dial.commit(quantized);
  };

  const handlePointerDown = (event: DialPointerEvent) => {
    if (knob.disabled || event.button !== 0) {
      return;
    }
    if (event.altKey) {
      event.preventDefault();
      reset();
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    drag = {
      angle: dragAngle(event, dial),
      position: dial.taper.toPosition(dial.latest),
      x: event.clientX,
      y: event.clientY,
    };
    dragging = true;
  };

  const handlePointerMove = (event: DialPointerEvent) => {
    const last = drag;
    if (!last) {
      return;
    }
    const angle = dragAngle(event, dial);
    const next = dragPosition(event, last, angle, dial, knob.arc);
    drag = {
      angle,
      position: next,
      x: event.clientX,
      y: event.clientY,
    };
    const increment = event.shiftKey ? dial.fineStep : dial.step;
    dial.change(dial.quantize(dial.taper.toValue(next), increment), {
      event,
      reason: "drag",
    });
  };

  const endDrag = (event: DialPointerEvent) => {
    if (!drag) {
      return;
    }
    drag = null;
    dragging = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dial.commit(dial.latest);
  };
</script>

<div
  bind:this={ref}
  aria-disabled={knob.disabled || undefined}
  aria-labelledby={knob.labelId}
  aria-valuemax={dial.max}
  aria-valuemin={dial.min}
  aria-valuenow={knob.value}
  aria-valuetext={knob.format(knob.value)}
  class={cn(
    "group/knob-dial pointer-events-none relative size-(--knob-size) touch-none rounded-full outline-none data-dragging:pointer-events-auto",
    dial.dragDirection === "horizontal" && "data-dragging:cursor-ew-resize",
    dial.dragDirection === "circular" && "data-dragging:cursor-grabbing",
    dial.dragDirection === "vertical" && "data-dragging:cursor-ns-resize",
    className
  )}
  data-dragging={dragging ? "" : undefined}
  data-slot="knob-dial"
  ondblclick={() => {
    if (!knob.disabled) {
      reset();
    }
  }}
  onkeydown={handleKeyDown}
  onlostpointercapture={endDrag}
  onpointerdown={handlePointerDown}
  onpointermove={handlePointerMove}
  onpointerup={endDrag}
  role="slider"
  style="--knob-angle: {dialAngle}deg; {style ?? ''}"
  tabindex={knob.disabled ? -1 : 0}
  {...restProps}
>
  <svg
    aria-hidden="true"
    class="size-full overflow-visible"
    viewBox="0 0 {VIEWBOX} {VIEWBOX}"
  >
    <DialProvider angle={dialAngle}>
      {@render children?.()}
    </DialProvider>
    <circle
      class="[pointer-events:all] cursor-grab touch-none group-aria-disabled/knob-dial:cursor-default group-data-dragging/knob-dial:cursor-[inherit]"
      cx={CENTER}
      cy={CENTER}
      data-slot="knob-hit-area"
      fill="none"
      r={CENTER}
    />
  </svg>
</div>
