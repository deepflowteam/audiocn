<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export interface ParameterSliderInputProps extends WithElementRef<
    Omit<HTMLInputAttributes, "value" | "type">,
    HTMLInputElement
  > {
    /** Drag the unit to change the value. Default true. */
    scrub?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useParameterSlider } from "./context.js";
  import { createNumberField } from "./number-field.svelte.js";

  let {
    scrub = true,
    ref = $bindable(null),
    class: className,
    oninput,
    onkeydown,
    onblur,
    ...restProps
  }: ParameterSliderInputProps = $props();

  const slider = useParameterSlider("ParameterSliderInput");

  const field = createNumberField(() => ({
    disabled: slider.disabled,
    format: {
      maximumFractionDigits: slider.decimals,
      minimumFractionDigits: slider.decimals,
    },
    largeStep: slider.largeStep,
    max: slider.max,
    min: slider.min,
    onValueChange: (next, details) => {
      if (next !== null) {
        slider.change(next, { event: details.event, reason: "input" });
      }
    },
    onValueCommitted: (next) => {
      if (next !== null) {
        slider.commit(next);
      }
    },
    step: slider.step,
    value: slider.value,
  }));

  $effect(() => {
    field.setInputElement(ref);
    return () => field.setInputElement(null);
  });
</script>

{#snippet suffix()}
  <span
    class="px-1.5 text-xs text-muted-foreground"
    data-slot="parameter-slider-unit"
  >
    {slider.unit}
  </span>
{/snippet}

<div class="shrink-0" {...field.stateAttributes}>
  <div
    class="flex h-7 items-center rounded-lg bg-input/50 focus-within:ring-3 focus-within:ring-ring/30"
    data-slot="parameter-slider-input-group"
    role="group"
    {...field.stateAttributes}
  >
    <input
      bind:this={ref}
      aria-labelledby={slider.labelId}
      class={cn(
        "h-full w-16 bg-transparent px-2 text-end font-mono text-xs tabular-nums outline-hidden",
        className
      )}
      data-slot="parameter-slider-input"
      {...field.inputAttributes}
      {...field.stateAttributes}
      {...restProps}
      value={field.text}
      oninput={(event) => {
        oninput?.(event);
        field.handleInput(event);
      }}
      onkeydown={(event) => {
        onkeydown?.(event);
        field.handleKeyDown(event);
      }}
      onblur={(event) => {
        onblur?.(event);
        field.handleBlur(event);
      }}
    />
    {#if slider.unit}
      {#if scrub}
        <span
          class="cursor-ew-resize"
          {...field.scrubAreaAttributes}
          {...field.stateAttributes}
          onpointerdown={field.handleScrubPointerDown}
        >
          {@render suffix()}
        </span>
      {:else}
        {@render suffix()}
      {/if}
    {/if}
  </div>
</div>
<!-- Base UI's NumberField keeps the number in a hidden input beside the field. -->
<input {...field.hiddenInputAttributes} />
