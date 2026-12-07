<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type KnobLabelProps = WithElementRef<HTMLAttributes<HTMLSpanElement>>;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { useKnob } from "./context.js";

  let {
    ref = $bindable(null),
    class: className,
    ondblclick,
    children,
    ...restProps
  }: KnobLabelProps = $props();

  const knob = useKnob("KnobLabel");
</script>

<span
  bind:this={ref}
  class={cn("text-xs font-medium", className)}
  data-slot="knob-label"
  id={knob.labelId}
  {...restProps}
  ondblclick={(event) => {
    ondblclick?.(event);
    if (!knob.disabled) {
      knob.setEditing(true);
    }
  }}
>
  {@render children?.()}
</span>
