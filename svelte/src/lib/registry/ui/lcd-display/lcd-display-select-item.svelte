<script lang="ts" module>
  import type { Select as SelectPrimitive } from "bits-ui";
  import type { Snippet } from "svelte";

  import type { WithoutChildrenOrChild } from "$lib/utils.js";

  export type LcdDisplaySelectItemProps =
    WithoutChildrenOrChild<SelectPrimitive.ItemProps> & {
      children?: Snippet;
    };
</script>

<script lang="ts">
  import { Select } from "bits-ui";

  import { cn } from "$lib/utils.js";

  /** One choice. Highlighted choices invert, like an LCD menu. */
  let {
    ref = $bindable(null),
    class: className,
    value,
    label,
    children: text,
    ...restProps
  }: LcdDisplaySelectItemProps = $props();
</script>

<Select.Item
  bind:ref
  class={cn(
    "flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-(--lcd-display-ink-dim) outline-none select-none data-disabled:opacity-40 data-highlighted:bg-(--lcd-display-lit) data-highlighted:text-(--lcd-display-glass) data-selected:text-(--lcd-display-lit) data-selected:data-highlighted:text-(--lcd-display-glass)",
    className
  )}
  data-slot="lcd-display-select-item"
  {label}
  {value}
  {...restProps}
>
  {#snippet children({ selected })}
    <!-- Keeps its width when hidden, so the choices stay aligned. -->
    <span class="size-1.5 shrink-0">
      {#if selected}
        <!-- A lit pixel instead of a check mark. -->
        <span class="block size-full" data-slot="lcd-display-select-indicator">
          <span class="block size-full bg-current"></span>
        </span>
      {/if}
    </span>
    <span>
      {#if text}{@render text()}{:else}{label ?? value}{/if}
    </span>
  {/snippet}
</Select.Item>
