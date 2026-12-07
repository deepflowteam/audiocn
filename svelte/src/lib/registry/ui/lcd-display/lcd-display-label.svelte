<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdDisplayLabelProps = WithElementRef<
    HTMLAttributes<HTMLSpanElement>
  >;
</script>

<script lang="ts">
  import { untrack } from "svelte";

  import { cn } from "$lib/utils.js";

  import { useLcdDisplayRow } from "./context.js";

  /** Dim text that names a row, and the select in it. */
  let {
    ref = $bindable(null),
    class: className,
    id,
    children,
    ...restProps
  }: LcdDisplayLabelProps = $props();

  const row = useLcdDisplayRow();

  // A caller's id replaces the generated one, so the row's select points at it.
  $effect.pre(() => {
    const custom = id ?? undefined;
    if (!row || custom === undefined) {
      return;
    }
    untrack(() => row.setCustomLabelId(custom));
    return () => row.setCustomLabelId(undefined);
  });
</script>

<span
  bind:this={ref}
  class={cn("text-(--lcd-display-ink-dim)", className)}
  data-slot="lcd-display-label"
  id={id ?? row?.labelId}
  {...restProps}
>
  {@render children?.()}
</span>
