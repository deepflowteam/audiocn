<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef, WithoutChildren } from "$lib/utils.js";

  export interface KnobValueProps extends WithElementRef<
    WithoutChildren<HTMLAttributes<HTMLSpanElement>>
  > {
    /** Double-click the value, or press Enter on the dial, to type one. Default true. */
    editable?: boolean;
  }
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useKnob } from "./context.js";
  import KnobValueInput from "./knob-value-input.svelte";

  let {
    editable = true,
    ref = $bindable(null),
    class: className,
    style,
    ondblclick,
    ...restProps
  }: KnobValueProps = $props();

  const knob = useKnob("KnobValue");
  const widthStyle = $derived(
    `--knob-value-width: ${knob.valueWidth}ch; ${style ?? ""}`
  );
</script>

{#if editable && knob.editing}
  <KnobValueInput class={className} style={widthStyle} />
{:else}
  <span
    bind:this={ref}
    class={cn(
      "inline-block min-w-(--knob-value-width) text-center font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums",
      editable && !knob.disabled && "cursor-text",
      className
    )}
    data-slot="knob-value"
    style={widthStyle}
    {...restProps}
    ondblclick={(event) => {
      ondblclick?.(event);
      if (editable && !knob.disabled) {
        knob.setEditing(true);
      }
    }}
  >
    {knob.format(knob.value)}
  </span>
{/if}
