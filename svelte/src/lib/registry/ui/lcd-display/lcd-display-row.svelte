<script lang="ts" module>
  import type { HTMLAttributes } from "svelte/elements";

  import type { WithElementRef } from "$lib/utils.js";

  export type LcdDisplayRowProps = WithElementRef<
    HTMLAttributes<HTMLDivElement>
  >;
</script>

<script lang="ts">
  import { cn } from "$lib/utils.js";

  import { setLcdDisplayRow } from "./context.js";

  const uid = $props.id();

  /** One line of the screen: a label on the left, a value on the right. */
  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplayRowProps = $props();

  let customLabelId = $state<string>();

  setLcdDisplayRow({
    get labelId() {
      return customLabelId ?? `${uid}-label`;
    },
    setCustomLabelId: (id) => {
      customLabelId = id;
    },
  });
</script>

<div
  bind:this={ref}
  class={cn("flex items-center justify-between gap-8 py-3", className)}
  data-slot="lcd-display-row"
  {...restProps}
>
  {@render children?.()}
</div>
