<script lang="ts" module>
  import type { Select as SelectPrimitive } from "bits-ui";

  import type { WithoutChild } from "$lib/utils.js";

  export type LcdDisplaySelectTriggerProps =
    WithoutChild<SelectPrimitive.TriggerProps> & {
      /** Shown while nothing is selected. */
      placeholder?: string;
    };
</script>

<script lang="ts">
  import { Select } from "bits-ui";

  import { cn } from "$lib/utils.js";

  import { FLICKER, useLcdDisplayRow, watchChangeFlicker } from "./context.js";

  /** The selected value and a pixel chevron. Named by the row's label. */
  let {
    placeholder,
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: LcdDisplaySelectTriggerProps = $props();

  const row = useLcdDisplayRow();

  $effect(() => {
    if (ref) {
      return watchChangeFlicker(ref);
    }
  });
</script>

<Select.Trigger
  bind:ref
  aria-labelledby={row?.labelId}
  class={cn(
    "-mx-1 inline-flex items-center gap-3 rounded-sm px-1 py-0.5 text-(--lcd-display-lit) uppercase tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-(--lcd-display-lit) disabled:text-(--lcd-display-ink-dim) data-placeholder:text-(--lcd-display-ink-dim)",
    FLICKER,
    className
  )}
  data-slot="lcd-display-select-trigger"
  {...restProps}
>
  {#snippet child({ props })}
    {@const popupOpen = props["data-state"] === "open" ? "" : undefined}
    <button {...props} data-popup-open={popupOpen}>
      {#if children}
        {@render children()}
      {:else}
        <Select.Value {placeholder} />
      {/if}
      <span
        aria-hidden="true"
        class="transition-transform duration-150 data-popup-open:rotate-180 motion-reduce:transition-none"
        data-popup-open={popupOpen}
      >
        <!-- A 5 × 3 pixel chevron. -->
        <svg
          aria-hidden="true"
          class="h-1.5 w-2.5 shrink-0"
          fill="currentColor"
          shape-rendering="crispEdges"
          viewBox="0 0 5 3"
        >
          <path d="M0 0h1v1H0zM4 0h1v1H4zM1 1h1v1H1zM3 1h1v1H3zM2 2h1v1H2z" />
        </svg>
      </span>
    </button>
  {/snippet}
</Select.Trigger>
